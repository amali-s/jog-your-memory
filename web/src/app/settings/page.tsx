"use client";

import { useState, useEffect } from "react";
import { storageJSON } from "@/lib/storage";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Cal = { threshold: number; minIntervalMs: number; alpha: number; motionRmsMin: number };
const KEY = "steps:calibration";
const DEF: Cal = { threshold: 1.6, minIntervalMs: 320, alpha: 0.95, motionRmsMin: 2.8 };

function readCal(): Cal {
    const saved = storageJSON.get<Partial<Cal>>(KEY, {});
    const alpha = Math.min(0.99, Math.max(0.8, saved.alpha ?? DEF.alpha));
    return {
    threshold: saved.threshold ?? DEF.threshold,
    minIntervalMs: saved.minIntervalMs ?? DEF.minIntervalMs,
    motionRmsMin: saved.motionRmsMin ?? DEF.motionRmsMin,
    alpha,
  };
}

export default function SettingsPage() {
  const [cal, setCal] = useState<Cal>(() => readCal());

  useEffect(() => {
    const alpha = Math.min(0.99, Math.max(0.8, cal.alpha));
    storageJSON.set(KEY, { ...cal, alpha });
  }, [cal]);

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <Card className="p-4 space-y-3">
        <label className="block text-sm">Threshold (m/s²)
          <Input
            type="number" step="0.05" className="mt-1"
            value={cal.threshold}
            onChange={(e)=>setCal({ ...cal, threshold: Number(e.target.value) })}
          />
        </label>

        <label className="block text-sm">Min interval (ms)
          <Input
            type="number" step="10" className="mt-1"
            value={cal.minIntervalMs}
            onChange={(e)=>setCal({ ...cal, minIntervalMs: Number(e.target.value) })}
          />
        </label>

        <label className="block text-sm">Gravity α (0.95–0.98)
          <Input
            type="number" step="0.01" className="mt-1"
            value={cal.alpha}
            onChange={(e)=>setCal({ ...cal, alpha: Number(e.target.value) })}
          />
        </label>

        <label className="block text-sm">Motion RMS min (m/s²)
          <Input
            type="number" step="0.1" className="mt-1"
            value={cal.motionRmsMin}
            onChange={(e)=>setCal({ ...cal, motionRmsMin: Number(e.target.value) })}
          />
        </label>

        <Button onClick={() => setCal(DEF)}>Reset defaults</Button>
      </Card>

      <Card className="p-4 space-y-2 text-sm">
        <div className="font-medium">If “Allow” doesn’t appear</div>
        <ol className="list-disc pl-5 space-y-1">
          <li>iOS Settings → Safari (or your browser) → <b>Motion & Orientation Access</b> → On</li>
          <li>Reload the page</li>
        </ol>
      </Card>
    </main>
  );
}
