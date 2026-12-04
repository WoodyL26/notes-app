# Notes

A full-stack notes app with a minimal, responsive UI. Create, read, update and delete notes with rich text (bold, italic, underline, bullet lists and checklists), search them, and switch between light and dark mode.

**Live demo:** https://notes-app-production-ba52210a.up.railway.app

![Notes list](docs/screenshots/notes.png)

| Editor | Phone (dark mode) |
| --- | --- |
| ![Editor with formatting and a checklist](docs/screenshots/editor.png) | ![Phone view in dark mode](docs/screenshots/mobile-dark.png) |

## Features

- **Full CRUD:** list all notes, create, edit, and delete with a confirmation dialog
- **Rich text:** bold, italic, underline, bullet lists and tickable checklists (Ctrl+B / I / U)
- **Search** across titles and note content
- **Responsive:** grid on desktop, single column with a floating "+" button and full-screen editor on phones
- **Light / dark mode:** follows the system by default, with a toggle that remembers your choice
- **Keyboard friendly:** Ctrl/⌘ + Enter saves, Esc closes the editor
- **Resilient:** if a save fails (e.g. server unreachable), the editor stays open with your text and shows a friendly error
- **Secure rich text:** note HTML is sanitised on the server and again in the browser to prevent stored XSS

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Vue 3 (`<script setup>`, Composition API), Vite, Tiptap editor, DOMPurify |
| Backend | Node.js 22, Express 5 REST API, `sanitize-html` |
| Database | SQLite (`sqlite3` + `sqlite` for an async/await API) |
| Deployment | Railway (single service, persistent Volume for the database) |

All code uses ES modules and `async`/`await`.

## Project structure

```
notes-app/
├── client/                 # Vue 3 + Vite frontend
│   └── src/
│       ├── App.vue         # Page layout, state, API calls
│       ├── api.js          # fetch wrapper with friendly error messages
│       ├── noteContent.js  # HTML helpers (sanitise, plain-text for search)
│       └── components/     # NoteCard, NoteEditor, ConfirmDialog
├── server/                 # Express API
│   └── src/
│       ├── index.js        # App setup, error handling, serves the built frontend
│       ├── db.js           # SQLite connection and schema
│       ├── sanitize.js     # HTML allow-list for note content
│       └── routes/notes.js # CRUD endpoints
├── package.json            # Root build/start scripts used by Railway
└── railway.json            # Railway build, start and health check config
```

## Running locally

Requires **Node.js 20+** (22 recommended).

```bash
git clone https://github.com/WoodyL26/notes-app.git
cd notes-app
```

**Development mode** (hot reload, two terminals):

```bash
# Terminal 1: API on http://localhost:3000
cd server
npm install
npm run dev
```

```bash
# Terminal 2: frontend on http://localhost:5173
cd client
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` requests to the Express server.

**Production mode** (one server, same as Railway):

```bash
npm run build   # installs both halves and builds the Vue app
npm start       # Express serves the API and the built app on http://localhost:3000
```

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the server listens on |
| `DB_PATH` | `./notes.db` | SQLite file location |
| `RAILWAY_VOLUME_MOUNT_PATH` | — | Set by Railway when a Volume is attached; the database is stored there |

## API

Base URL: `/api`. Requests and responses are JSON. Timestamps are ISO 8601 in UTC (e.g. `2026-12-04T05:18:59.848Z`).

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/notes` | List all notes, most recently updated first | `200` | |
| `GET` | `/api/notes/:id` | Get one note | `200` | `404` |
| `POST` | `/api/notes` | Create a note | `201` | `400` |
| `PUT` | `/api/notes/:id` | Update a note | `200` | `400`, `404` |
| `DELETE` | `/api/notes/:id` | Delete a note | `204` | `404` |
| `GET` | `/api/health` | Health check | `200` | |

**Note object**

```json
{
  "id": 1,
  "title": "Trip packing",
  "content": "<p><strong>Important:</strong> bring passport</p>",
  "created_at": "2026-12-04T05:18:59.848Z",
  "updated_at": "2026-12-04T05:20:11.102Z"
}
```

**Create / update body**

```json
{ "title": "Required, non-empty", "content": "Optional HTML or plain text" }
```

`content` is sanitised before it is stored. Plain text is converted to paragraphs. Errors return `{ "error": "message" }`, e.g. `400` for an empty title or malformed JSON.

```bash
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"Hello","content":"My first note"}'
```

## Deployment (Railway)

1. Create a project from this GitHub repo. Railway runs `npm run build`, then `npm start` (see `railway.json`).
2. **Attach a Volume** to the service, mounted at `/data`. Without it the container disk is wiped on every redeploy and all notes are lost.
3. Generate a public domain under Settings → Networking.

The deploy log shows `Using SQLite database at /data/notes.db` when the Volume is in use.

## Development Process

I built this app step by step with an AI assistant (Claude). For each step I wrote the prompt, reviewed and tested the output (curl for the API, a real browser for the UI), and asked for fixes when something was wrong. These are three examples where the first AI output was not good enough and had to be corrected or extended.

### Example 1: The form lost the user's note when saving failed

**My prompt**

> Create a Vue 3 + Vite app in client/ that lists notes, lets me create and edit them in a form, and deletes with a confirm prompt. Use fetch with async/await and make it responsive.

**AI output**

A working Vue app: `App.vue` (state and API calls), a `NoteForm` component, `NoteCard`, and an `api.js` fetch wrapper. Create, edit and delete all worked in the browser test. But the form cleared its own fields as soon as you clicked "Add note":

```js
emit('save', { title: title.value.trim(), content: content.value });
if (!props.note) {
  title.value = '';
  content.value = '';
}
```

**What I verified and changed**

We tested the unhappy path: stop the API, type a note, click "Add note". The note disappeared from the form and the only message was `Request failed (502)`. My follow-up prompt:

> If saving fails, keep what I typed in the form. Only clear it after the note is saved. Also show a friendly error when the server can't be reached.

- The form no longer clears itself. It exposes a `reset()` method, and `App.vue` calls it only after `await createNote()` succeeds.
- `api.js` turns a network failure (fetch throws) or a `502/503/504` into *"Can't reach the server. Check your connection and try again."*. `4xx` errors still show the API's own message.
- Re-tested: with the API down the text stays and the friendly message shows. After restarting the API, clicking "Add note" again saves and clears it.
- The same rule carried over when the form was later replaced by the pop-up editor: it only closes after a successful save.

**Why**

The form can't know whether a save worked. Only the code that awaits the API call knows. Clearing early is fine on the happy path but loses user data on a bad network, which is exactly when users are already frustrated. Testing only the happy path would never have shown this.

### Example 2: The database would have been wiped on every deploy

**My prompt**

> Prepare the app for a single Railway deployment: Express should serve the built Vue app, and the SQLite database must survive redeploys.

**AI output**

- A root `package.json` (`build` installs and builds both halves, `start` runs Express) and `railway.json` with a health check.
- Express serves `client/dist` with an `index.html` fallback, so refreshing a page doesn't 404. Unknown `/api/*` routes still return a JSON 404 rather than the HTML page.
- `db.js` stores the database at `$RAILWAY_VOLUME_MOUNT_PATH/notes.db` when a Railway Volume is attached.

**What I verified and changed**

- Checked against Railway's volume docs that `RAILWAY_VOLUME_MOUNT_PATH` is the variable Railway sets.
- Locally: built for production, created a note, restarted the server, and confirmed the note was still there.
- The important catch: **code alone cannot make SQLite persistent on Railway.** If no Volume is attached the variable isn't set, the app silently falls back to `./notes.db` on the container's disk, and every redeploy deletes all notes. I attached a Volume at `/data` in the Railway dashboard, added a startup log line (`Using SQLite database at ...`) so it's easy to confirm, then redeployed and checked that a test note survived.

**Why**

SQLite is a file, and container platforms treat the filesystem as disposable. The app would have looked fine in testing and then lost data in production. Making the database path visible in the logs turns a silent failure into something you can check.

### Example 3: Rich text opened a stored XSS hole

**My prompt**

> i have another idea for the note system, the user can add checklist, and add bold, italic and underline function

I chose a visual editor (Tiptap) over Markdown-style markers because it's friendlier for users.

**AI output**

A Tiptap editor with a toolbar (bold, italic, underline, checklist, bullet list), keyboard shortcuts, and cards that render the formatted note. Notes are now stored as **HTML** and shown with Vue's `v-html`.

**What I verified and changed**

Storing HTML and rendering it with `v-html` means anyone can call the API directly (curl, Postman) and save something like `<img src=x onerror=alert(1)>`, which would then run in every visitor's browser (stored XSS). The editor UI being safe doesn't matter, because the API is public.

- **Server:** `sanitize-html` with an allow-list containing only the tags the editor produces (`p`, `strong`, `em`, `u`, lists, and checkbox `input`s). No event handlers, no links, no other inputs.
- **Browser:** `DOMPurify` again before `v-html`, as defence in depth.
- **Tested** by POSTing a note containing `<script>`, `onerror`, `onclick`, a text input and a `javascript:` link: all were stripped and the checklist was kept.

Testing also found three smaller bugs that I fixed:

- Checklist CSS targeted `li[data-type="taskItem"]`, but the live editor doesn't add that attribute (only the saved HTML does), so checklists were unstyled while editing. Changed to `ul[data-type="taskList"] > li`.
- Plain text like `line <two> & three` was detected as HTML and `<two>` was deleted. Now content only counts as HTML if it starts with a tag.
- The editor's StarterKit uses Ctrl+Enter for a line break, which blocked the app's "Ctrl+Enter to save". A higher-priority shortcut extension now handles it.

**Why**

The client is never a security boundary, so input has to be cleaned on the server, where it can't be bypassed. An allow-list (keep only known-safe tags) is safer than a block-list, because attackers keep finding tags and attributes nobody thought to block.

### Other corrections along the way

- **Status codes:** malformed JSON returned `500`. Changed to `400`, because bad input is the client's mistake and a `500` hides real server errors.
- **Timestamps:** SQLite's `datetime('now')` gave `2026-12-03 17:58:09` with no timezone, so a browser in UTC+8 would show times 8 hours off. Changed to ISO 8601 UTC (`...Z`).
- **Phones:** after tapping "+", the Save button looked faded, because touch screens keep a "hover" state after a tap. Hover styles are now inside `@media (hover: hover)`.
