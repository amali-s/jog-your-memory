"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { kFormat } from "@/lib/format";

type Memory = { id: string; title: string; requiredSteps: number; coverUrl?: string };

export default function MemoryTile({ memory, totalSteps }: { memory: Memory; totalSteps: number }) {
  const isUnlocked = totalSteps >= memory.requiredSteps;
  return (
    <Card className="relative overflow-hidden rounded-2xl p-4">
      <div className="absolute right-3 top-3">
        <Badge variant="secondary">{kFormat(memory.requiredSteps)}</Badge>
      </div>
      {memory.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={memory.coverUrl} alt="" className="mb-3 h-28 w-full rounded-xl object-cover" />
      ) : (
        <div className="mb-3 h-28 w-full rounded-xl bg-muted" />
      )}
      <div className="flex items-center justify-between">
        <div className="font-medium">{memory.title}</div>
        <div className={`text-sm ${isUnlocked ? "text-green-600" : "text-muted-foreground"}`}>
          {isUnlocked ? "Unlocked" : "Locked"}
        </div>
      </div>
    </Card>
  );
}
