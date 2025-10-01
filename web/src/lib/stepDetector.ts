// src/lib/stepDetector.ts

// Keep DOM typings out of this file so it compiles everywhere.
export type RotationRateLike = {
  alpha?: number | null; // deg/s around z
  beta?: number | null;  // deg/s around x
  gamma?: number | null; // deg/s around y
};

export type IncAccelLike = {
  x?: number | null;
  y?: number | null;
  z?: number | null;
};

export type StepDetectorOptions = {
  // Peak detection / hysteresis
  threshold?: number;          // m/s^2 for the vertical envelope to fire
  minIntervalMs?: number;      // refractory period between steps
  releaseFactor?: number;      // hysteresis release multiplier (0.55–0.70)

  // Filtering
  gravityAlpha?: number;       // low-pass for gravity (0.92–0.97 typical)
  smoothAlpha?: number;        // EMA for vertical envelope (0.80–0.90)

  // Accel motion gate (m/s^2)
  motionRmsWindowMs?: number;  // window length for RMS
  motionRmsMin?: number;       // must exceed to consider "moving"

  // Gyro motion gate (deg/s)
  gyroRmsWindowMs?: number;
  gyroRmsMin?: number;

  // Gravity-angle motion gate (degrees of gravity direction change)
  angleRmsWindowMs?: number;
  angleRmsMinDeg?: number;

  // Motion shaping
  motionConfirmMs?: number;    // must stay above all gates for this long
  stationaryHoldMs?: number;   // linger block after dropping below gates

  // Startup
  warmupMs?: number;           // ignore counts while filters settle

  // Cadence/confirmation
  maxIntervalMs?: number;      // max gap between steps to keep cadence
  confirmStepsCount?: number;  // require N peaks before counting begins
};

type RmsSample = { ts: number; v2: number };

export class StepDetector {
  // ----- Config
  private threshold: number;
  private minIntervalMs: number;
  private releaseFactor: number;

  private gravityAlpha: number;
  private smoothAlpha: number;

  private motionRmsWindowMs: number;
  private motionRmsMin: number;

  private gyroRmsWindowMs: number;
  private gyroRmsMin: number;

  private angleRmsWindowMs: number;
  private angleRmsMinDeg: number;

  private motionConfirmMs: number;
  private stationaryHoldMs: number;
  private warmupMs: number;

  private maxIntervalMs: number;
  private confirmStepsCount: number;

  // ----- State
  private lastStepTs = 0;
  private startedAt: number | null = null;

  // Gravity filter & vertical envelope
  private gX = 0; private gY = 0; private gZ = 0;
  private env = 0; // EMA of |vertical|

  private armed = true;

  // RMS windows/state
  private aSamples: RmsSample[] = []; private aRms = 0;          // accel
  private gSamples: RmsSample[] = []; private gRms = 0;          // gyro
  private angSamples: RmsSample[] = []; private angRmsDeg = 0;   // gravity angle

  // gravity unit vector continuity
  private prevUx: number | null = null;
  private prevUy: number | null = null;
  private prevUz: number | null = null;

  // motion shaping
  private movingSince = 0;
  private stationaryUntil = 0;

  // two-peak confirmation
  private confirmed = false;
  private confirmLeft = 0;

  constructor(opts: StepDetectorOptions = {}) {
    // Defaults are conservative but not “desk-locked”.
    this.threshold         = opts.threshold         ?? 1.6;
    this.minIntervalMs     = opts.minIntervalMs     ?? 320;
    this.releaseFactor     = opts.releaseFactor     ?? 0.60;

    this.gravityAlpha      = opts.gravityAlpha      ?? 0.95;
    this.smoothAlpha       = opts.smoothAlpha       ?? 0.85;

    this.motionRmsWindowMs = opts.motionRmsWindowMs ?? 1500;
    this.motionRmsMin      = opts.motionRmsMin      ?? 2.8;   // accel RMS

    this.gyroRmsWindowMs   = opts.gyroRmsWindowMs   ?? 1500;
    this.gyroRmsMin        = opts.gyroRmsMin        ?? 10.0;  // deg/s

    this.angleRmsWindowMs  = opts.angleRmsWindowMs  ?? 1500;
    this.angleRmsMinDeg    = opts.angleRmsMinDeg    ?? 6.0;   // deg

    this.motionConfirmMs   = opts.motionConfirmMs   ?? 600;
    this.stationaryHoldMs  = opts.stationaryHoldMs  ?? 800;
    this.warmupMs          = opts.warmupMs          ?? 1200;

    this.maxIntervalMs     = opts.maxIntervalMs     ?? 1200;  // cadence floor
    this.confirmStepsCount = opts.confirmStepsCount ?? 2;     // ignore first peak

    this.confirmed = false;
    this.confirmLeft = this.confirmStepsCount;
  }

  /**
   * Feed one sample.
   * @param ax,ay,az Acceleration (m/s^2). If `linear=true`, these are gravity-free.
   * @param ts       Monotonic timestamp (performance.now())
   * @param linear   Whether ax/ay/az are gravity-free
   * @param rotation Optional rotation rate (deg/s)
   * @param inc      accelerationIncludingGravity (ONLY used to update gravity when linear=true)
   * @returns 1 if a step was detected, otherwise 0
   */
  feed(
    ax: number, ay: number, az: number,
    ts: number,
    linear: boolean = false,
    rotation?: RotationRateLike,
    inc?: IncAccelLike
  ): number {
    if (this.startedAt == null) this.startedAt = ts;

    // --- A) Gravity update: always from includingGravity if available
    let lx = ax, ly = ay, lz = az; // linear accel used for detection

    if (linear) {
      // Update gravity ONLY from includingGravity to avoid corrupting g with linear noise
      if (inc && inc.x != null && inc.y != null && inc.z != null) {
        this.gX = this.gravityAlpha * this.gX + (1 - this.gravityAlpha) * (inc.x as number);
        this.gY = this.gravityAlpha * this.gY + (1 - this.gravityAlpha) * (inc.y as number);
        this.gZ = this.gravityAlpha * this.gZ + (1 - this.gravityAlpha) * (inc.z as number);
      }
      // lx,ly,lz are already linear
    } else {
      // Incoming accel includes gravity → update g, then subtract to get linear
      this.gX = this.gravityAlpha * this.gX + (1 - this.gravityAlpha) * ax;
      this.gY = this.gravityAlpha * this.gY + (1 - this.gravityAlpha) * ay;
      this.gZ = this.gravityAlpha * this.gZ + (1 - this.gravityAlpha) * az;
      lx = ax - this.gX; ly = ay - this.gY; lz = az - this.gZ;
    }

    // --- B) Accel RMS (m/s^2)
    this.aRms = this.pushAndCalcRms(this.aSamples, this.motionRmsWindowMs, ts, lx*lx + ly*ly + lz*lz);

    // --- C) Gyro RMS (deg/s)
    const ga = rotation?.alpha ?? 0;
    const gb = rotation?.beta  ?? 0;
    const gg = rotation?.gamma ?? 0;
    this.gRms = this.pushAndCalcRms(this.gSamples, this.gyroRmsWindowMs, ts, ga*ga + gb*gb + gg*gg);

    // --- D) Gravity-angle RMS (deg)
    const gNorm = Math.hypot(this.gX, this.gY, this.gZ) || 1e-6;
    const ux = this.gX / gNorm, uy = this.gY / gNorm, uz = this.gZ / gNorm;
    if (this.prevUx == null) { this.prevUx = ux; this.prevUy = uy; this.prevUz = uz; }
    const dot = this.clamp(ux*(this.prevUx as number) + uy*(this.prevUy as number) + uz*(this.prevUz as number), -1, 1);
    const angleDeg = Math.acos(dot) * (180 / Math.PI);
    this.prevUx = ux; this.prevUy = uy; this.prevUz = uz;
    this.angRmsDeg = this.pushAndCalcRms(this.angSamples, this.angleRmsWindowMs, ts, angleDeg*angleDeg);

    // --- E) Motion state (triple gate)
    const accelAbove = this.aRms >= this.motionRmsMin;
    const gyroAbove  = this.gRms >= this.gyroRmsMin;
    const angleAbove = this.angRmsDeg >= this.angleRmsMinDeg;

    if (accelAbove && gyroAbove && angleAbove) {
      if (this.movingSince === 0) this.movingSince = ts;
    } else {
      this.movingSince = 0;
      this.stationaryUntil = Math.max(this.stationaryUntil, ts + this.stationaryHoldMs);
      this.armed = true;
      this.confirmed = false;
      this.confirmLeft = this.confirmStepsCount;
    }

    const moving = (accelAbove && gyroAbove && angleAbove)
      && (ts - this.movingSince >= this.motionConfirmMs)
      && (ts >= this.stationaryUntil);

    // --- F) Warmup: ignore while filters settle
    if (ts - (this.startedAt as number) < this.warmupMs) return 0;

    // --- G) Vertical-only envelope (EMA of |projection onto gravity axis|)
    const v = Math.abs(lx*ux + ly*uy + lz*uz);
    this.env = this.smoothAlpha * this.env + (1 - this.smoothAlpha) * v;

    if (!moving) return 0;

    // --- H) Hysteresis + refractory + cadence + two-peak confirmation
    let fire = 0;
    const dtSinceLast = ts - this.lastStepTs;
    const cadenceOk = this.lastStepTs === 0 || dtSinceLast <= this.maxIntervalMs;

    if (this.armed && this.env >= this.threshold) {
      if (ts - this.lastStepTs >= this.minIntervalMs) {
        if (!cadenceOk) {
          this.confirmed = false;
          this.confirmLeft = this.confirmStepsCount;
        }
        if (!this.confirmed) {
          // eat this peak as confirmation
          this.confirmLeft -= 1;
          if (this.confirmLeft <= 0) this.confirmed = true;
          this.lastStepTs = ts;
          this.armed = false;
        } else {
          // count
          fire = 1;
          this.lastStepTs = ts;
          this.armed = false;
        }
      }
    } else if (!this.armed && this.env <= this.threshold * this.releaseFactor) {
      this.armed = true;
    }

    return fire;
  }

  reset(): void {
    this.lastStepTs = 0;
    this.startedAt = null;

    this.gX = this.gY = this.gZ = 0;
    this.env = 0;
    this.armed = true;

    this.aSamples = []; this.gSamples = []; this.angSamples = [];
    this.aRms = 0; this.gRms = 0; this.angRmsDeg = 0;

    this.prevUx = this.prevUy = this.prevUz = null;

    this.movingSince = 0;
    this.stationaryUntil = 0;

    this.confirmed = false;
    this.confirmLeft = this.confirmStepsCount;
  }

  getDebug() {
    const accelAbove = this.aRms >= this.motionRmsMin;
    const gyroAbove  = this.gRms >= this.gyroRmsMin;
    const angleAbove = this.angRmsDeg >= this.angleRmsMinDeg;

    return {
      // live envelopes
      env: this.env,             // vertical envelope (m/s^2)
      rms: this.aRms,            // accel RMS (m/s^2)
      gyroRms: this.gRms,        // gyro RMS (deg/s)
      angleRmsDeg: this.angRmsDeg,

      // effective gates
      motionRmsMin: this.motionRmsMin,
      gyroRmsMin: this.gyroRmsMin,
      angleRmsMinDeg: this.angleRmsMinDeg,

      threshold: this.threshold,
      release: this.threshold * this.releaseFactor,

      // booleans to visualize gating
      armed: this.armed,
      gates: { accelAbove, gyroAbove, angleAbove },
      moving: accelAbove && gyroAbove && angleAbove,
      confirmed: this.confirmed,
      confirmLeft: this.confirmLeft,
    };
  }

  // ---- helpers
  private pushAndCalcRms(arr: RmsSample[], windowMs: number, ts: number, v2: number): number {
    arr.push({ ts, v2 });
    const cutoff = ts - windowMs;
    while (arr.length && arr[0].ts < cutoff) arr.shift();
    let sum = 0;
    for (let i = 0; i < arr.length; i++) sum += arr[i].v2;
    const meanV2 = sum / (arr.length || 1);
    return Math.sqrt(meanV2);
  }

  private clamp(x: number, lo: number, hi: number) { return x < lo ? lo : x > hi ? hi : x; }
}
