"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Props = {
  open: boolean;
  current: number;
  onClose: () => void;
  onConfirm: (nextTotal: number, reason?: string) => void;
};

export default function EditStepsDialog({ open, current, onClose, onConfirm }: Props) {
  const [value, setValue] = useState<string>(String(current));
  const [reason, setReason] = useState<string>("Correction");

  useEffect(() => {
    if (open) {
      setValue(String(current));
      setReason("Correction");
    }
  }, [open, current]);

  const parsed = useMemo(() => {
    const n = Number(value.replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? n : NaN;
  }, [value]);

  const error =
    value.trim() === ""
      ? "Enter a number"
      : Number.isNaN(parsed)
      ? "Invalid number"
      : parsed > 1_000_000
      ? "That seems unusually high"
      : undefined;

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit total steps</DialogTitle>
          <DialogDescription>
            Set an exact total if the sensor over/under-counted. This is saved locally with a small audit note.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <label className="block text-sm">
            New total
            <Input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} className="mt-1" />
          </label>

          <label className="block text-sm">
            Reason (optional)
            <Input value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1" />
          </label>

          <div className="rounded-md bg-muted p-3 text-sm">
            <div>Current: <span className="font-medium">{current.toLocaleString()}</span></div>
            <div>New: <span className="font-medium">{Number.isNaN(parsed) ? "-" : parsed.toLocaleString()}</span></div>
            <div>Difference: <span className="font-medium">
              {Number.isNaN(parsed) ? "-" : (parsed - current).toLocaleString()}
            </span></div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button
              onClick={() => {
                if (!error && !Number.isNaN(parsed)) {
                  onConfirm(parsed, reason?.trim() || undefined);
                  onClose();
                }
              }}
              disabled={!!error || Number.isNaN(parsed)}
            >
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
