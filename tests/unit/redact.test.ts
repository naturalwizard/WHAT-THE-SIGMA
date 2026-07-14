import { describe, expect, it } from "vitest";
import { redactPII, REDACTED_PLACEHOLDER } from "@/lib/redact";

describe("redactPII", () => {
  it("hides email addresses", () => {
    const out = redactPII("Reach me at margaret.chen@example.com anytime");
    expect(out).not.toContain("margaret.chen@example.com");
    expect(out).toContain(REDACTED_PLACEHOLDER);
  });

  it("hides phone numbers in common formats", () => {
    for (const phone of ["555-201-8890", "(555) 201 8890", "+1 555.201.8890"]) {
      const out = redactPII(`Call ${phone} today`);
      expect(out, phone).not.toContain(phone);
    }
  });

  it("hides URLs", () => {
    const out = redactPII("See www.my-hvac-co.com or https://myhvac.example.com/about");
    expect(out).not.toContain("www.my-hvac-co.com");
    expect(out).not.toContain("https://myhvac.example.com/about");
  });

  it("hides street addresses", () => {
    const out = redactPII("We're located at 1180 Wayne Ave near downtown");
    expect(out).not.toContain("1180 Wayne Ave");
  });

  it("leaves ordinary business copy alone", () => {
    const text =
      "Revenue was $350,000 last year with 420 maintenance agreements and 7 employees since 2001.";
    expect(redactPII(text)).toBe(text);
  });

  it("handles null and empty input", () => {
    expect(redactPII(null)).toBe("");
    expect(redactPII("")).toBe("");
  });
});
