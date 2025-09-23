"use client";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { storageJSON } from "@/lib/storage";

type Cal = { threshold: number; minIntervalMs: number; alpha: number };
const KEY = "steps:calibration";

export default function SettingsPage() {
  const [cal, setCal] = useState<Cal>(() =>
    storageJSON.get<Cal>(KEY, { threshold: 1.2, minIntervalMs: 300, alpha: 0.92 })
  );

  useEffect(() => { storageJSON.set(KEY, cal); }, [cal]);

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Card className="p-4 space-y-3">
        <label className="block text-sm">Threshold
          <Input type="number" step="0.05" value={cal.threshold}
            onChange={(e)=>setCal({ ...cal, threshold: Number(e.target.value) })} className="mt-1" />
        </label>
        <label className="block text-sm">Min interval (ms)
          <Input type="number" step="10" value={cal.minIntervalMs}
            onChange={(e)=>setCal({ ...cal, minIntervalMs: Number(e.target.value) })} className="mt-1" />
        </label>
        <label className="block text-sm">Alpha
          <Input type="number" step="0.01" value={cal.alpha}
            onChange={(e)=>setCal({ ...cal, alpha: Number(e.target.value) })} className="mt-1" />
        </label>
        <Button onClick={() => setCal({ threshold: 1.2, minIntervalMs: 300, alpha: 0.92 })}>Reset defaults</Button>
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
