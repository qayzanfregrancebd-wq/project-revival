import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function Labeled({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function Pick({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-auto min-h-[2.875rem] w-full rounded-[2px] border-input bg-transparent text-base text-cream">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="min-h-11 text-base">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Modal({ open, onClose, title, description, children }: { open: boolean; onClose: () => void; title: string; description: string; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent className="max-h-[92svh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-[2px] border-border bg-card p-4 sm:p-6" data-lenis-prevent>
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-medium text-cream">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Two-step delete so a single tap never removes anything. */
export function DeleteButton({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const [armed, setArmed] = useState(false);
  return armed ? (
    <span className="inline-flex gap-2">
      <button type="button" className="btn min-h-11 border-destructive bg-destructive px-3 text-[0.7rem] text-destructive-foreground" onClick={onConfirm}>
        Confirm delete
      </button>
      <button type="button" className="btn-ghost min-h-11 px-3 text-[0.7rem]" onClick={() => setArmed(false)}>
        Keep
      </button>
    </span>
  ) : (
    <button type="button" aria-label={`Delete ${label}`} className="btn-ghost min-h-11 px-3 text-[0.7rem]" onClick={() => setArmed(true)}>
      Delete
    </button>
  );
}

export const num = (v: string) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
