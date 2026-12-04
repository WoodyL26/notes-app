// Small wrapper around fetch for the notes API.
// VITE_API_URL lets the frontend talk to a backend on another domain; by default it uses the same origin.
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/notes`;

const OFFLINE_MESSAGE = "Can't reach the server. Check your connection and try again.";

async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch only throws on network failure (offline, DNS, server not running).
    throw new Error(OFFLINE_MESSAGE);
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // 502/503/504 come from a proxy or host when the API itself is down.
    if ([502, 503, 504].includes(res.status)) throw new Error(OFFLINE_MESSAGE);
    // Validation errors (4xx) carry a useful message from our API, so show it.
    if (res.status < 500 && data?.error) throw new Error(data.error);
    throw new Error('Something went wrong on the server. Please try again.');
  }
  return data;
}

export const getNotes = () => request(BASE);

export const createNote = (note) =>
  request(BASE, { method: 'POST', body: JSON.stringify(note) });

export const updateNote = (id, note) =>
  request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(note) });

export const deleteNote = (id) => request(`${BASE}/${id}`, { method: 'DELETE' });
