import type { AmortizationRow } from "./finance";

/** Escape a value for CSV (RFC 4180 style). */
export function csvEscape(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const lines = [headers.map(csvEscape).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

/** Payment schedule CSV for download ("payment-schedule.csv"). */
export function scheduleToCsv(schedule: AmortizationRow[]): string {
  return toCsv(
    ["Month", "Payment", "Principal", "Interest", "Remaining Balance"],
    schedule.map((row) => [
      row.month,
      row.payment.toFixed(2),
      row.principal.toFixed(2),
      row.interest.toFixed(2),
      row.balance.toFixed(2),
    ]),
  );
}
