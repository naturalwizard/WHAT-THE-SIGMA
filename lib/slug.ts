/** URL-safe slug from a listing title, with a short random suffix for uniqueness. */
export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "listing";
}

export function uniqueSlug(title: string): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${slugify(title)}-${suffix}`;
}
