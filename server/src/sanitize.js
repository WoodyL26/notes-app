import sanitizeHtml from 'sanitize-html';

// Notes are stored as HTML from the rich-text editor. Never trust HTML from the client:
// anyone can call the API directly and send <script> or onerror="..." (stored XSS).
// We keep only the tags the editor can produce and drop everything else.
const OPTIONS = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'label', 'input', 'span', 'div'],
  allowedAttributes: {
    ul: ['data-type'],
    li: ['data-type', 'data-checked'],
    input: ['type', 'checked'],
  },
  allowedSchemes: [],
  // Only checkboxes are allowed as <input>; anything else is removed.
  exclusiveFilter: (frame) => frame.tag === 'input' && frame.attribs.type !== 'checkbox',
};

// Editor output always starts with a tag (e.g. <p>); anything else is plain text.
const looksLikeHtml = (text) => /^\s*<[a-z]/i.test(text);

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Plain text (e.g. sent with curl) is turned into paragraphs so it displays the same way.
export function toSafeHtml(content = '') {
  if (!content.trim()) return '';
  const html = looksLikeHtml(content)
    ? content
    : content
        .split('\n')
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('');
  return sanitizeHtml(html, OPTIONS);
}
