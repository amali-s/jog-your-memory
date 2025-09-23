"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import ManualAddCard from "@/components/ManualAddCard";
import MemoryTile from "@/components/MemoryTile";
import MotionPermissionDialog from "@/components/MotionPermissionDialog";
import EditStepsDialog from "@/components/EditStepsDialog";
import { useStepDetector } from "@/hooks/useStepDetector";
import { toast } from "sonner";
import Link from "next/link";


const DEMO_MEMORIES = [
  { id: "m1", title: "Boardwalk Day", requiredSteps: 1242 },
  { id: "m2", title: "Kayak Trip", requiredSteps: 5300 },
  { id: "m3", title: "Sunset Picnic", requiredSteps: 9100 },
];

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // get the hook values first so they're in scope for handlers below
  const { total, permission, requestPermission, addManual, reset, setExact } = useStepDetector();

  // declare derived values / handlers BEFORE using them in JSX
  const needsPermission = permission !== "granted";

  const handleGrant = async (): Promise<void> => {
    const status = await requestPermission();
    toast(status === "granted" ? "Motion access granted" : "Motion access denied");
  };

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-semibold flex items-center justify-between"> 
        Pedometer
        <Link href="/settings" className="text-sm underline text-muted-foreground">
        Settings
        </Link>
        </h1>


      <Card className="flex items-center justify-between rounded-2xl p-5">
        <div>
          <div className="text-sm text-muted-foreground">Total steps</div>
          <div className="text-4xl font-bold">{total.toLocaleString()}</div>
        </div>
        <div className="flex gap-2">
          <button className="rounded-xl bg-muted px-3 py-2 text-sm" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button className="rounded-xl bg-muted px-3 py-2 text-sm" onClick={reset}>
            Reset
          </button>
        </div>
      </Card>

      <ManualAddCard onAdd={addManual} />

      <div className="grid grid-cols-2 gap-3">
        {DEMO_MEMORIES.map((m) => (
          <MemoryTile key={m.id} memory={m} totalSteps={total} />
        ))}
      </div>

      {/* Use an async wrapper so prop type is Promise<void> */}
      <MotionPermissionDialog open={needsPermission} onGrant={async () => { await handleGrant(); }} />

      {/* Optional fallback button during testing */}
      {needsPermission && (
        <button
          className="fixed bottom-4 left-4 right-4 z-[100] rounded-xl bg-foreground text-background py-3 font-medium shadow"
          onClick={handleGrant}
        >
          Enable Motion (fallback)
        </button>
      )}

      <EditStepsDialog
        open={editOpen}
        current={total}
        onClose={() => setEditOpen(false)}
        onConfirm={(next: number, reason?: string) => setExact(next, reason)}
      />
    </main>
  );
}

