/**
 * The driving, without the drawing. The car is held to the racing line and has
 * one pedal: down speeds up, up brakes. Each corner has a real limit, the speed
 * where the tyres run out of grip: v = sqrt(grip * radius). Go over it and the
 * car slides wide and scrubs off speed; stay over it and it spins off.
 * Distances are the drawing's own units; times are seconds.
 */
export interface Point {
  x: number;
  y: number;
}

export const GRIP = 125;
export const TOP = 235;
export const PULL = 88;
export const BRAKES = 200;
/** Seconds lost to a spin. */
export const SPIN = 2.4;

export interface Track {
  points: Point[];
  gap: number;
  length: number;
  /** Which way the line bends, and how hard: 1 / radius, signed. */
  bend: number[];
  /** Fastest speed the tyres will hold at each point. */
  limit: number[];
  /** What the car does on its own: near the limit, braking in time for it. */
  plan: number[];
}

export const survey = (points: Point[], length: number): Track => {
  const n = points.length;
  const gap = length / n;
  const at = (i: number) => points[((i % n) + n) % n];
  const raw = points.map((_, i) => {
    const a = Math.atan2(at(i).y - at(i - 4).y, at(i).x - at(i - 4).x);
    const b = Math.atan2(at(i + 4).y - at(i).y, at(i + 4).x - at(i).x);
    return Math.atan2(Math.sin(b - a), Math.cos(b - a)) / (4 * gap);
  });
  const bend = raw.map((_, i) => {
    let sum = 0;
    for (let k = -4; k <= 4; k++) sum += raw[(i + k + n) % n];
    return sum / 9;
  });
  const limit = bend.map((k) => Math.min(TOP, Math.sqrt(GRIP / Math.max(Math.abs(k), 1e-5))));
  const plan = limit.map((v) => v * 0.93);
  for (let i = 2 * n; i >= 0; i--) {
    const here = i % n;
    plan[here] = Math.min(plan[here], Math.sqrt(plan[(here + 1) % n] ** 2 + 2 * BRAKES * 0.8 * gap));
  }
  return { points, gap, length, bend, limit, plan };
};

export interface Car {
  /** Distance round the lap from the start line, and speed. */
  at: number;
  speed: number;
  /** 0 is full grip, 1 is off. */
  loss: number;
  /** Seconds left in a spin. */
  spin: number;
  /** Which side it slid to. */
  side: number;
  /** Seconds since the lap began. */
  clock: number;
  braking: boolean;
  pace: number;
}

export const onGrid = (): Car => ({ at: 0, speed: 0, loss: 0, spin: 0, side: 1, clock: 0, braking: false, pace: 1 });

export interface Moment {
  /** A lap just finished, in seconds. */
  lap?: number;
  off?: boolean;
}

const SLICE = 1 / 240;

/** Moves the car on. `pedal` is the driver's foot, or null when it drives itself. */
export const drive = (car: Car, track: Track, pedal: boolean | null, dt: number): Moment => {
  const happened: Moment = {};
  const n = track.points.length;
  for (let left = dt; left > 1e-6; left -= SLICE) {
    const h = Math.min(SLICE, left);
    const i = Math.floor(car.at / track.gap) % n;
    const limit = track.limit[i];
    const target = track.plan[(i + 1) % n] * car.pace;
    const power = car.spin > 0 ? false : (pedal ?? car.speed < target);
    const before = car.speed;

    if (car.spin > 0) {
      car.spin = Math.max(0, car.spin - h);
      car.speed += (14 - car.speed) * (1 - Math.exp(-h * 5));
      if (car.spin === 0) car.loss = 0;
    } else {
      // Tyres busy turning have less left for pulling away.
      const used = Math.min(1, car.speed / limit);
      if (power) car.speed += PULL * (1 - car.speed / (TOP * 1.12)) * (1 - 0.45 * used ** 4) * h;
      else car.speed = Math.max(pedal === null ? target : 0, car.speed - BRAKES * h);

      const over = car.speed / limit - 1;
      if (over > 0) {
        car.side = -Math.sign(track.bend[i]) || 1;
        car.speed -= over * 150 * h;
        car.loss += Math.min(over, 0.6) * 7 * h;
        if (car.loss >= 1) {
          car.loss = 1;
          car.spin = SPIN;
          happened.off = true;
        }
      } else car.loss = Math.max(0, car.loss - 2.2 * h);
    }
    car.braking = !power && car.speed < before - 1e-3;
    car.at += car.speed * h;
    car.clock += h;
    if (car.at >= track.length) {
      car.at -= track.length;
      // The part of this slice that belongs to the next lap.
      const spare = car.at / Math.max(car.speed, 1);
      happened.lap = car.clock - spare;
      car.clock = spare;
      car.pace = 0.95 + Math.random() * 0.05;
    }
  }
  return happened;
};
