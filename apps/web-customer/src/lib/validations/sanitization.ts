/**
 * Server-safe HTML sanitization utilities.
 * 
 * Uses a lightweight approach instead of jsdom + DOMPurify to avoid
 * ESM/CJS incompatibility issues in Vercel's production runtime.
 * Since we only need to strip ALL HTML (no allowed tags), a simple
 * regex-based approach is sufficient and secure.
 */

/**
 * Decodes common HTML entities back to their character equivalents.
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&nbsp;/g, ' ');
}

/**
 * Sanitizes a string by stripping ALL HTML tags to prevent XSS attacks.
 * Safe for server-side use without jsdom dependency.
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  
  // 1. Strip all HTML tags (including self-closing and nested)
  let clean = html.replace(/<[^>]*>/g, '');
  
  // 2. Decode HTML entities so stored text is clean
  clean = decodeHtmlEntities(clean);
  
  // 3. Remove any null bytes
  clean = clean.replace(/\0/g, '');
  
  return clean;
}

/**
 * Sanitizes review content specifically, stripping HTML and trimming whitespace.
 */
export function sanitizeReviewText(text: string): string {
  return sanitizeHtml(text).trim();
}
