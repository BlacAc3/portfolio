// Compresses raw models for the web: node squeeze.mjs in-raw.glb out.glb
// Needs @gltf-transform/core, /extensions, /functions and meshoptimizer, which the site itself does not.
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";

const [input, output] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
// Plain finishes have no grain, so their texture coordinates are dead weight.
const PLAIN = /^(Black|Frame|Guard|Knob|Mark|MarkRed|Needle|Glass|Glow|Led.*)$/;
for (const mesh of doc.getRoot().listMeshes())
  for (const part of mesh.listPrimitives()) if (PLAIN.test(part.getMaterial()?.getName() ?? "")) part.setAttribute("TEXCOORD_0", null);
// Material names tell the page which finish to use, so alike ones must not be merged.
// Empty nodes are the pivots the page moves, and unused UVs carry the baked shading: keep both.
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR] }), weld(), prune({ keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 13, quantizeTexcoord: 11 }));
await io.write(output, doc);
console.log(output.split("/").pop(), Math.round(statSync(output).size / 1024) + " KB");
