import * as THREE from "three";
import { tyre as paint } from "../gl/decals";
import { click, clunk, hum, tap } from "./sound";
import { clamp } from "./springs";
import { shadeOf, type Act, type Rig } from "./stage";
import { print } from "./surfaces";

const TIRE_R = 1.001;
const FLAT = 0.531;
const A = new THREE.Vector3(-0.76, TIRE_R, -0.6);
const B = new THREE.Vector3(0.82, FLAT, 0.52);
const MID = A.clone().add(B).multiplyScalar(0.5);
const AXLE = new THREE.Vector3(0.5646, 0, 0.8253);
/** The wheel's own axle is y; standing, it faces the viewer and a little to the right. */
const STAND = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), AXLE);
const LIE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.4);
const SWAP = 1.05;

interface Wheel {
  hold: THREE.Group;
  spin: THREE.Object3D;
  angle: number;
  speed: number;
  shadeFlat: THREE.Mesh;
  shadeStand: THREE.Mesh;
}

/** One set in use and a fresh one ready. Spin either; tap the flat one and they change places. */
export const tyres = (rig: Rig): Act => {
  const first = rig.part("Wheel");
  const root = first.parent!;
  rig.shade.visible = false;
  const wall = rig.finish("Sidewall");
  wall.map = print((ctx, s) => {
    ctx.fillStyle = "#292725";
    ctx.fillRect(0, 0, s, s);
    paint(ctx, s, s, [s / 2, s / 2, s / 2]);
  }, 1);

  const make = (wheel: THREE.Object3D): Wheel => {
    const hold = new THREE.Group();
    wheel.position.set(0, 0, 0);
    hold.add(wheel);
    root.add(hold);
    const shadeFlat = shadeOf((rig.shade.material as THREE.ShaderMaterial).uniforms.map.value, rig.info.floor);
    const shadeStand = shadeOf(rig.shades.stand, rig.info.floor);
    root.add(shadeFlat, shadeStand);
    return { hold, spin: wheel, angle: 0, speed: 0, shadeFlat, shadeStand };
  };
  const second = first.clone(true);
  const wheels = [make(first), make(second)];
  wheels[0].angle = 0.3;
  /** Which wheel stands. */
  let up = 0;
  let swap = 1; // 0 to 1 through a change; 1 is at rest
  let rock = 1.4;
  let rocked = 0;
  let held = -1;
  const whirr = hum("tyre");

  const put = (w: Wheel, t: number, roll: number, way: 1 | -1) => {
    // t: 0 standing, 1 lying. Between them one goes round the front and the other round the back.
    const e = t * t * (3 - 2 * t);
    const turn = e * Math.PI * way;
    const from = A.clone().sub(MID);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const wide = 1 + 0.16 * Math.sin(e * Math.PI);
    w.hold.position.set(MID.x + (from.x * c + from.z * s) * wide, TIRE_R + (FLAT - TIRE_R) * e + 0.24 * Math.sin(e * Math.PI), MID.z + (from.z * c - from.x * s) * wide);
    w.hold.quaternion.slerpQuaternions(STAND, LIE, e);
    if (t === 0) w.hold.position.addScaledVector(new THREE.Vector3(AXLE.z, 0, -AXLE.x), roll);
    w.spin.rotation.y = w.angle - (t === 0 ? roll : 0);
    const { x, z } = w.hold.position;
    w.shadeFlat.position.set(x, 0.001, z);
    w.shadeStand.position.set(x, 0.001, z);
    w.shadeStand.rotation.y = Math.atan2(-AXLE.z, AXLE.x);
    const set = (m: THREE.Mesh, k: number) => {
      (m.material as THREE.ShaderMaterial).uniforms.k.value = k;
      m.visible = k > 0.01;
    };
    set(w.shadeStand, clamp(1 - t * 3, 0, 1));
    set(w.shadeFlat, clamp(t * 3 - 2, 0, 1));
  };

  const centre = (i: number) => rig.screen(wheels[i].hold, 0, 0, 0);
  const hit = (x: number, y: number) => {
    const [ax, ay] = centre(up);
    if (Math.hypot((x - ax) / 0.95, y - ay) < 0.98) return up;
    const [bx, by] = centre(1 - up);
    return Math.hypot(x - bx, (y - by) / 0.72) < 1.02 ? 1 - up : -1;
  };
  const change = () => {
    if (swap < 1) return;
    swap = 0;
    click(0.5);
    rig.tell("swap");
  };

  return {
    update: (dt, now, awake) => {
      let busy = false;
      if (swap < 1) {
        swap = Math.min(1, swap + dt / (rig.calm ? 0.25 : SWAP));
        busy = true;
        if (swap === 1) {
          up = 1 - up;
          rock = 1;
          clunk();
          tap(14);
        }
      }
      let fastest = 0;
      wheels.forEach((w, i) => {
        if (i === held) return;
        w.angle += w.speed * dt;
        // Bearings, then the last of the grease.
        w.speed *= Math.exp(-dt * 0.55);
        w.speed -= Math.sign(w.speed) * Math.min(Math.abs(w.speed), dt * 0.35);
        if (w.speed) busy = true;
        fastest = Math.max(fastest, Math.abs(w.speed));
      });
      whirr(Math.min(fastest / 22, 1), swap < 1 ? 0 : Math.min(fastest / 60, 0.14));
      rock *= Math.exp(-dt * 0.9);
      const roll = rig.calm ? 0 : Math.sin(now * 0.0042) * 0.018 * rock;
      const going = awake && rock > 0.02;
      if (going || rocked !== roll) busy = busy || going;
      rocked = roll;
      put(wheels[up], swap < 1 ? swap : 0, going || busy ? roll : 0, 1);
      put(wheels[1 - up], swap < 1 ? 1 - swap : 1, 0, -1);
      return busy;
    },
    over: (x, y) => {
      const i = hit(x, y);
      return i < 0 ? null : i === up ? "grab" : "pointer";
    },
    down: (x, y) => {
      if (swap < 1) return false;
      held = hit(x, y);
      if (held >= 0) wheels[held].speed = 0;
      return held >= 0;
    },
    move: (x, y, dx, dy, dt) => {
      if (held < 0) return;
      const [cx, cy] = centre(held);
      const squash = held === up ? 1 : 0.6;
      const rx = x - dx / 2 - cx;
      const ry = (y - dy / 2 - cy) / squash;
      const turn = -(rx * (dy / squash) - ry * dx) / Math.max(rx * rx + ry * ry, 0.12);
      const w = wheels[held];
      w.angle += turn;
      w.speed = clamp(w.speed * 0.6 + (turn / dt) * 0.4, -24, 24);
    },
    up: (tapped) => {
      if (tapped) {
        if (held === up) wheels[up].speed = -9;
        else if (held >= 0) change();
      } else if (held >= 0) rig.tell("spin");
      held = -1;
    },
    control: (id, down) => {
      if (!down) return;
      if (id === "spin") {
        wheels[up].speed = -14;
        rig.tell("spin");
      } else if (id === "swap") change();
    },
    nudge: () => {
      wheels[up].speed = -1.6;
    },
    dispose: () => whirr(0, 0),
  };
};
