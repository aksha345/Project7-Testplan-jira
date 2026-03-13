import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initDb } from './db/database.js';
import settingsRouter from './routes/settings.js';
import jiraRouter from './routes/jira.js';
import llmRouter from './routes/llm.js';
import templatesRouter from './routes/templates.js';

const PORT = parseInt(process.env.PORT || '3001', 10);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

async function start() {
  // Initialize database first
  await initDb();

  const app = express();

  // ── Middleware ──────────────────────────────────────
  app.use(cors({ origin: FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: '10mb' }));

  // ── Health check ──────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // ── Routes ──────────────────────────────────────
  app.use('/api/settings', settingsRouter);
  app.use('/api/jira', jiraRouter);
  app.use('/api/testplan', llmRouter);
  app.use('/api/templates', templatesRouter);

  // ── Error handler ──────────────────────────────────────
  app.use(
    (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('Unhandled error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  );

  // ── Start ──────────────────────────────────────
  app.listen(PORT, () => {
    console.log('\n');
    console.log('  ╔══════════════════════════════════════════════╗');
    console.log('  ║   🧪 TestPlan AI — Backend Server            ║');
    console.log(`  ║   🌐 http://localhost:${PORT}                  ║`);
    console.log('  ║   📋 API ready for requests                  ║');
    console.log('  ╚══════════════════════════════════════════════╝');
    console.log('\n');
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
