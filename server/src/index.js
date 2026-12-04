import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import notesRouter from './routes/notes.js';

const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/notes', notesRouter);

// Unknown /api routes return JSON 404 instead of falling through to the Vue app.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// In production, serve the built Vue app (client/dist) from the same server,
// so the frontend and API share one URL and no CORS setup is needed.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // Any other GET returns index.html so a page refresh never 404s.
  app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: clientDist }));
}

// Catch-all error handler so unexpected errors return JSON, not an HTML stack trace.
app.use((err, req, res, next) => {
  // express.json() throws this when the request body isn't valid JSON: that's a client error.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

await initDb();
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
