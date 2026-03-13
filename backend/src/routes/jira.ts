import { Router } from 'express';
import { queryAll, runSql } from '../db/database.js';
import { fetchJiraTicket } from '../services/jira-client.js';
import { isValidJiraId, MAX_RECENT_TICKETS } from '../utils/validators.js';

const router = Router();

router.post('/fetch', async (req, res) => {
  try {
    const { ticketId } = req.body;
    if (!ticketId || !isValidJiraId(ticketId)) {
      return res.status(400).json({
        error: `Invalid JIRA ticket ID: "${ticketId}". Expected format: ABC-123`,
      });
    }

    const ticket = await fetchJiraTicket(ticketId);

    // Cache in recent_tickets
    runSql(
      `INSERT OR REPLACE INTO recent_tickets (ticket_key, data, fetched_at) VALUES (?, ?, datetime('now'))`,
      [ticket.key, JSON.stringify(ticket)]
    );

    // Trim old entries
    const rows = queryAll('SELECT COUNT(*) as c FROM recent_tickets');
    const count = rows[0]?.c || 0;
    if (count > MAX_RECENT_TICKETS) {
      runSql(
        `DELETE FROM recent_tickets WHERE ticket_key NOT IN (
          SELECT ticket_key FROM recent_tickets ORDER BY fetched_at DESC LIMIT ?
        )`,
        [MAX_RECENT_TICKETS]
      );
    }

    res.json({ success: true, ticket });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/recent', (_req, res) => {
  const rows = queryAll(
    'SELECT * FROM recent_tickets ORDER BY fetched_at DESC LIMIT ?',
    [MAX_RECENT_TICKETS]
  );

  const tickets = rows.map((r: any) => ({
    key: r.ticket_key,
    data: JSON.parse(r.data as string),
    fetchedAt: r.fetched_at,
  }));

  res.json({ tickets });
});

export default router;
