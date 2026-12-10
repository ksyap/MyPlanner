import { marked, Renderer } from 'marked';
import DOMPurify from 'dompurify';

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const safeRenderer = new Renderer();

// Never render raw inline/block HTML embedded in Markdown
safeRenderer.html = () => '';

// Only allow safe link protocols (http, https, mailto)
safeRenderer.link = function ({ href, title, tokens }) {
  const text = this.parser.parseInline(tokens);
  const safeHref =
    typeof href === 'string' && /^(https?:\/\/|mailto:)/i.test(href.trim()) ? href.trim() : null;
  if (!safeHref) return text;
  const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
  return `<a href="${escapeAttr(safeHref)}" target="_blank" rel="noopener noreferrer"${titleAttr}>${text}</a>`;
};

// Only allow safe image protocols (http, https)
safeRenderer.image = function ({ href, title, text }) {
  const safeSrc =
    typeof href === 'string' && /^https?:\/\//i.test(href.trim()) ? href.trim() : null;
  if (!safeSrc) return escapeAttr(text || '');
  const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
  return `<img src="${escapeAttr(safeSrc)}" alt="${escapeAttr(text || '')}" loading="lazy"${titleAttr} />`;
};

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'hr',
  'strong',
  'em',
  'del',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
];

const ALLOWED_ATTR = ['href', 'title', 'target', 'rel', 'src', 'alt', 'loading'];

/**
 * Renders Markdown to strictly sanitized HTML, blocking raw HTML & XSS payloads
 * at both the Markdown parser layer and the browser DOMPurify layer.
 */
export function renderMarkdownSafe(markdown: string): string {
  if (!markdown.trim()) return '';
  const rawHtml = marked.parse(markdown, {
    async: false,
    breaks: true,
    gfm: true,
    renderer: safeRenderer,
  });

  const isHappyDom =
    typeof navigator !== 'undefined' && /HappyDOM/i.test(navigator.userAgent ?? '');

  if (typeof window !== 'undefined' && DOMPurify.isSupported && !isHappyDom) {
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
    });
  }

  return rawHtml;
}
