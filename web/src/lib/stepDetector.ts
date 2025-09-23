export type StepDetectorOptions = {
    threshold?: number;
    minIntervalMs?: number;
    alpha?: number;
  };
  
  export class StepDetector {
    private lastStepTs = 0;
    private hpX = 0; private hpY = 0; private hpZ = 0;
    private readonly threshold: number;
    private readonly minIntervalMs: number;
    private readonly alpha: number;
  
    constructor(opts: StepDetectorOptions = {}) {
      this.threshold = opts.threshold ?? 1.2;
      this.minIntervalMs = opts.minIntervalMs ?? 300;
      this.alpha = opts.alpha ?? 0.92;
    }
  
    // returns +1 if this sample is a step
    feed(ax: number, ay: number, az: number, ts: number): number {
      // simple high-pass-ish filter
      this.hpX = this.alpha * (this.hpX + ax - this.hpX);
      this.hpY = this.alpha * (this.hpY + ay - this.hpY);
      this.hpZ = this.alpha * (this.hpZ + az - this.hpZ);
  
      const mag = Math.hypot(this.hpX, this.hpY, this.hpZ);
      if (mag > this.threshold && ts - this.lastStepTs > this.minIntervalMs) {
        this.lastStepTs = ts;
        return 1;
      }
      return 0;
    }
  }