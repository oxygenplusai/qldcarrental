const HTML_TAG_PATTERN = /<[^>]+>/g
const SCRIPT_TAG_PATTERN = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
const ZERO_WIDTH_CHARACTER_PATTERN = /[\u200B-\u200D\u2060\uFEFF]/g
const BIDI_OVERRIDE_PATTERN = /[\u202A-\u202E\u2066-\u2069]/g

function stripUnsafeCharacters(value: string) {
  return value
    .replace(CONTROL_CHARACTER_PATTERN, "")
    .replace(ZERO_WIDTH_CHARACTER_PATTERN, "")
    .replace(BIDI_OVERRIDE_PATTERN, "")
}

function normalizeWhitespace(value: string) {
  return stripUnsafeCharacters(value).replace(/\s+/g, " ").trim()
}

export function sanitizePlainText(value: string) {
  return normalizeWhitespace(value.replace(HTML_TAG_PATTERN, ""))
}

export function sanitizeRichText(value: string) {
  return normalizeWhitespace(value.replace(SCRIPT_TAG_PATTERN, "").replace(HTML_TAG_PATTERN, ""))
}

export function sanitizeLongFormText(value: string) {
  return stripUnsafeCharacters(value)
    .replace(SCRIPT_TAG_PATTERN, "")
    .replace(HTML_TAG_PATTERN, "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
