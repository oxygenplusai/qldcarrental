import { sanitizePlainText } from "@/lib/sanitize"

export function slugify(value: string) {
  return sanitizePlainText(value)
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[-\s]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}
