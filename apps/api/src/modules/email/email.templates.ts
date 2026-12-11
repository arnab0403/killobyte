import fs = require("node:fs");
import path = require("node:path");
import type { TemplateValues } from "./email.types";

// The templates live beside src/ (apps/api/email-template), so this path works from src/ and from dist/.
const templateDirectory = path.resolve(__dirname, "..", "..", "..", "email-template");
const placeholderPattern = /\{\{(\w+)\}\}/g;
const templateCache = new Map<string, string>();

// Escapes values so a name like "<b>Ada" cannot change the layout of an HTML email.
function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Reads a template file once and reuses it for later emails.
function readTemplateFile(fileName: string) {
  const cached = templateCache.get(fileName);
  if (cached !== undefined) return cached;
  const contents = fs.readFileSync(path.join(templateDirectory, fileName), "utf8");
  templateCache.set(fileName, contents);
  return contents;
}

// Replaces every {{placeholder}} and fails loudly when a template asks for a value nobody supplied.
function fillPlaceholders(template: string, values: TemplateValues, format: (value: string) => string) {
  return template.replace(placeholderPattern, (_match, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`The email template needs a value for "${key}".`);
    return format(value);
  });
}

// Builds the HTML and plain-text bodies of one template, such as "beta-confirmation".
// Values every email shares, such as the footer's copyright year, are added here so callers need not pass them.
function renderTemplate(templateName: string, values: TemplateValues) {
  const allValues = { year: String(new Date().getFullYear()), ...values };
  return {
    html: fillPlaceholders(readTemplateFile(`${templateName}.html`), allValues, escapeHtml),
    text: fillPlaceholders(readTemplateFile(`${templateName}.txt`), allValues, (value) => value),
  };
}

export = { renderTemplate };
