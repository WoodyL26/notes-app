import { Router } from 'express';
import { getDb, NOW_ISO } from '../db.js';
import { toSafeHtml } from '../sanitize.js';

const router = Router();

// Returns an error message if the body is invalid, otherwise null.
function validateNote(body) {
  const { title, content } = body ?? {};
  if (typeof title !== 'string' || title.trim() === '') {
    return 'Title is required.';
  }
  if (content !== undefined && typeof content !== 'string') {
    return 'Content must be a string.';
  }
  return null;
}

// GET /api/notes - list all notes, newest first
router.get('/', async (req, res, next) => {
  try {
    const notes = await getDb().all('SELECT * FROM notes ORDER BY updated_at DESC, id DESC');
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

// GET /api/notes/:id - get one note
router.get('/:id', async (req, res, next) => {
  try {
    const note = await getDb().get('SELECT * FROM notes WHERE id = ?', req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    res.json(note);
  } catch (err) {
    next(err);
  }
});

// POST /api/notes - create a note
router.post('/', async (req, res, next) => {
  try {
    const error = validateNote(req.body);
    if (error) return res.status(400).json({ error });

    const { title, content = '' } = req.body;
    const result = await getDb().run(
      'INSERT INTO notes (title, content) VALUES (?, ?)',
      title.trim(),
      toSafeHtml(content)
    );
    const note = await getDb().get('SELECT * FROM notes WHERE id = ?', result.lastID);
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

// PUT /api/notes/:id - update a note
router.put('/:id', async (req, res, next) => {
  try {
    const error = validateNote(req.body);
    if (error) return res.status(400).json({ error });

    const { title, content = '' } = req.body;
    const result = await getDb().run(
      `UPDATE notes
         SET title = ?, content = ?, updated_at = ${NOW_ISO}
       WHERE id = ?`,
      title.trim(),
      toSafeHtml(content),
      req.params.id
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Note not found.' });

    const note = await getDb().get('SELECT * FROM notes WHERE id = ?', req.params.id);
    res.json(note);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notes/:id - delete a note
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await getDb().run('DELETE FROM notes WHERE id = ?', req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Note not found.' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
