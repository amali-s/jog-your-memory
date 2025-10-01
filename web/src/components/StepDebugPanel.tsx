import React from 'react';

// Type matching your stepDetector.ts getDebug() return
type DebugData = {
  env: number;
  rms: number;
  gyroRms: number;
  angleRmsDeg: number;
  motionRmsMin: number;
  gyroRmsMin: number;
  angleRmsMinDeg: number;
  threshold: number;
  release: number;
  armed: boolean;
  gates: {
    accelAbove: boolean;
    gyroAbove: boolean;
    angleAbove: boolean;
  };
  moving: boolean;
  confirmed: boolean;
  confirmLeft: number;
} | null;

interface StepDebugPanelProps {
  debug: DebugData;
  total: number;
}

export default function StepDebugPanel({ debug, total }: StepDebugPanelProps) {
  if (!debug) {
    return (
      <div className="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg shadow-lg border border-gray-700 text-xs font-mono">
        <div className="text-yellow-400">Waiting for sensor data...</div>
      </div>
    );
  }

  const { env, rms, gyroRms, angleRmsDeg, motionRmsMin, gyroRmsMin, angleRmsMinDeg, threshold, release, armed, gates, moving, confirmed, confirmLeft } = debug;

  // Helper to create progress bars
  const ProgressBar = ({ value, max, threshold, label, unit }: { value: number; max: number; threshold: number; label: string; unit: string }) => {
    const percentage = Math.min((value / max) * 100, 100);
    const thresholdPercentage = (threshold / max) * 100;
    const isAbove = value >= threshold;

    return (
      <div className="mb-2">
        <div className="flex justify-between items-center mb-1">
          <span className={isAbove ? "text-green-400 font-bold" : "text-gray-400"}>{label}</span>
          <span className={isAbove ? "text-green-400 font-bold" : "text-gray-400"}>
            {value.toFixed(2)} {unit}
          </span>
        </div>
        <div className="w-full h-3 bg-gray-800 rounded-full relative overflow-hidden">
          {/* Threshold line */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-yellow-400 z-10"
            style={{ left: `${thresholdPercentage}%` }}
          />
          {/* Progress fill */}
          <div 
            className={`h-full rounded-full transition-all duration-200 ${isAbove ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  };

  const StatusBadge = ({ active, label }: { active: boolean; label: string }) => (
    <span className={`px-2 py-1 rounded text-xs font-semibold ${active ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
      {label}
    </span>
  );

  return (
    <div className="fixed bottom-4 right-4 bg-black/95 text-white p-4 rounded-lg shadow-2xl border border-gray-700 text-xs font-mono w-80 max-h-[80vh] overflow-y-auto">
      <div className="mb-4 pb-3 border-b border-gray-700">
        <h3 className="text-lg font-bold text-blue-400 mb-1">Step Debug Panel</h3>
        <div className="text-2xl font-bold text-white">Steps: {total}</div>
      </div>

      {/* Motion Gates */}
      <div className="mb-4">
        <h4 className="text-sm font-bold text-yellow-400 mb-2">🚦 Motion Gates (All must be GREEN)</h4>
        <div className="space-y-1 mb-2">
          <div className="flex items-center justify-between">
            <span>Acceleration:</span>
            <StatusBadge active={gates.accelAbove} label={gates.accelAbove ? "PASS" : "FAIL"} />
          </div>
          <div className="flex items-center justify-between">
            <span>Gyroscope:</span>
            <StatusBadge active={gates.gyroAbove} label={gates.gyroAbove ? "PASS" : "FAIL"} />
          </div>
          <div className="flex items-center justify-between">
            <span>Orientation:</span>
            <StatusBadge active={gates.angleAbove} label={gates.angleAbove ? "PASS" : "FAIL"} />
          </div>
        </div>
      </div>

      {/* Live Measurements */}
      <div className="mb-4">
        <h4 className="text-sm font-bold text-purple-400 mb-2">📊 Live Measurements</h4>
        <ProgressBar 
          value={rms} 
          max={motionRmsMin * 3} 
          threshold={motionRmsMin} 
          label="Accel RMS" 
          unit="m/s²" 
        />
        <ProgressBar 
          value={gyroRms} 
          max={gyroRmsMin * 3} 
          threshold={gyroRmsMin} 
          label="Gyro RMS" 
          unit="°/s" 
        />
        <ProgressBar 
          value={angleRmsDeg} 
          max={angleRmsMinDeg * 3} 
          threshold={angleRmsMinDeg} 
          label="Angle RMS" 
          unit="°" 
        />
      </div>

      {/* Step Detection */}
      <div className="mb-4">
        <h4 className="text-sm font-bold text-cyan-400 mb-2">👣 Step Detection</h4>
        <ProgressBar 
          value={env} 
          max={threshold * 2} 
          threshold={threshold} 
          label="Vertical Envelope" 
          unit="m/s²" 
        />
        <div className="text-[10px] text-gray-400 mt-1">
          Release at: {release.toFixed(2)} m/s²
        </div>
      </div>

      {/* Status Indicators */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-orange-400 mb-2">⚙️ Status</h4>
        <div className="flex items-center justify-between">
          <span>Armed:</span>
          <StatusBadge active={armed} label={armed ? "YES" : "NO"} />
        </div>
        <div className="flex items-center justify-between">
          <span>Moving:</span>
          <StatusBadge active={moving} label={moving ? "YES" : "NO"} />
        </div>
        <div className="flex items-center justify-between">
          <span>Confirmed:</span>
          <StatusBadge active={confirmed} label={confirmed ? "YES" : "NO"} />
        </div>
        {!confirmed && (
          <div className="text-yellow-400 text-[10px]">
            Need {confirmLeft} more peak(s) to start counting
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-gray-700 text-[10px] text-gray-500">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-3 h-3 bg-green-500 rounded"></div>
          <span>Above threshold</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-3 h-3 bg-red-500 rounded"></div>
          <span>Below threshold</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-0.5 h-3 bg-yellow-400"></div>
          <span>Threshold line</span>
        </div>
      </div>
    </div>
  );
}