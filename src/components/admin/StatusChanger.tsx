"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

const STATUSES = [
  { value: "PENDING", label: "PENDING" },
  { value: "PAID", label: "PAID" },
  { value: "PROCESSING", label: "PROCESSING" },
  { value: "SHIPPED", label: "SHIPPED" },
  { value: "DELIVERED", label: "DELIVERED" },
  { value: "CANCELLED", label: "CANCELLED" },
  { value: "REFUNDED", label: "REFUNDED" },
] as const;

export function StatusChanger({ currentStatus }: { currentStatus: string }) {
  const [status, setStatus] = useState(currentStatus);

  return (
    <>
      <select
        name="status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="w-full appearance-none rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-accent"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <SubmitButton disabled={status === currentStatus} />
    </>
  );
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:hover:scale-100"
    >
      {pending && <Loader2 size={14} className="animate-spin" />}
      {pending ? "Зберігаємо..." : "Зберегти"}
    </button>
  );
}
