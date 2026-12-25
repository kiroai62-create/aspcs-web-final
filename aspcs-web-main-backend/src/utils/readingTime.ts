/** Strips HTML tags from a string, collapsing whitespace. */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Computes an estimated reading time in minutes from HTML/plain content,
 *  assuming an average adult reading speed of ~200 words per minute.
 *  Always returns at least 1 minute for non-empty content. */
export function computeReadingTime(content: string, wordsPerMinute = 200): number {
  const text = stripHtml(content || "");
  if (!text) return 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}
