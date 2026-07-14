import { describe, expect, it } from "vitest";
import { csvEscape, scheduleToCsv, toCsv } from "@/lib/csv";
import { buildAmortizationSchedule } from "@/lib/finance";

describe("csvEscape", () => {
  it("passes plain values through", () => {
    expect(csvEscape("hello")).toBe("hello");
    expect(csvEscape(42)).toBe("42");
  });

  it("quotes values containing commas, quotes, or newlines", () => {
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape("line1\nline2")).toBe('"line1\nline2"');
  });
});

describe("scheduleToCsv", () => {
  it("emits a header plus one line per month", () => {
    const schedule = buildAmortizationSchedule(120_000, 7, 60);
    const csv = scheduleToCsv(schedule);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(61);
    expect(lines[0]).toBe("Month,Payment,Principal,Interest,Remaining Balance");
  });

  it("writes amounts with two decimals and ends with a zero balance", () => {
    const schedule = buildAmortizationSchedule(50_000, 6, 12);
    const csv = scheduleToCsv(schedule);
    const lines = csv.trim().split("\r\n");
    const firstRow = lines[1].split(",");
    expect(firstRow[0]).toBe("1");
    expect(firstRow[1]).toMatch(/^\d+\.\d{2}$/);
    const lastRow = lines[lines.length - 1].split(",");
    expect(lastRow[4]).toBe("0.00");
  });
});

describe("toCsv", () => {
  it("builds arbitrary tables", () => {
    const csv = toCsv(["a", "b"], [["1", "x,y"]]);
    expect(csv).toBe('a,b\r\n1,"x,y"\r\n');
  });
});
