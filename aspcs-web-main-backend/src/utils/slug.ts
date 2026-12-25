/** Converts arbitrary text into a URL-friendly slug. */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Ensures a slug is unique by appending -2, -3, ... when `exists` returns true. */
export function ensureUniqueSlug(
  baseSlug: string,
  exists: (candidate: string) => boolean
): string {
  let candidate = baseSlug;
  let counter = 2;
  while (exists(candidate)) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
  return candidate;
}
