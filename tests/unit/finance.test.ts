import { describe, expect, it } from "vitest";
import {
  buildAmortizationSchedule,
  monthlyPayment,
  summarizeFinancing,
} from "@/lib/finance";

describe("monthlyPayment", () => {
  it("matches the standard amortization formula", () => {
    // $100,000 at 6% for 10 years -> classic reference value $1,110.21
    expect(monthlyPayment(100_000, 6, 120)).toBeCloseTo(1110.21, 2);
  });

  it("computes a typical seller-note payment", () => {
    // $280,000 financed at 7% over 84 months
    expect(monthlyPayment(280_000, 7, 84)).toBeCloseTo(4225.93, 0);
  });

  it("handles 0% interest as straight division", () => {
    expect(monthlyPayment(120_000, 0, 60)).toBe(2000);
  });

  it("returns 0 for a zero principal", () => {
    expect(monthlyPayment(0, 7, 60)).toBe(0);
  });

  it("rejects invalid inputs", () => {
    expect(() => monthlyPayment(-1, 7, 60)).toThrow();
    expect(() => monthlyPayment(100_000, -2, 60)).toThrow();
    expect(() => monthlyPayment(100_000, 7, 0)).toThrow();
    expect(() => monthlyPayment(100_000, 7, 12.5)).toThrow();
  });
});

describe("buildAmortizationSchedule", () => {
  it("produces one row per month and ends at zero balance", () => {
    const schedule = buildAmortizationSchedule(280_000, 7, 84);
    expect(schedule).toHaveLength(84);
    expect(schedule[schedule.length - 1].balance).toBe(0);
  });

  it("pays off exactly the principal across all rows", () => {
    const schedule = buildAmortizationSchedule(349_000, 8, 72);
    const totalPrincipal = schedule.reduce((sum, row) => sum + row.principal, 0);
    expect(totalPrincipal).toBeCloseTo(349_000, 1);
  });

  it("keeps each row internally consistent (payment = principal + interest)", () => {
    const schedule = buildAmortizationSchedule(100_000, 6, 120);
    for (const row of schedule) {
      expect(row.payment).toBeCloseTo(row.principal + row.interest, 2);
    }
  });

  it("has strictly decreasing balances", () => {
    const schedule = buildAmortizationSchedule(50_000, 9, 36);
    for (let i = 1; i < schedule.length; i++) {
      expect(schedule[i].balance).toBeLessThan(schedule[i - 1].balance);
    }
  });

  it("handles 0% loans", () => {
    const schedule = buildAmortizationSchedule(24_000, 0, 24);
    expect(schedule).toHaveLength(24);
    expect(schedule[0].payment).toBe(1000);
    expect(schedule[0].interest).toBe(0);
    expect(schedule[23].balance).toBe(0);
  });
});

describe("summarizeFinancing", () => {
  it("reports totals that agree with the schedule", () => {
    const summary = summarizeFinancing(100_000, 6, 120);
    expect(summary.monthlyPayment).toBeCloseTo(1110.21, 2);
    expect(summary.totalPaid).toBeCloseTo(
      summary.schedule.reduce((s, r) => s + r.payment, 0),
      2,
    );
    // Known total interest for this loan is about $33,224.60
    expect(summary.totalInterest).toBeGreaterThan(33_000);
    expect(summary.totalInterest).toBeLessThan(33_500);
  });

  it("returns an empty schedule for zero principal", () => {
    const summary = summarizeFinancing(0, 7, 60);
    expect(summary.schedule).toHaveLength(0);
    expect(summary.monthlyPayment).toBe(0);
    expect(summary.totalInterest).toBe(0);
  });
});
