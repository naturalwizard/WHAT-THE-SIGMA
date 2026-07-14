"use client";

import * as React from "react";
import { toggleTaskAction } from "@/actions/deal";
import { Checkbox } from "@/components/ui/checkbox";
import type { DealTask } from "@/lib/deal-tasks";
import { cn } from "@/lib/utils";

const PHASE_LABELS: Record<DealTask["phase"], string> = {
  DUE_DILIGENCE: "Due diligence - verify everything",
  ESCROW: "Escrow & signing - money and paperwork",
  HANDOVER: "Handover - keys, accounts, and training",
};

export function DealChecklist({
  dealId,
  tasks,
  currentPhase,
  readOnly,
}: {
  dealId: string;
  tasks: DealTask[];
  currentPhase: DealTask["phase"] | null;
  readOnly: boolean;
}) {
  const [items, setItems] = React.useState(tasks);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const toggle = (taskId: string, done: boolean) => {
    setItems((prev) => prev.map((t) => (t.id === taskId ? { ...t, done } : t)));
    startTransition(async () => {
      const result = await toggleTaskAction(dealId, taskId, done);
      if (!result.ok) {
        setItems((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, done: !done } : t)),
        );
        setError(result.error ?? "Could not save that change");
      } else {
        setError(null);
      }
    });
  };

  const phases: DealTask["phase"][] = ["DUE_DILIGENCE", "ESCROW", "HANDOVER"];

  return (
    <div className="space-y-6" aria-busy={pending}>
      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-base text-destructive">
          {error}
        </p>
      )}
      {phases.map((phase) => {
        const phaseTasks = items.filter((t) => t.phase === phase);
        const doneCount = phaseTasks.filter((t) => t.done).length;
        const isCurrent = phase === currentPhase;
        return (
          <section
            key={phase}
            className={cn(
              "rounded-lg border p-4",
              isCurrent && "border-primary bg-primary/5",
            )}
          >
            <h3 className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">
              {PHASE_LABELS[phase]}
              <span className="text-sm font-medium text-muted-foreground">
                {doneCount} of {phaseTasks.length} done
                {isCurrent && " · current stage"}
              </span>
            </h3>
            <ul className="mt-3 space-y-3">
              {phaseTasks.map((task) => (
                <li key={task.id} className="flex items-start gap-3">
                  <Checkbox
                    id={`task-${task.id}`}
                    checked={task.done}
                    disabled={readOnly || pending}
                    onCheckedChange={(checked) => toggle(task.id, checked === true)}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`task-${task.id}`}
                    className={cn(
                      "cursor-pointer text-base leading-relaxed",
                      task.done && "text-muted-foreground line-through",
                    )}
                  >
                    {task.title}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
