import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { queryAll, runSql } from '../db/database.js';
import { parsePdfBuffer, DEFAULT_TEMPLATE_SECTIONS } from '../services/pdf-parser.js';
import { MAX_PDF_SIZE } from '../utils/validators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed.'));
    }
  },
});

const router = Router();

router.get('/', (_req, res) => {
  const rows = queryAll(
    'SELECT id, name, sections, uploaded_at FROM templates ORDER BY uploaded_at DESC'
  );

  const templates = rows.map((r: any) => ({
    id: r.id,
    name: r.name,
    sections: JSON.parse(r.sections as string),
    uploadedAt: r.uploaded_at,
  }));

  // Include default template
  templates.unshift({
    id: 'default',
    name: 'Default Template',
    sections: DEFAULT_TEMPLATE_SECTIONS,
    uploadedAt: null,
  });

  res.json({ templates });
});

router.post('/upload', upload.single('template'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const { rawText, sections } = await parsePdfBuffer(req.file.buffer);

    if (!rawText.trim()) {
      return res.status(400).json({
        error: 'Could not extract text from PDF. Is it scanned/image-based?',
      });
    }

    const id = uuidv4();
    runSql(
      'INSERT INTO templates (id, name, raw_text, sections) VALUES (?, ?, ?, ?)',
      [id, req.file.originalname, rawText, JSON.stringify(sections)]
    );

    res.json({
      success: true,
      template: {
        id,
        name: req.file.originalname,
        sections,
        rawText: rawText.substring(0, 500) + (rawText.length > 500 ? '...' : ''),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  if (req.params.id === 'default') {
    return res.status(400).json({ error: 'Cannot delete the default template.' });
  }
  runSql('DELETE FROM templates WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
