import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const purify = DOMPurify(window);

/**
 * Sanitizes a string to prevent XSS attacks.
 * Only use this on the server side unless you have DOMPurify available in the browser.
 */
export function sanitizeHtml(html: string): string {
  return purify.sanitize(html, {
    ALLOWED_TAGS: [], // Strip all HTML by default for text fields
    ALLOWED_ATTR: [],
  });
}

/**
 * Sanitizes review content specifically, allowing no HTML but trimming whitespace.
 */
export function sanitizeReviewText(text: string): string {
  const sanitized = purify.sanitize(text, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
  return sanitized.trim();
}
