"use client";

import { Download } from "lucide-react";
import * as React from "react";
import { HelpTip } from "@/components/help-tip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { scheduleToCsv } from "@/lib/csv";
import { summarizeFinancing } from "@/lib/finance";
import { usdExact } from "@/lib/format";

function parseMoney(value: string): number {
  const n = Number(value.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function FinancingCalculator({
  defaultPrice = 350_000,
  defaultDownPayment = 70_000,
  defaultRate = 7,
  defaultTermMonths = 72,
  compact = false,
}: {
  defaultPrice?: number;
  defaultDownPayment?: number;
  defaultRate?: number;
  defaultTermMonths?: number;
  compact?: boolean;
}) {
  const [price, setPrice] = React.useState(String(defaultPrice));
  const [down, setDown] = React.useState(String(defaultDownPayment));
  const [rate, setRate] = React.useState(String(defaultRate));
  const [term, setTerm] = React.useState(String(defaultTermMonths));
  const [showFullSchedule, setShowFullSchedule] = React.useState(false);

  const priceNum = parseMoney(price);
  const downNum = Math.min(parseMoney(down), priceNum);
  const principal = Math.max(0, priceNum - downNum);
  const rateNum = Math.min(30, Math.max(0, Number(rate) || 0));
  const termNum = Math.min(480, Math.max(1, Math.round(Number(term) || 1)));

  const summary = React.useMemo(
    () => summarizeFinancing(principal, rateNum, termNum),
    [principal, rateNum, termNum],
  );

  const downloadCsv = () => {
    const csv = scheduleToCsv(summary.schedule);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payment-schedule.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const visibleRows = showFullSchedule
    ? summary.schedule
    : summary.schedule.slice(0, 12);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment calculator</CardTitle>
        {!compact && (
          <HelpTip label="How does seller financing work?">
            Instead of the buyer paying everything on day one, they make a down
            payment and pay the rest in monthly installments directly to the
            seller - like a mortgage, but for a business. The numbers below
            show what those monthly payments would look like.
          </HelpTip>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="calc-price">Sale price</Label>
            <Input
              id="calc-price"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="calc-down">Down payment</Label>
            <Input
              id="calc-down"
              inputMode="numeric"
              value={down}
              onChange={(e) => setDown(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="calc-rate">Interest rate (% per year)</Label>
            <Input
              id="calc-rate"
              inputMode="decimal"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="calc-term">Length of loan (months)</Label>
            <Input
              id="calc-term"
              inputMode="numeric"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-6 grid gap-4 rounded-lg bg-primary/5 p-4 sm:grid-cols-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Amount financed
            </p>
            <p className="text-xl font-bold">{usdExact(principal)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Monthly payment
            </p>
            <p className="text-xl font-bold text-primary">
              {usdExact(summary.monthlyPayment)}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Total interest
            </p>
            <p className="text-xl font-bold">{usdExact(summary.totalInterest)}</p>
          </div>
        </div>

        {!compact && summary.schedule.length > 0 && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Payment schedule</h3>
              <Button type="button" variant="outline" size="sm" onClick={downloadCsv}>
                <Download aria-hidden="true" /> Download as CSV
              </Button>
            </div>
            <div className="mt-3 max-h-96 overflow-y-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Principal</TableHead>
                    <TableHead>Interest</TableHead>
                    <TableHead>Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleRows.map((row) => (
                    <TableRow key={row.month}>
                      <TableCell>{row.month}</TableCell>
                      <TableCell>{usdExact(row.payment)}</TableCell>
                      <TableCell>{usdExact(row.principal)}</TableCell>
                      <TableCell>{usdExact(row.interest)}</TableCell>
                      <TableCell>{usdExact(row.balance)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {summary.schedule.length > 12 && (
              <Button
                type="button"
                variant="link"
                className="mt-2"
                onClick={() => setShowFullSchedule((v) => !v)}
              >
                {showFullSchedule
                  ? "Show first year only"
                  : `Show all ${summary.schedule.length} months`}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
