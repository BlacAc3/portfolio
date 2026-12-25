import * as THREE from "three";
import { BOX, BOX_TOP, lidEase } from "../components/Bento3D/BentoBoxScene";

/**
 * Cloth laid over the closed box, from down the front to the back edge. As
 * the lid opens it is drawn back and folds itself into a pile on the ledge.
 * Its length never changes: what leaves the lid goes into the folds.
 */
export class Drape {
  readonly geometry: THREE.PlaneGeometry;
  private drawn = -1;
  private readonly length: number;

  constructor(
    private readonly o: { width: number; hang: number; folds: number; lift: number },
  ) {
    this.length = BOX.HOUSING + (BOX.ZF + BOX.WALL - BOX.ZB) + o.hang;
    this.geometry = new THREE.PlaneGeometry(1, 1, o.width > 1 ? 36 : 2, 200);
  }

  /** `t` is how far the lid has opened, 0 to 1. Skips the work if it hasn't moved. */
  update(t: number) {
    if (t === this.drawn) return;
    this.drawn = t;
    const { width, hang, folds, lift } = this.o;
    const pos = this.geometry.attributes.position;
    const uv = this.geometry.attributes.uv;
    const edge = BOX.HX + BOX.WALL + 0.015;
    const front = BOX.ZF + BOX.WALL + 0.02;
    const e = lidEase(t);
    const lead = THREE.MathUtils.lerp(front + hang, BOX.ZB, e);
    const flat = lead - BOX.ZB;
    const spare = this.length - flat;
    const half = spare / (2 * folds);
    const run = BOX.HOUSING / (2 * folds);
    const height = Math.sqrt(Math.max(0, half * half - run * run));
    const top = BOX_TOP + lift;
    for (let i = 0; i < pos.count; i++) {
      const across = (uv.getX(i) - 0.5) * width;
      const s = uv.getY(i) * this.length;
      let y = top;
      let z: number;
      if (s < flat) {
        z = lead - s;
        if (z > front) {
          y -= z - front;
          z = front + 0.004;
        }
      } else {
        const q = (s - flat) / spare;
        z = BOX.ZB - q * BOX.HOUSING;
        y += height * (0.5 - 0.5 * Math.cos(q * folds * Math.PI * 2)) * (0.9 + 0.1 * Math.sin(across * 3 + q * 9));
      }
      let x = across;
      if (Math.abs(x) > edge) {
        y -= Math.abs(x) - edge;
        x = Math.sign(x) * edge;
      }
      pos.setXYZ(i, x, Math.max(0.02, y), z);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }
}
