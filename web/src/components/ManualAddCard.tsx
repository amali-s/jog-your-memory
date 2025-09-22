"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function ManualAddCard({ onAdd }: { onAdd: (n: number) => void }) {
  const [val, setVal] = useState("");
  return (
    <Card className="p-4">
      <div className="mb-2 font-medium">Add steps manually</div>
      <div className="flex gap-2">
        <Input
          inputMode="numeric"
          placeholder="e.g. 200"
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/[^\d]/g, ""))}
          className="flex-1"
        />
        <Button
          onClick={() => {
            const n = Number(val);
            if (Number.isFinite(n) && n > 0) onAdd(n);
            setVal("");
          }}
        >
          Add
        </Button>
      </div>
    </Card>
  );
}
