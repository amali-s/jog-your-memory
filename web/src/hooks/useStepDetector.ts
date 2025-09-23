"use client";

import { useEffect, useRef, useState } from "react";
import { storage, storageJSON } from "@/lib/storage";
import { StepDetector } from "@/lib/stepDetector";

// Calibration keys + defaults (USED below)
type Calibration = { threshold: number; minIntervalMs: number; alpha: number };
const KEY_CAL = "steps:calibration";
const DEFAULT_CAL: Calibration = { threshold: 1.2, minIntervalMs: 300, alpha: 0.92 };

const KEY_TOTAL = "steps:total";
const KEY_LOG = "steps:log";

type ChangeLogItem = { ts: number; prev: number; next: number; reason?: string };

// Helper: narrow the Safari-only static API without using `any`
type DeviceMotionPermissionStatic = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

export function useStepDetector() {
  const [total, setTotal] = useState<number>(() => storage.getNumber(KEY_TOTAL, 0));
  const [isActive, setIsActive] = useState(false);
  const [permission, setPermission] = useState<"unknown" | "granted" | "denied">("unknown");

  // Read calibration on startup and build detector with it
  const initialCal = storageJSON.get<Calibration>(KEY_CAL, DEFAULT_CAL);
  const detectorRef = useRef(new StepDetector(initialCal));

  // Persist total
  useEffect(() => {
    storage.setNumber(KEY_TOTAL, total);
  }, [total]);

  const logChange = (prev: number, next: number, reason?: string) => {
    const log = storageJSON.get<ChangeLogItem[]>(KEY_LOG, []);
    log.unshift({ ts: Date.now(), prev, next, reason });
    storageJSON.set(KEY_LOG, log.slice(0, 50));
  };

  const setExact = (next: number, reason?: string) => {
    next = Math.max(0, Math.floor(next));
    setTotal((prev) => {
      if (prev !== next) logChange(prev, next, reason);
      return next;
    });
  };

  const addManual = (n: number) => setTotal((t) => Math.max(0, t + Math.floor(n)));
  const reset = () => setExact(0, "Reset");

  // Re-read calibration and rebuild detector (called on visibility/storage changes)
  const reloadCalibration = () => {
    const cal = storageJSON.get<Calibration>(KEY_CAL, DEFAULT_CAL);
    detectorRef.current = new StepDetector(cal);
  };

  useEffect(() => {
    let handle: (e: DeviceMotionEvent) => void;

    const start = () => {
      setIsActive(true);
      handle = (e: DeviceMotionEvent) => {
        const ax = e.accelerationIncludingGravity?.x ?? 0;
        const ay = e.accelerationIncludingGravity?.y ?? 0;
        const az = e.accelerationIncludingGravity?.z ?? 0;
        const ts = performance.now();
        const delta = detectorRef.current.feed(ax, ay, az, ts);
        if (delta) setTotal((t) => t + delta);
      };
      window.addEventListener("devicemotion", handle, { passive: true });
    };

    if (permission === "granted") start();

    return () => {
      if (handle) window.removeEventListener("devicemotion", handle as unknown as EventListener);
      setIsActive(false);
    };
  }, [permission]);

  // When returning to the tab, re-apply calibration
  useEffect(() => {
    const vis = () => {
      if (document.hidden) {
        setIsActive(false);
      } else {
        reloadCalibration();
        if (permission === "granted") setIsActive(true);
      }
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [permission]);

  // If calibration changes in another tab, update this tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY_CAL) reloadCalibration();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const requestPermission = async (): Promise<"granted" | "denied"> => {
    const DM = (typeof DeviceMotionEvent !== "undefined"
      ? (DeviceMotionEvent as unknown as DeviceMotionPermissionStatic)
      : undefined);

    if (DM?.requestPermission) {
      try {
        const status = await DM.requestPermission(); // "granted" | "denied"
        setPermission(status === "granted" ? "granted" : "denied");
        return status === "granted" ? "granted" : "denied";
      } catch {
        setPermission("denied");
        return "denied";
      }
    } else {
      // Non-iOS or browsers that don't require permission
      setPermission("granted");
      return "granted";
    }
  };

  return { total, isActive, permission, setPermission, requestPermission, addManual, reset, setExact };
}
