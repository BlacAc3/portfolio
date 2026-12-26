/**
 * One car leaving a slow left-hander: the rear steps out under power, the
 * outside rear tyre runs onto the kerb, then the driver gathers it up.
 * We move the car along that path, find where each wheel goes, how hard it is
 * pressed down and how far it slides, and turn that into rubber on the road.
 * Metres and radians; x along the kerb, y away from it, both zero at the kiss.
 */
export const KERB = 1.5;

const WHEELBASE = 3.4;
const TO_FRONT = 1.84;
const TO_REAR = WHEELBASE - TO_FRONT;
const MASS = 840;
const CG_HEIGHT = 0.28;
const SPEED = 16.5;
const G = 9.81;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Tight before the kerb, opening out after it. */
const curvature = (s: number) => 1 / 13 + (1 / 24 - 1 / 13) * smooth(-1, 5, s);
/** How far the nose points into the corner: the tail is out by this much. */
const tailOut = (s: number) => 0.15 * smooth(-6.5, -1, s) * (1 - smooth(1, 9.5, s));

/** Outside rear, inside rear, outside front: the inside front is barely touching. */
const WHEELS = [
  { along: -TO_REAR, across: -0.7625, half: 0.1875, rear: true },
  { along: -TO_REAR, across: 0.7625, half: 0.1875, rear: true },
  { along: TO_FRONT, across: -0.81, half: 0.14, rear: false },
];

const FROM = -10;
const STEP = 0.5;
const COUNT = 41;

const drive = () => {
  const ds = 0.02;
  const runs = [-1, 1].map((dir) => {
    const out: { s: number; x: number; y: number; a: number }[] = [];
    let x = 0;
    let y = 0;
    let a = 0;
    for (let s = 0; Math.abs(s) < 18; s += ds * dir) {
      out.push({ s, x, y, a });
      x += Math.cos(a) * ds * dir;
      y += Math.sin(a) * ds * dir;
      a += curvature(s) * ds * dir;
    }
    return out;
  });
  const path = [...runs[0].slice(1).reverse(), ...runs[1]];

  const tracks = WHEELS.map((w) =>
    path.map(({ s, x, y, a }) => {
      const nose = a + tailOut(s);
      const k = curvature(s);
      const side = SPEED * SPEED * k;
      const share = w.rear ? TO_FRONT / WHEELBASE : TO_REAR / WHEELBASE;
      const shift = (side * CG_HEIGHT) / (2 * Math.abs(w.across));
      const load = MASS * share * (G / 2 + (w.across < 0 ? shift : -shift));
      // Rear tyres slide by the tail's angle plus the turn; the fronts are steered to grip.
      const slip = w.rear ? tailOut(s) + TO_REAR * k : 0.11;
      const rubber = Math.sqrt(Math.max(load, 0) / 4200) * smooth(0.075, 0.19, slip);
      return {
        x: x + Math.cos(nose) * w.along - Math.sin(nose) * w.across,
        y: y + Math.sin(nose) * w.along + Math.cos(nose) * w.across,
        rubber: w.rear ? rubber : rubber + 0.07 * smooth(-5, -1, s) * (1 - smooth(1, 5, s)),
      };
    }),
  );
  const kiss = tracks[0].reduce((m, p) => (p.y < m.y ? p : m));

  // Resampled at even steps along the kerb: height, slope, rubber, half width.
  return tracks.map((t, n) =>
    Array.from({ length: COUNT }, (_, i) => {
      const at = (x: number) => {
        const j = Math.max(1, t.findIndex((p) => p.x - kiss.x >= x));
        const [p, q] = [t[j - 1], t[j]];
        const f = (x + kiss.x - p.x) / (q.x - p.x);
        return { y: p.y + (q.y - p.y) * f - kiss.y, rubber: p.rubber + (q.rubber - p.rubber) * f };
      };
      const x = FROM + i * STEP;
      return [at(x).y, (at(x + 0.05).y - at(x - 0.05).y) / 0.1, at(x).rubber, WHEELS[n].half];
    }),
  );
};

const table = drive();

/** The result as shader code: `wheel(n, x)` gives height, slope, rubber and half width. */
export const SLIDE = `
const vec4 RUN[${COUNT * WHEELS.length}]=vec4[](${table
  .flat()
  .map((v) => `vec4(${v.map((n) => n.toFixed(4)).join(",")})`)
  .join(",")});
vec4 wheel(int n,float x){float f=clamp((x-(${FROM.toFixed(1)}))/${STEP.toFixed(2)},0.,${(COUNT - 1.001).toFixed(3)});int i=int(f);float t=f-float(i);
 vec4 a=RUN[n*${COUNT}+i],b=RUN[n*${COUNT}+i+1];float t2=t*t,t3=t2*t;vec4 m=mix(a,b,t);
 m.x=(2.*t3-3.*t2+1.)*a.x+(t3-2.*t2+t)*a.y*${STEP.toFixed(2)}+(3.*t2-2.*t3)*b.x+(t3-t2)*b.y*${STEP.toFixed(2)};return m;}
`;
