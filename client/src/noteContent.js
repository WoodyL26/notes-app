import DOMPurify from 'dompurify';

// Editor output always starts with a tag (e.g. <p>); anything else is plain text.
const looksLikeHtml = (text) => /^\s*<[a-z]/i.test(text);

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Notes saved before rich text was added are plain text. Convert them to paragraphs
// so line breaks survive when they're shown or opened in the editor.
export function toHtml(content = '') {
  if (!content) return '';
  if (looksLikeHtml(content)) return content;
  return content
    .split('\n')
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

// The server already sanitises, but we sanitise again before using v-html (defence in depth).
export function safeHtml(content) {
  return DOMPurify.sanitize(toHtml(content));
}

// Plain text version for search.
export function toPlainText(content = '') {
  const div = document.createElement('div');
  div.innerHTML = safeHtml(content);
  return div.textContent ?? '';
}
