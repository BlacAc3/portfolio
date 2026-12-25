import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BOX } from "../components/Bento3D/BentoBoxScene";
import { linenMaterial } from "../components/Three/materials";
import { Drape } from "./drape";
import { canvasTexture, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * Nigerian Independence Day: the box arrives wrapped in green and white
 * cloth, inspired by aso oke. It folds itself away as the lid opens.
 */

const HANG = 0.42;
const WIDTH = (BOX.HX + BOX.WALL) * 2 + HANG * 2;

/** Aso oke is woven in narrow strips that are sewn edge to edge. */
const strips = () =>
  canvasTexture(1024, 1024, (c) => {
    const n = 11;
    const w = 1024 / n;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      const green = Math.floor(i / 2) % 2 === 0 ? i % 2 === 0 : i % 2 === 1;
      const ground = green ? "#0c6b41" : "#f2ecdf";
      const thread = green ? "#f2ecdf" : "#0c6b41";
      c.fillStyle = ground;
      c.fillRect(x, 0, w + 1, 1024);
      c.fillStyle = thread;
      for (const at of [0.12, 0.17, 0.83, 0.88]) c.fillRect(x + w * at - 1.5, 0, 3, 1024);
      c.fillStyle = "#c9a04e";
      c.fillRect(x + w * 0.215, 0, 2.5, 1024);
      c.fillRect(x + w * 0.775, 0, 2.5, 1024);
      // Inlaid weft: bands and diamonds, offset from strip to strip.
      const step = 1024 / 6;
      for (let k = -1; k < 7; k++) {
        const y = k * step + (i % 3) * (step / 3);
        c.fillStyle = thread;
        if ((k + i) % 2 === 0) {
          for (let b = 0; b < 4; b++) c.fillRect(x + w * 0.27, y + b * 13, w * 0.46, 6);
        } else {
          c.save();
          c.translate(x + w / 2, y + 22);
          c.rotate(Math.PI / 4);
          c.fillRect(-15, -15, 30, 30);
          c.fillStyle = "#c9a04e";
          c.fillRect(-6, -6, 12, 12);
          c.restore();
        }
      }
      // The seam
      c.fillStyle = "rgba(20,30,20,0.28)";
      c.fillRect(x - 1, 0, 2, 1024);
    }
  });

const Independence = ({ lid }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const drape = useMemo(() => new Drape({ width: WIDTH, hang: HANG, folds: 7, lift: 0.075 }), []);
  useEffect(() => () => drape.geometry.dispose(), [drape]);
  const kit = useKit(() => {
    const cloth = linenMaterial("#ffffff");
    cloth.map?.dispose();
    cloth.map = strips();
    cloth.bumpMap?.repeat.set(7, 7);
    cloth.bumpScale = 0.8;
    cloth.side = THREE.DoubleSide;
    return { cloth };
  });
  useEffect(() => invalidate(), [invalidate]);
  useFrame(() => drape.update(lid.current.t));
  return <mesh geometry={drape.geometry} material={kit.cloth} castShadow receiveShadow />;
};

export default Independence;
