/**
 * HTML sanitizer - strips dangerous elements and attributes.
 * Uses blocklist approach for compatibility with rich HTML content from AI responses.
 */
export function sanitizeHtml(html) {
  if (!html) return ''
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<svg[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<math[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<form[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<input[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<details[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*\S+/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:(?!image\/)/gi, 'data-unsafe:')
    .replace(/<iframe[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<object[\s\S]*?>/gi, '<!-- removed -->')
    .replace(/<embed[\s\S]*?>/gi, '<!-- removed -->')
}
