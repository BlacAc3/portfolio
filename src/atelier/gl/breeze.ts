import { reducedMotion } from "../loop";

/**
 * Leaves between the sun and the page. One drawing of a canopy, repeated
 * without a seam, is blurred twice: the sun is a disc half a degree wide, so
 * the higher a leaf, the softer its shadow. Panels and objects share it.
 */
export const CANOPY = 512;

const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** One bamboo leaf, pointing along x, a unit long. */
const leaf = (c: CanvasRenderingContext2D, len: number, wide: number) => {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.18, -wide, len * 0.55, -wide * 0.9, len, len * 0.05);
  c.bezierCurveTo(len * 0.55, wide * 0.95, len * 0.18, wide, 0, 0);
  c.fill();
};

const draw = (seed: number, sprays: number, size: number) => {
  const el = document.createElement("canvas");
  el.width = el.height = CANOPY;
  const c = el.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, CANOPY, CANOPY);
  c.fillStyle = c.strokeStyle = "#000";
  const r = dice(seed);
  for (let i = 0; i < sprays; i++) {
    const at = [r() * CANOPY, r() * CANOPY];
    const turn = 0.5 + (r() - 0.5) * 1.5;
    const n = 3 + Math.floor(r() * 5);
    const parts = Array.from({ length: n }, (_, k) => [k / n, (r() - 0.5) * 1.5, 0.65 + r() * 0.6, 0.075 + r() * 0.045]);
    for (const dx of [-CANOPY, 0, CANOPY])
      for (const dy of [-CANOPY, 0, CANOPY]) {
        c.save();
        c.translate(at[0] + dx, at[1] + dy);
        c.rotate(turn);
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(-size * 0.5, 0);
        c.quadraticCurveTo(size * 0.3, -size * 0.08, size, size * 0.1);
        c.stroke();
        for (const [k, a, s, w] of parts) {
          c.save();
          c.translate(k * size, size * 0.1 * k * k - size * 0.04);
          c.rotate(a);
          leaf(c, size * s, size * w);
          c.restore();
        }
        c.restore();
      }
  }
  return c.getImageData(0, 0, CANOPY, CANOPY).data;
};

/** Averages over a disc, which is what the round sun does to an edge. Wraps round. */
const disc = (src: Uint8ClampedArray, radius: number) => {
  const N = CANOPY;
  const out = new Float32Array(N * N);
  const sums = new Float64Array(N * 3 + 1);
  const rows: number[] = [];
  let area = 0;
  for (let y = -radius; y <= radius; y++) {
    rows.push(Math.floor(Math.sqrt(radius * radius - y * y)));
    area += rows[rows.length - 1] * 2 + 1;
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N * 3; x++) sums[x + 1] = sums[x] + src[(y * N + (x % N)) * 4];
    rows.forEach((half, i) => {
      const to = (((y + i - radius) % N) + N) % N;
      for (let x = 0; x < N; x++) out[to * N + x] += sums[x + N + half + 1] - sums[x + N - half];
    });
  }
  return out.map((v) => v / area);
};

let made: Uint8Array | null = null;
/** Red: near leaves. Green: higher and softer. White is open sky. */
export const canopy = () => {
  if (made) return made;
  const near = disc(draw(11, 20, 92), 7);
  const far = disc(draw(5, 15, 128), 21);
  made = new Uint8Array(CANOPY * CANOPY * 4);
  for (let i = 0; i < near.length; i++) made.set([near[i], far[i], 0, 255], i * 4);
  return made;
};

/** Seconds of breeze; stands still for people who prefer less motion. */
export const breeze = (now: number) => (reducedMotion() ? 40 : 40 + now / 1000);

/**
 * How much sun reaches a point of the page, from 0 to 1. `q` is in CSS pixels
 * on the page, so the shade stays with what it falls on while scrolling.
 */
export const DAPPLE = `
float dapple(sampler2D leaves,vec2 q,float t){
 float gust=.55+.45*sin(t*.23)*sin(t*.11+1.);
 vec2 s1=vec2(sin(t*.62+q.y*.0021)+.45*sin(t*1.37+q.x*.004),.5*sin(t*.51+q.x*.0026+1.))*(8.+13.*gust);
 vec2 s2=vec2(sin(t*.37+q.y*.0012+2.),.6*sin(t*.29+q.x*.0015))*(15.+16.*gust);
 float a=texture2D(leaves,(q+s1)/1240.).r;
 vec2 r=vec2(q.x*.93-q.y*.37,q.x*.37+q.y*.93);
 float b=texture2D(leaves,(r+s2)/1930.+.31).g;
 return smoothstep(.04,.97,a)*smoothstep(.10,.92,b);}`;

/** Khronos PBR Neutral: colours keep their own hue; only the brightest light is compressed. */
export const NEUTRAL = `
vec3 neutral(vec3 c){c=max(c,0.);float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;
 float p=max(c.r,max(c.g,c.b));const float s=.76;if(p<s)return c;
 float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}`;
