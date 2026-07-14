"use client";

import { HelpCircle } from "lucide-react";
import * as React from "react";

/**
 * Plain-language explainer. A visible click-to-open note instead of a
 * hover tooltip: easier for older users, works on touch, keyboard friendly.
 */
export function HelpTip({
  label = "What does this mean?",
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <span className="block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-2 hover:no-underline"
      >
        <HelpCircle className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      {open && (
        <span className="mt-2 block rounded-md border border-border bg-muted p-3 text-sm leading-relaxed text-foreground">
          {children}
        </span>
      )}
    </span>
  );
}
