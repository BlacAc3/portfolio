/** A weight on a spring, for anything that should move like a real part. */
export class Spring {
  v = 0;
  /** `stiff` is how quickly it answers; `damp` 1 settles without bouncing, less than 1 rings a little. */
  constructor(
    public x: number,
    public stiff: number,
    public damp = 1,
  ) {}

  /** Moves towards `to`, and says whether it is still moving. */
  step(to: number, dt: number, rest = 0.0005) {
    const w = this.stiff;
    const n = Math.max(1, Math.ceil((dt * w) / 0.25));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (to - this.x) - 2 * this.damp * w * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(to - this.x) < rest && Math.abs(this.v) < rest * w) {
      this.x = to;
      this.v = 0;
      return false;
    }
    return true;
  }

  set(x: number) {
    this.x = x;
    this.v = 0;
  }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
