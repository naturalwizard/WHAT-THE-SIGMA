/**
 * Seller-financing math. Standard amortization with monthly compounding.
 * Pure functions - no framework imports - so they are easy to test and reuse
 * (UI calculator, CSV export, LOI/listing payment previews).
 */

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface FinancingSummary {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
  schedule: AmortizationRow[];
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Fixed monthly payment for a loan.
 * @param principal amount financed, in dollars
 * @param annualRatePct annual interest rate as a percent (e.g. 7 for 7%)
 * @param termMonths number of monthly payments
 */
export function monthlyPayment(
  principal: number,
  annualRatePct: number,
  termMonths: number,
): number {
  if (!Number.isFinite(principal) || principal < 0) {
    throw new Error("principal must be a non-negative number");
  }
  if (!Number.isFinite(annualRatePct) || annualRatePct < 0) {
    throw new Error("rate must be a non-negative number");
  }
  if (!Number.isInteger(termMonths) || termMonths <= 0) {
    throw new Error("termMonths must be a positive integer");
  }
  if (principal === 0) return 0;

  const r = annualRatePct / 100 / 12;
  if (r === 0) return round2(principal / termMonths);

  const factor = Math.pow(1 + r, termMonths);
  return round2((principal * r * factor) / (factor - 1));
}

/** Full month-by-month payment schedule. The last payment absorbs rounding. */
export function buildAmortizationSchedule(
  principal: number,
  annualRatePct: number,
  termMonths: number,
): AmortizationRow[] {
  const payment = monthlyPayment(principal, annualRatePct, termMonths);
  if (principal === 0) return [];

  const r = annualRatePct / 100 / 12;
  const rows: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= termMonths; month++) {
    const interest = round2(balance * r);
    let principalPart = round2(payment - interest);
    let actualPayment = payment;

    if (month === termMonths || principalPart >= balance) {
      // Final payment: clear the remaining balance exactly.
      principalPart = round2(balance);
      actualPayment = round2(principalPart + interest);
    }

    balance = round2(balance - principalPart);
    rows.push({
      month,
      payment: actualPayment,
      principal: principalPart,
      interest,
      balance: Math.max(0, balance),
    });
    if (balance <= 0) break;
  }

  return rows;
}

export function summarizeFinancing(
  principal: number,
  annualRatePct: number,
  termMonths: number,
): FinancingSummary {
  const schedule = buildAmortizationSchedule(principal, annualRatePct, termMonths);
  const totalPaid = round2(schedule.reduce((sum, row) => sum + row.payment, 0));
  const totalInterest = round2(
    schedule.reduce((sum, row) => sum + row.interest, 0),
  );
  return {
    monthlyPayment: schedule[0]?.payment ?? 0,
    totalPaid,
    totalInterest,
    schedule,
  };
}
