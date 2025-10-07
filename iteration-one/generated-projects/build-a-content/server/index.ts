import express from 'express';
import cors from 'cors';
import { contentModelRouter } from './routes/contentModels.js';
import { contentEntryRouter } from './routes/contentEntries.js';
import { apiRouter } from './routes/api.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Admin routes
app.use('/api/models', contentModelRouter);
app.use('/api/entries', contentEntryRouter);

// Public API routes
app.use('/api/content', apiRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 CMS Server running on http://localhost:${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api/content`);
});
