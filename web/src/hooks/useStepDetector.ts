"use client";

import { useEffect, useRef, useState } from "react";
import { storage, storageJSON } from "@/lib/storage";
import { StepDetector } from "@/lib/stepDetector";


const KEY_TOTAL = "steps:total";
const KEY_LOG = "steps:log";

type ChangeLogItem = { ts: number; prev: number; next: number; reason?: string };

export function useStepDetector() {
  const [total, setTotal] = useState<number>(() => storage.getNumber(KEY_TOTAL, 0));
  const [isActive, setIsActive] = useState(false);
  const [permission, setPermission] = useState<"unknown" | "granted" | "denied">("unknown");
  const detectorRef = useRef(new StepDetector({ threshold: 1.2, minIntervalMs: 300, alpha: 0.92 }));

  useEffect(() => { storage.setNumber(KEY_TOTAL, total); }, [total]);

  const logChange = (prev: number, next: number, reason?: string) => {
    const log = storageJSON.get<ChangeLogItem[]>(KEY_LOG, []);
    log.unshift({ ts: Date.now(), prev, next, reason });
    storageJSON.set(KEY_LOG, log.slice(0, 50));
  };

  const setExact = (next: number, reason?: string) => {
    next = Math.max(0, Math.floor(next));
    setTotal(prev => { if (prev !== next) logChange(prev, next, reason); return next; });
  };

  const addManual = (n: number) => setTotal(t => Math.max(0, t + Math.floor(n)));
  const reset = () => setExact(0, "Reset");

  useEffect(() => {
    let handle: (e: DeviceMotionEvent) => void;
    async function start() {
      setIsActive(true);
      handle = (e: DeviceMotionEvent) => {
        const ax = e.accelerationIncludingGravity?.x ?? 0;
        const ay = e.accelerationIncludingGravity?.y ?? 0;
        const az = e.accelerationIncludingGravity?.z ?? 0;
        const ts = performance.now();
        const delta = detectorRef.current.feed(ax, ay, az, ts);
        if (delta) setTotal(t => t + delta);
      };
      window.addEventListener("devicemotion", handle, { passive: true });
    }
    if (permission === "granted") start();
    return () => {
      if (handle) window.removeEventListener("devicemotion", handle as EventListener);
      setIsActive(false);
    };
  }, [permission]);

  useEffect(() => {
    const vis = () => {
      if (document.hidden) setIsActive(false);
      else if (permission === "granted") setIsActive(true);
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [permission]);

  const requestPermission = async (): Promise<"granted" | "denied"> => {
    // iOS Safari (13+) exposes DeviceMotionEvent.requestPermission; others don't
    if (
      typeof DeviceMotionEvent !== "undefined" &&
      "requestPermission" in DeviceMotionEvent
    ) {
      try {
        const status = await (DeviceMotionEvent as any).requestPermission(); // "granted" | "denied"
        setPermission(status === "granted" ? "granted" : "denied");
        return status === "granted" ? "granted" : "denied";
      } catch {
        setPermission("denied");
        return "denied";
      }
    } else {
      // Non-iOS (or browsers that don't require permission)
      setPermission("granted");
      return "granted";
    }
  };  

  return { total, isActive, permission, setPermission, requestPermission, addManual, reset, setExact };
}
