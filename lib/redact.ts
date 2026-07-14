/**
 * Basic PII redaction for public listing pages.
 * Sensitive contact details and exact locations stay behind the NDA;
 * this scrubs anything a seller pasted into free-text fields.
 */

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Phone numbers like 555-123-4567, (555) 123 4567, +1 555.123.4567
const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]?\d{4}\b/g;

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;

// Street addresses like "1234 Main St" or "88 Oak Avenue"
const STREET_RE =
  /\b\d{1,5}\s+(?:[A-Za-z0-9'.]+\s+){0,3}(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|ct|court|hwy|highway|pkwy|parkway|pl|place)\b\.?/gi;

export const REDACTED_PLACEHOLDER = "[shared after NDA]";

export function redactPII(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(EMAIL_RE, REDACTED_PLACEHOLDER)
    .replace(URL_RE, REDACTED_PLACEHOLDER)
    .replace(PHONE_RE, REDACTED_PLACEHOLDER)
    .replace(STREET_RE, REDACTED_PLACEHOLDER);
}
