/**
 * Turns the downloaded Sketchfab models (models-src/, not committed) into
 * small web-ready GLBs in public/models/.
 *
 *   pnpm models
 *
 * Node names are kept (no join/flatten) because the About page animates
 * parts by name. Credits: public/models/CREDITS.md.
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  flatten,
  join,
  metalRough,
  meshopt,
  prune,
  simplify,
  simplifyPrimitive,
  weldPrimitive,
  textureCompress,
  weld,
} from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";

const SRC = "models-src";
const OUT = "public/models";

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });

const tris = (doc) =>
  doc
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0);

const meshNodes = (doc) => doc.getRoot().listNodes().filter((n) => n.getMesh());
const matNames = (n) => n.getMesh().listPrimitives().map((p) => p.getMaterial()?.getName() ?? "");

/** Drop every primitive whose material matches. */
const dropMaterials = (doc, names) => {
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives())
      if (names.includes(p.getMaterial()?.getName())) p.dispose();
};

/** Drop vertex data nothing on the page uses; it also blocks simplifying. */
const dropAttributes = (doc, pattern) => {
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives())
      for (const name of p.listSemantics()) if (pattern.test(name)) p.setAttribute(name, null);
};

/** Colour maps only: at shelf size the rest can't be seen. */
const colourMapsOnly = (doc) => {
  for (const m of doc.getRoot().listMaterials())
    m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);
};

/** Simplify hidden or dark parts much harder than the ones people look at. */
const coarsen = (doc, keep, ratio, error) => {
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) {
      if (keep.test(p.getMaterial()?.getName() ?? "")) continue;
      // Split normals pin every edge in place. Without them three shades flat.
      p.setAttribute("NORMAL", null);
      weldPrimitive(p);
      simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error });
    }
};

const stripLights = (doc) => {
  for (const ext of doc.getRoot().listExtensionsUsed())
    if (ext.extensionName === "KHR_lights_punctual") ext.dispose();
};

/**
 * `merge` flattens the hierarchy and joins primitives that share a
 * material: far fewer draw calls, but node names are lost, so only for
 * models nothing animates by name.
 */
async function build({ src, out, edit, ratio, error = 0.0008, texSize, merge = false }) {
  const doc = await io.read(`${SRC}/${src}`);
  const before = tris(doc);
  stripLights(doc);
  await edit?.(doc);
  await doc.transform(
    metalRough(),
    dedup(),
    prune({ keepLeaves: false }),
    ...(merge ? [flatten(), join({ keepNamed: false })] : []),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio, error }),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texSize, texSize], quality: 82 }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(`${OUT}/${out}`, doc);
  const kb = (statSync(`${OUT}/${out}`).size / 1024).toFixed(0);
  console.log(`${out.padEnd(22)} ${Math.round(before)} → ${Math.round(tris(doc))} tris, ${kb} KB`);
}

// Ferrari 812: badges off, one wheel design (instanced ×4 at runtime), and
// without the tuning kit the file lays over the real car's bumpers.
await build({
  src: "ferrari_812.glb",
  out: "ferrari-812.glb",
  // Seen at shelf size, so the cabin and undertray can be coarse.
  ratio: 0.2,
  error: 0.003,
  texSize: 512,
  edit: (doc) => {
    dropAttributes(doc, /^(TEXCOORD|TANGENT|COLOR)/);
    dropMaterials(doc, ["logo_812", "emblem_812", "ferrari812_logo_wheel", "emblemsteer_812", "material_0"]);
    for (const n of doc.getRoot().listNodes())
      if (["812_wheel_1", "812_wheel_2", "812_wheel_custom", "812_spoiler", "812_bumper_b_F", "812_bumper_b_R"].includes(n.getName())) {
        n.traverse((c) => c !== n && c.dispose());
        n.dispose();
      }
    coarsen(doc, /^body_812$/, 0.15, 0.012);
  },
});

await build({ src: "boxing_gloves.glb", out: "boxing-glove.glb", ratio: 1, texSize: 1024 });
await build({
  src: "ducati_panigale.glb",
  out: "ducati-panigale.glb",
  ratio: 0.14,
  error: 0.003,
  texSize: 512,
  merge: true,
  edit: (doc) => {
    dropAttributes(doc, /^(TEXCOORD_[1-9]|TANGENT|COLOR)/);
    colourMapsOnly(doc);
  },
});
await build({ src: "brake.glb", out: "brake.glb", ratio: 1, texSize: 512 });
