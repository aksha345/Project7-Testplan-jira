import pdf from 'pdf-parse';

export interface TemplateSection {
  title: string;
  content: string;
  order: number;
}

export async function parsePdfBuffer(
  buffer: Buffer
): Promise<{ rawText: string; sections: TemplateSection[] }> {
  const data = await pdf(buffer);
  const rawText = data.text || '';
  const sections = extractSections(rawText);

  return { rawText, sections };
}

/**
 * Extract sections from the raw text of a PDF.
 * Looks for patterns like:
 *   "1. Section Title"
 *   "1.1 Sub-Section"
 *   "## Section Title"
 *   "Section Title:" at the start of a line
 */
function extractSections(text: string): TemplateSection[] {
  const lines = text.split('\n');
  const sections: TemplateSection[] = [];
  let currentSection: TemplateSection | null = null;
  let order = 0;

  // Patterns for section headings
  const headingPatterns = [
    /^(\d+\.?\d*\.?\s+)(.+)/,        // "1. Title" or "1.1 Title"
    /^(#{1,3}\s+)(.+)/,               // "## Title"
    /^([A-Z][A-Za-z\s]{2,}):$/m,      // "Section Title:"
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let isHeading = false;
    let headingTitle = '';

    for (const pattern of headingPatterns) {
      const match = trimmed.match(pattern);
      if (match) {
        isHeading = true;
        headingTitle = (match[2] || match[1]).trim().replace(/:$/, '');
        break;
      }
    }

    if (isHeading && headingTitle.length > 2) {
      if (currentSection) sections.push(currentSection);
      order++;
      currentSection = { title: headingTitle, content: '', order };
    } else if (currentSection) {
      currentSection.content += (currentSection.content ? '\n' : '') + trimmed;
    }
  }

  if (currentSection) sections.push(currentSection);

  // If no sections found, create one from the entire text
  if (sections.length === 0 && text.trim()) {
    sections.push({ title: 'Full Template', content: text.trim(), order: 1 });
  }

  return sections;
}

/** Default template structure when no PDF is uploaded */
export const DEFAULT_TEMPLATE_SECTIONS: TemplateSection[] = [
  { title: '1. Test Plan Overview', content: 'Describe the scope and objectives of testing.', order: 1 },
  { title: '2. Test Objectives', content: 'List the specific goals this test plan aims to achieve.', order: 2 },
  { title: '3. Scope', content: 'In-scope and out-of-scope items.', order: 3 },
  { title: '4. Test Strategy', content: 'Approach, types of testing, tools, and techniques.', order: 4 },
  { title: '5. Test Scenarios', content: 'High-level scenarios derived from requirements.', order: 5 },
  { title: '6. Test Cases', content: 'Detailed test cases with steps, expected results, and priority.', order: 6 },
  { title: '7. Entry & Exit Criteria', content: 'Conditions for starting and completing testing.', order: 7 },
  { title: '8. Risk Assessment', content: 'Identified risks and mitigation plans.', order: 8 },
  { title: '9. Environment & Tools', content: 'Required infrastructure, data, and tooling.', order: 9 },
  { title: '10. Schedule & Resources', content: 'Timeline and team assignments.', order: 10 },
];
