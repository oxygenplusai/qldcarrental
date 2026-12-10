import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import path from "node:path"

const { sanitizePlainText, sanitizeRichText, sanitizeLongFormText } = await import("../lib/sanitize.ts")

function assertNoHtml(value, label) {
  assert.equal(/[<>]/.test(value), false, `${label} should not contain HTML brackets`)
  assert.equal(/<script/i.test(value), false, `${label} should not contain script tags`)
}

async function readProjectFile(relativePath) {
  const filePath = path.join(process.cwd(), relativePath)
  return readFile(filePath, "utf8")
}

const plainTextResult = sanitizePlainText(
  `  <img src=x onerror="alert(1)"> Toyota \u200B \u202E<script>alert(1)</script>  `
)
assert.equal(plainTextResult, "Toyota alert(1)")
assertNoHtml(plainTextResult, "sanitizePlainText")

const richTextResult = sanitizeRichText(
  `Premium <SCRIPT>alert(1)</SCRIPT> ride with <b>clean</b> finish <img src=x onerror=alert(1)>`
)
assert.equal(richTextResult, "Premium ride with clean finish")
assertNoHtml(richTextResult, "sanitizeRichText")

const longFormResult = sanitizeLongFormText(
  `First line\r\n<script>alert(1)</script>\r\n\r\nSecond <b>line</b>\u200B`
)
assert.equal(longFormResult, "First line\n\nSecond line")
assertNoHtml(longFormResult, "sanitizeLongFormText")

const carValidationSource = await readProjectFile("lib/validation/car.ts")
assert.match(carValidationSource, /sanitizePlainText/)
assert.match(carValidationSource, /sanitizeRichText/)
assert.match(carValidationSource, /description:[\s\S]*sanitizeRichText/)
assert.match(carValidationSource, /name:\s*sanitizedString/)
assert.match(carValidationSource, /brand:\s*sanitizedString/)

const filterValidationSource = await readProjectFile("lib/validation/filters.ts")
assert.match(filterValidationSource, /sanitizePlainText/)
assert.match(filterValidationSource, /name:\s*filterNameSchema/)

const blogValidationSource = await readProjectFile("lib/validation/blog.ts")
assert.match(blogValidationSource, /sanitizePlainText/)
assert.match(blogValidationSource, /sanitizeLongFormText/)
assert.match(blogValidationSource, /content:[\s\S]*sanitizeLongFormText/)

const carServiceSource = await readProjectFile("lib/services/cars.ts")
assert.match(carServiceSource, /sanitizePlainText/)
assert.match(carServiceSource, /sanitizeLongFormText/)

const blogServiceSource = await readProjectFile("lib/services/blog.ts")
assert.match(blogServiceSource, /sanitizePlainText/)
assert.match(blogServiceSource, /sanitizeLongFormText/)

console.log("Sanitization audit passed.")
