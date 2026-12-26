import { air } from "./matter";
import { chime } from "./sound";
import type { Act, Rig } from "./stage";

/** Two pendulums: the glass on its cord, and the clapper and strip inside it, moved by the page's breeze. */
export const bell = (rig: Rig): Act => {
  const glass = rig.part("Bell");
  const strip = rig.part("Strip");
  let a = 0, va = 0, b = 0, vb = 0, spin = 0, vs = 0;
  let last = 0;

  const push = (k: number) => {
    va += 0.5 * k;
    vb -= 2.2 * k;
    vs += 1.6 * k;
    chime(0.7);
    rig.tell("ring");
  };

  return {
    update: (dt, now) => {
      const t = air.uTime.value;
      const wind = rig.calm ? 0 : 0.16 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 3.7 + 1) + 0.05 * Math.sin(now / 900);
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        va += (-9 * a - 0.7 * va + wind * 0.5) * h;
        a += va * h;
        vb += (-13 * b - 0.8 * vb + wind * 3.2 - va * 0.8) * h;
        b += vb * h;
        vs += (-2.4 * spin - 0.6 * vs + wind * 1.5) * h;
        spin += vs * h;
      }
      // The clapper meets the glass.
      if (Math.abs(b) > 0.30) {
        b = 0.30 * Math.sign(b);
        vb *= -0.45;
        if (now - last > 700) {
          last = now;
          chime(Math.min(0.6, 0.15 + Math.abs(vb) * 0.2));
        }
      }
      glass.rotation.z = a;
      strip.rotation.z = b;
      strip.rotation.y = spin;
      return Math.abs(va) + Math.abs(vb) > 0.25;
    },
    over: (x, y) => (Math.abs(x) < 0.75 && y > -1.8 && y < 1.8 ? "pointer" : null),
    down: () => true,
    move: (_x, _y, dx, _dy, dt) => {
      vb += Math.max(-1.5, Math.min(1.5, dx / dt)) * 0.12;
    },
    up: (tapped) => {
      if (tapped) push(1);
    },
    control: (_id, down) => {
      if (down) push(1);
    },
    nudge: () => {
      vb += 0.8;
    },
  };
};
