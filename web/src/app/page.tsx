// src/app/page.tsx - COMPLETE MOBILE TEST VERSION
"use client";

import { useStepDetector } from "@/hooks/useStepDetector";
import { useState, useEffect } from "react";

// Add this component to your existing page.tsx file
// Just paste this entire section at the bottom of your file, before the final export

function DebugOverlay({ debug, total }: { debug: any; total: number }) {
  if (!debug) {
    return (
      <div className="fixed top-4 left-4 right-4 bg-yellow-500 text-black p-4 rounded-lg z-[9999] font-bold text-center">
        ⚠️ WAITING FOR SENSOR DATA...
        <div className="text-sm font-normal mt-2">
          If this doesn't change, motion sensors aren't working
        </div>
      </div>
    );
  }

  const allGatesRed = !debug.gates.accelAbove && !debug.gates.gyroAbove && !debug.gates.angleAbove;

  return (
    <div className="fixed top-4 left-4 right-4 bg-black/95 text-white p-4 rounded-lg z-[9999] border-4 border-yellow-400 max-h-[80vh] overflow-y-auto">
      <div className="text-center font-bold text-xl mb-4 text-yellow-400">
        🐛 DEBUG PANEL
      </div>

      <div className="mb-4 text-center">
        <div className="text-4xl font-bold">{total} steps</div>
      </div>

      {/* GATE STATUS */}
      <div className="space-y-2 mb-4">
        <div className={`p-4 rounded-lg font-bold text-center text-lg ${
          debug.gates.accelAbove ? 'bg-green-600' : 'bg-red-900 border-2 border-red-500'
        }`}>
          {debug.gates.accelAbove ? '✅' : '❌'} ACCELERATION
          <div className="text-sm font-normal mt-1">
            {debug.rms.toFixed(2)} / {debug.motionRmsMin.toFixed(2)} m/s²
          </div>
          <div className="text-xs opacity-75">
            {debug.gates.accelAbove ? 'PASS - Above threshold' : 'FAIL - Below threshold'}
          </div>
        </div>

        <div className={`p-4 rounded-lg font-bold text-center text-lg ${
          debug.gates.gyroAbove ? 'bg-green-600' : 'bg-red-900 border-2 border-red-500'
        }`}>
          {debug.gates.gyroAbove ? '✅' : '❌'} GYROSCOPE
          <div className="text-sm font-normal mt-1">
            {debug.gyroRms.toFixed(2)} / {debug.gyroRmsMin.toFixed(2)} °/s
          </div>
          <div className="text-xs opacity-75">
            {debug.gates.gyroAbove ? 'PASS - Above threshold' : 'FAIL - Below threshold'}
          </div>
        </div>

        <div className={`p-4 rounded-lg font-bold text-center text-lg ${
          debug.gates.angleAbove ? 'bg-green-600' : 'bg-red-900 border-2 border-red-500'
        }`}>
          {debug.gates.angleAbove ? '✅' : '❌'} ORIENTATION
          <div className="text-sm font-normal mt-1">
            {debug.angleRmsDeg.toFixed(2)} / {debug.angleRmsMinDeg.toFixed(2)} °
          </div>
          <div className="text-xs opacity-75">
            {debug.gates.angleAbove ? 'PASS - Above threshold' : 'FAIL - Below threshold'}
          </div>
        </div>
      </div>

      {/* MOVING STATUS */}
      <div className={`p-4 rounded-lg font-bold text-center text-xl mb-4 ${
        debug.moving ? 'bg-green-700' : 'bg-gray-700'
      }`}>
        {debug.moving ? '🚶 MOVING - Steps will count' : '🛑 STATIONARY - Not counting'}
      </div>

      {/* PROBLEM DETECTION */}
      {debug.moving && (
        <div className="bg-red-900 border-4 border-red-500 p-4 rounded-lg mb-4">
          <div className="text-2xl text-center mb-2">🔴 PROBLEM DETECTED!</div>
          <div className="text-center font-bold mb-2">
            Phone thinks it's moving but you're sitting still!
          </div>
          <div className="text-sm text-center">
            All gates should be RED (❌) when phone is on desk.
            Thresholds are TOO LOW - need to increase them.
          </div>
        </div>
      )}

      {allGatesRed && (
        <div className="bg-green-900 border-4 border-green-500 p-4 rounded-lg mb-4">
          <div className="text-2xl text-center mb-2">✅ CORRECT!</div>
          <div className="text-center font-bold">
            All gates are RED - phone correctly detects it's stationary
          </div>
        </div>
      )}

      {/* INSTRUCTIONS */}
      <div className="bg-blue-900/50 border-2 border-blue-400 p-3 rounded-lg text-xs">
        <div className="font-bold mb-2">TEST STEPS:</div>
        <div>1. Place phone FLAT on table</div>
        <div>2. All 3 gates should show ❌ RED</div>
        <div>3. Put phone in pocket and walk</div>
        <div>4. After 3-5 steps, gates turn ✅ GREEN</div>
      </div>
    </div>
  );
}

// Then in your main page component, add this line where you render your content:
// <DebugOverlay debug={debug} total={total} />

export default function PedometerPage() {
  const { total, permission, requestPermission, debug } = useStepDetector();
  const [logs, setLogs] = useState<string[]>([]);
  const [showConsole, setShowConsole] = useState(true);
  

  // Mobile console - captures all console.log calls
  useEffect(() => {
    const originalLog = console.log;
    console.log = (...args: any[]) => {
      originalLog(...args);
      const message = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
      setLogs(prev => [...prev.slice(-20), `[${new Date().toLocaleTimeString()}] ${message}`]);
    };
  }, []);

  const handlePermission = async () => {
    console.log("🎬 Requesting permission...");
    const result = await requestPermission();
    console.log("📱 Permission result:", result);
  };

  // Log debug data continuously
  useEffect(() => {
    if (debug) {
      console.log("📊 Debug:", {
        accel: `${debug.rms.toFixed(2)}/${debug.motionRmsMin.toFixed(2)}`,
        gyro: `${debug.gyroRms.toFixed(2)}/${debug.gyroRmsMin.toFixed(2)}`,
        angle: `${debug.angleRmsDeg.toFixed(2)}/${debug.angleRmsMinDeg.toFixed(2)}`,
        moving: debug.moving,
        gates: debug.gates
      });
    }
  }, [debug?.rms, debug?.gyroRms, debug?.angleRmsDeg]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-blue-900 to-gray-900 text-white">
      <DebugOverlay debug={debug} total={total} />
      {/* Main Content */}
      <div className="px-4 pt-8 pb-32">
        <h1 className="text-3xl font-bold mb-6 text-center">📱 Pedometer Test</h1>
        
        {/* Step Counter */}
        <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-8 mb-4 text-center shadow-2xl">
          <div className="text-7xl font-bold mb-2">{total}</div>
          <div className="text-xl opacity-90">steps today</div>
        </div>

        {/* Permission Status */}
        {permission === "unknown" && (
          <button
            onClick={handlePermission}
            className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-bold py-4 px-6 rounded-xl mb-4 shadow-lg text-lg"
          >
            🚀 Enable Motion Sensors
          </button>
        )}

        {permission === "granted" && (
          <div className="bg-green-900/50 border-2 border-green-500 rounded-xl p-4 mb-4 text-center">
            <div className="text-2xl mb-2">✅</div>
            <div className="font-bold">Sensors Active!</div>
            <div className="text-sm opacity-75 mt-1">Place phone flat on table to test</div>
          </div>
        )}

        {permission === "denied" && (
          <div className="bg-red-900/50 border-2 border-red-500 rounded-xl p-4 mb-4 text-center">
            <div className="text-2xl mb-2">❌</div>
            <div className="font-bold">Permission Denied</div>
            <div className="text-sm opacity-75 mt-1">Enable in Settings → Safari → Motion</div>
          </div>
        )}

        {/* Debug Info (Always Visible) */}
        {debug && (
          <div className="bg-black/50 backdrop-blur-sm rounded-xl p-4 mb-4 border-2 border-yellow-500">
            <div className="font-bold text-yellow-400 mb-3 text-center text-lg">
              🚦 MOTION GATES
            </div>
            
            <div className="space-y-2 mb-4">
              <div className={`p-3 rounded-lg font-bold text-center ${debug.gates.accelAbove ? 'bg-green-600' : 'bg-red-900'}`}>
                {debug.gates.accelAbove ? '✅' : '❌'} Acceleration
                <div className="text-xs font-normal mt-1">
                  {debug.rms.toFixed(2)} / {debug.motionRmsMin.toFixed(2)} m/s²
                </div>
              </div>

              <div className={`p-3 rounded-lg font-bold text-center ${debug.gates.gyroAbove ? 'bg-green-600' : 'bg-red-900'}`}>
                {debug.gates.gyroAbove ? '✅' : '❌'} Gyroscope
                <div className="text-xs font-normal mt-1">
                  {debug.gyroRms.toFixed(2)} / {debug.gyroRmsMin.toFixed(2)} °/s
                </div>
              </div>

              <div className={`p-3 rounded-lg font-bold text-center ${debug.gates.angleAbove ? 'bg-green-600' : 'bg-red-900'}`}>
                {debug.gates.angleAbove ? '✅' : '❌'} Orientation
                <div className="text-xs font-normal mt-1">
                  {debug.angleRmsDeg.toFixed(2)} / {debug.angleRmsMinDeg.toFixed(2)} °
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-lg font-bold text-center text-lg ${debug.moving ? 'bg-green-700' : 'bg-gray-700'}`}>
              {debug.moving ? '🚶 MOVING' : '🛑 STATIONARY'}
            </div>

            {/* Problem Alert */}
            {debug.moving && (
              <div className="mt-4 bg-red-900/70 border-2 border-red-500 p-3 rounded-lg">
                <div className="font-bold text-center mb-2">⚠️ WARNING</div>
                <div className="text-sm text-center">
                  If phone is sitting still, thresholds are TOO LOW!
                  All gates should be RED (❌) when not moving.
                </div>
              </div>
            )}

            {!debug.confirmed && (
              <div className="mt-4 bg-blue-900/50 border border-blue-500 p-3 rounded-lg text-center text-sm">
                ℹ️ Warming up... {debug.confirmLeft} more peaks needed
              </div>
            )}
          </div>
        )}

        {/* Test Instructions */}
        <div className="bg-white/5 rounded-xl p-4 mb-4">
          <div className="font-bold mb-2">📋 Test Checklist:</div>
          <div className="space-y-2 text-sm">
            <div>1. ✅ Click "Enable Motion Sensors"</div>
            <div>2. 📱 Place phone FLAT on table</div>
            <div>3. 👀 All 3 gates should show ❌ RED</div>
            <div>4. 🚶 Put in pocket and walk</div>
            <div>5. ✅ After 3-5 steps, gates turn ✅ GREEN</div>
          </div>
        </div>

        {/* Console Toggle */}
        <button
          onClick={() => setShowConsole(!showConsole)}
          className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 px-4 rounded-lg mb-4"
        >
          {showConsole ? '📋 Hide Console' : '📋 Show Console'} ({logs.length} logs)
        </button>
      </div>

      {/* Mobile Console - Bottom Sheet */}
      {showConsole && (
        <div className="fixed bottom-0 left-0 right-0 bg-black border-t-4 border-blue-500 z-50 max-h-[40vh] flex flex-col">
          <div className="bg-blue-600 px-4 py-2 flex items-center justify-between">
            <div className="font-mono font-bold">🐛 Console ({logs.length})</div>
            <div className="flex gap-2">
              <button 
                onClick={() => setLogs([])}
                className="bg-blue-800 px-3 py-1 rounded text-sm"
              >
                Clear
              </button>
              <button 
                onClick={() => setShowConsole(false)}
                className="bg-red-600 px-3 py-1 rounded text-sm"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 font-mono text-xs">
            {logs.length === 0 ? (
              <div className="text-gray-500 text-center py-4">
                Console logs will appear here...
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className="py-1 border-b border-gray-800 text-green-400">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
  
}
