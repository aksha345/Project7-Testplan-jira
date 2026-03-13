import { getSetting } from '../db/database.js';
import { isValidJiraId, sanitizeInput } from '../utils/validators.js';

export interface JiraTicket {
  key: string;
  summary: string;
  description: string;
  priority: string;
  status: string;
  assignee: string | null;
  labels: string[];
  acceptanceCriteria: string | null;
  attachments: { filename: string; url: string; mimeType: string; size: number }[];
}

function getJiraCredentials(): { baseUrl: string; username: string; apiToken: string } {
  const config = getSetting('jira_config');
  if (!config) throw new Error('JIRA is not configured. Please set your JIRA credentials first.');
  const parsed = JSON.parse(config);
  if (!parsed.baseUrl || !parsed.username || !parsed.apiToken) {
    throw new Error('Incomplete JIRA configuration.');
  }
  return parsed;
}

export async function fetchJiraTicket(ticketId: string): Promise<JiraTicket> {
  const cleanId = sanitizeInput(ticketId);
  if (!isValidJiraId(cleanId)) {
    throw new Error(`Invalid JIRA ticket ID: "${cleanId}". Expected format: ABC-123`);
  }

  const { baseUrl, username, apiToken } = getJiraCredentials();
  
  // Clean the baseUrl to just the origin (e.g. from https://company.atlassian.net/jira/... to https://company.atlassian.net)
  let cleanBaseUrl = baseUrl;
  try { cleanBaseUrl = new URL(baseUrl).origin; } catch (e) {}
  
  const auth = Buffer.from(`${username}:${apiToken}`).toString('base64');

  const url = `${cleanBaseUrl}/rest/api/3/issue/${cleanId}?fields=summary,description,priority,status,assignee,labels,attachment`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text();
    if (res.status === 401) throw new Error('JIRA authentication failed. Check your credentials.');
    if (res.status === 404) throw new Error(`Ticket "${cleanId}" not found.`);
    throw new Error(`JIRA API error (${res.status}): ${body}`);
  }

  const data = await res.json();
  const fields = data.fields;

  // Parse description — JIRA v3 uses ADF format
  let description = '';
  if (fields.description) {
    if (typeof fields.description === 'string') {
      description = fields.description;
    } else {
      description = extractTextFromAdf(fields.description);
    }
  }

  // Try to extract acceptance criteria from description
  const acMatch = description.match(
    /(?:acceptance\s*criteria|AC)[\s:]*\n?([\s\S]*?)(?:\n\n|\n(?=[A-Z#*\-])|\Z)/i
  );
  const acceptanceCriteria = acMatch ? acMatch[1].trim() : null;

  return {
    key: data.key,
    summary: fields.summary || '',
    description,
    priority: fields.priority?.name || 'Medium',
    status: fields.status?.name || 'Unknown',
    assignee: fields.assignee?.displayName || fields.assignee?.emailAddress || null,
    labels: fields.labels || [],
    acceptanceCriteria,
    attachments: (fields.attachment || []).map((a: any) => ({
      filename: a.filename,
      url: a.content,
      mimeType: a.mimeType,
      size: a.size,
    })),
  };
}

export async function testJiraConnection(
  baseUrl: string,
  username: string,
  apiToken: string
): Promise<{ success: boolean; message: string; user?: string }> {
  try {
    let cleanBaseUrl = baseUrl;
    try { cleanBaseUrl = new URL(baseUrl).origin; } catch (e) {}

    const auth = Buffer.from(`${username}:${apiToken}`).toString('base64');
    const res = await fetch(`${cleanBaseUrl}/rest/api/3/myself`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    });
    if (!res.ok) {
      return { success: false, message: `Authentication failed (${res.status})` };
    }
    const data = await res.json();
    return {
      success: true,
      message: 'Connected successfully',
      user: data.displayName || data.emailAddress,
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/** Recursively extract plain text from Atlassian Document Format (ADF) */
function extractTextFromAdf(node: any): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.content && Array.isArray(node.content)) {
    return node.content
      .map((child: any) => extractTextFromAdf(child))
      .join(node.type === 'paragraph' ? '\n' : '');
  }
  return '';
}
