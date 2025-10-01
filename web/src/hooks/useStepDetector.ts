// src/hooks/useStepDetector.ts
"use client";

import { useEffect, useRef, useState } from "react";
import { StepDetector, StepDetectorOptions } from "@/lib/stepDetector";
import { storageJSON } from "@/lib/storage";

type Permission = "unknown" | "granted" | "denied";
type Calibration = { threshold: number; minIntervalMs: number; alpha: number; motionRmsMin: number };

const CAL_KEY = "steps:calibration";
const DEFAULT_CAL: Calibration = { threshold: 1.6, minIntervalMs: 320, alpha: 0.95, motionRmsMin: 2.8 };

// per-day total key
const todayKey = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `steps:total:${y}-${m}-${day}`;
};

export function useStepDetector() {
  const [permission, setPermission] = useState<Permission>("unknown");
  const [total, setTotal] = useState<number>(() => storageJSON.get<number>(todayKey(), 0));
  const [debug, setDebug] = useState<ReturnType<StepDetector["getDebug"]> | null>(null);

  const calRef = useRef<Calibration>({ ...DEFAULT_CAL, ...(storageJSON.get<Partial<Calibration>>(CAL_KEY, {}) as any) });
  const detectorRef = useRef<StepDetector | null>(null);
  const rafRef = useRef<number | null>(null);

  // persist total per day
  useEffect(() => { storageJSON.set(todayKey(), total); }, [total]);

  // build detector & subscribe to DeviceMotion
  useEffect(() => {
    // 1) Read latest calibration and enforce "desk-lock" floors so old values can't undercut us
    const saved = storageJSON.get<Partial<Calibration>>(CAL_KEY, {});
    const floors = { threshold: 2.0, motionRmsMin: 4.0 }; // very conservative "desk-lock"
    const cal: Calibration = {
      threshold: Math.max(floors.threshold, saved.threshold ?? DEFAULT_CAL.threshold),
      minIntervalMs: saved.minIntervalMs ?? DEFAULT_CAL.minIntervalMs,
      alpha: Math.min(0.99, Math.max(0.8, saved.alpha ?? DEFAULT_CAL.alpha)),
      motionRmsMin: Math.max(floors.motionRmsMin, saved.motionRmsMin ?? DEFAULT_CAL.motionRmsMin),
    };
    calRef.current = cal;

    // 2) Build detector with triple-gates + cadence/confirmation
    const opts: StepDetectorOptions = {
      threshold: cal.threshold,
      minIntervalMs: cal.minIntervalMs,
      maxIntervalMs: 1200,          // cadence floor (~50 spm)
      confirmStepsCount: 2,         // ignore first peak
      gravityAlpha: cal.alpha,
      smoothAlpha: 0.85,
      releaseFactor: 0.6,
      warmupMs: 1200,

      // motion gates (conservative) - FIX: Use cal.motionRmsMin instead of hardcoded value
      motionRmsWindowMs: 1500,
      motionRmsMin: cal.motionRmsMin, // Use calibrated value (min 3.5)

      gyroRmsWindowMs: 1500,
      gyroRmsMin: 25,                 // deg/s - increased from 10 for better gate

      angleRmsWindowMs: 1800,
      angleRmsMinDeg: 15,              // degrees - increased from 6

      motionConfirmMs: 600,
      stationaryHoldMs: 800,
    };
    detectorRef.current = new StepDetector(opts);

    // 3) DeviceMotion handler – pass linear accel, rotation, and includingGravity for gravity update
    const handleMotion = (ev: DeviceMotionEvent) => {
      const det = detectorRef.current;
      if (!det) return;

      const aLin = ev.acceleration;                     // may be null
      const aInc = ev.accelerationIncludingGravity;     // used to update gravity!
      if (!aLin && !aInc) return;

      const useLinear = !!(aLin && aLin.x != null && aLin.y != null && aLin.z != null);
      const ax = (useLinear ? aLin!.x : aInc!.x) ?? 0;
      const ay = (useLinear ? aLin!.y : aInc!.y) ?? 0;
      const az = (useLinear ? aLin!.z : aInc!.z) ?? 0;

      const rot = ev.rotationRate || undefined;
      const ts = performance.now();

      // pass includingGravity so gravity LPF stays correct even when using linear accel
      const delta = det.feed(ax, ay, az, ts, useLinear, rot as any, aInc as any);
      if (delta) setTotal((t) => Math.max(0, t + delta));

      // throttle debug updates to animation frames
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          setDebug(det.getDebug());
        });
      }
    };

    const start = () => window.addEventListener("devicemotion", handleMotion, { passive: true });
    const stop  = () => window.removeEventListener("devicemotion", handleMotion as any);

    if (permission !== "denied") start();
    return () => { stop(); if (rafRef.current) cancelAnimationFrame(rafRef.current); rafRef.current = null; };
  }, [permission]);

  // iOS permission (returns status for toast/UI)
  const requestPermission = async (): Promise<Permission> => {
    try {
      const DM: any = (window as any).DeviceMotionEvent;
      if (DM && typeof DM.requestPermission === "function") {
        const res = await DM.requestPermission();
        const p: Permission = res === "granted" ? "granted" : "denied";
        setPermission(p);
        return p;
      } else {
        setPermission("granted");
        return "granted";
      }
    } catch {
      setPermission("denied");
      return "denied";
    }
  };

  const addManual = (n: number) => setTotal((t) => Math.max(0, t + n));
  const reset     = () => setTotal(0);
  const setExact  = (n: number, _reason?: string) => setTotal(Math.max(0, n));

  return { total, permission, requestPermission, addManual, reset, setExact, debug };
}