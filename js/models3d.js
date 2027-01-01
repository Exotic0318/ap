// The models made in Blender (blender/town.py): models/town.json says where each part lies inside models/town.bin.
// Positions, normals and colours are small whole numbers in the file, the soft shadows are already inside the colours.
import { T } from "./kit.js";
let head = null, bin = null;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
export async function loadModels() {
  if (bin) return; const get = async (f) => { const r = await fetch("models/" + f); if (!r.ok) throw new Error(f + " " + r.status); return r; };
  const [h, b] = await Promise.all([get("town.json").then((r) => r.json()), get("town.bin").then((r) => r.arrayBuffer())]); head = h; bin = b;
}
const pad = (n) => (n + 3) & ~3;
export const meta = (name) => head[name];
export function geo(name, part = "main") {
  const d = head[name].parts[part]; if (!d) return null; let o = d.o; const p16 = new Int16Array(bin, o, d.v * 3); o = pad(o + d.v * 6); const n8 = new Int8Array(bin, o, d.v * 3), c8 = new Uint8Array(bin, o + d.v * 3, d.v * 3); o = pad(o + d.v * 6);
  const ix = d.v < 65536 ? new Uint16Array(bin, o, d.i) : new Uint32Array(bin, o, d.i), P = new Float32Array(d.v * 3), N = new Float32Array(d.v * 3), C = new Float32Array(d.v * 3), s = d.s / 32767;
  for (let i = 0; i < P.length; i++) { P[i] = p16[i] * s; N[i] = n8[i] / 127; C[i] = LIN[c8[i]]; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(ix.slice(), 1)); return g;
}
export const parts = (name) => Object.keys(head[name].parts);
// where a moving part turns
export const pivot = (name, part) => head[name].parts[part]?.p || [0, 0, 0];
