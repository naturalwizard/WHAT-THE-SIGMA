import type { DealStatus } from "@prisma/client";

export interface DealTask {
  id: string;
  phase: "DUE_DILIGENCE" | "ESCROW" | "HANDOVER";
  title: string;
  done: boolean;
  doneAt?: string | null;
}

/** Plain-language default checklist for every new deal room. */
const TASK_TEMPLATE: Array<Pick<DealTask, "id" | "phase" | "title">> = [
  // Due diligence
  { id: "dd-books", phase: "DUE_DILIGENCE", title: "Buyer reviews 3 years of financials (P&L, tax returns, bank statements)" },
  { id: "dd-verify", phase: "DUE_DILIGENCE", title: "Verify revenue against bank deposits" },
  { id: "dd-lease", phase: "DUE_DILIGENCE", title: "Review the lease and talk to the landlord about transfer" },
  { id: "dd-licenses", phase: "DUE_DILIGENCE", title: "List licenses/permits and confirm they can transfer" },
  { id: "dd-equipment", phase: "DUE_DILIGENCE", title: "Walk through equipment and inventory together" },
  { id: "dd-staff", phase: "DUE_DILIGENCE", title: "Agree on a plan for employees (who stays, who is told when)" },
  { id: "dd-attorney", phase: "DUE_DILIGENCE", title: "Each side has an attorney review the draft purchase agreement" },
  { id: "dd-financing", phase: "DUE_DILIGENCE", title: "Finalize financing (seller note terms and/or bank loan)" },
  // Escrow
  { id: "es-open", phase: "ESCROW", title: "Open escrow with a neutral escrow/closing agent" },
  { id: "es-deposit", phase: "ESCROW", title: "Buyer deposits the down payment into escrow" },
  { id: "es-note", phase: "ESCROW", title: "Sign the promissory note and security agreement (if seller financed)" },
  { id: "es-agreement", phase: "ESCROW", title: "Both parties sign the final purchase agreement" },
  { id: "es-close", phase: "ESCROW", title: "Escrow closes and funds are released to the seller" },
  // Handover
  { id: "ho-keys", phase: "HANDOVER", title: "Hand over keys, alarm codes, and passwords" },
  { id: "ho-accounts", phase: "HANDOVER", title: "Transfer utility, vendor, and software accounts" },
  { id: "ho-bank", phase: "HANDOVER", title: "Set up new bank account / merchant processing" },
  { id: "ho-customers", phase: "HANDOVER", title: "Announce the transition to customers together" },
  { id: "ho-training", phase: "HANDOVER", title: "Complete the agreed training/transition period" },
  { id: "ho-payments", phase: "HANDOVER", title: "Set up the monthly seller-financing payment (if any)" },
  { id: "ho-celebrate", phase: "HANDOVER", title: "Confirm the handover is complete - congratulations!" },
];

export function buildDefaultTasks(): DealTask[] {
  return TASK_TEMPLATE.map((t) => ({ ...t, done: false, doneAt: null }));
}

export const DEAL_STAGES: DealStatus[] = [
  "OPEN",
  "DUE_DILIGENCE",
  "ESCROW",
  "HANDOVER",
  "CLOSED",
];

export const DEAL_STAGE_LABELS: Record<DealStatus, string> = {
  OPEN: "Getting started",
  DUE_DILIGENCE: "Due diligence",
  ESCROW: "Escrow & signing",
  HANDOVER: "Handover",
  CLOSED: "Closed",
};

export function nextStage(status: DealStatus): DealStatus | null {
  const idx = DEAL_STAGES.indexOf(status);
  if (idx < 0 || idx >= DEAL_STAGES.length - 1) return null;
  return DEAL_STAGES[idx + 1];
}

/** Phase whose tasks must be complete before advancing out of `status`. */
export function phaseForStatus(status: DealStatus): DealTask["phase"] | null {
  switch (status) {
    case "DUE_DILIGENCE":
      return "DUE_DILIGENCE";
    case "ESCROW":
      return "ESCROW";
    case "HANDOVER":
      return "HANDOVER";
    default:
      return null;
  }
}

export function parseTasks(tasks: unknown): DealTask[] {
  if (!Array.isArray(tasks)) return [];
  return tasks.filter(
    (t): t is DealTask =>
      Boolean(t) &&
      typeof t === "object" &&
      typeof (t as DealTask).id === "string" &&
      typeof (t as DealTask).title === "string",
  );
}
