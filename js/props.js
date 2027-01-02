// The symbol beside every house (blender/props, docs/PROPS.md): it says what the topic is about and comes alive when the topic is strong.
// Each class has its own small file and is loaded when its page opens. Without the file the island simply has no symbols.
import { T, calm, puffs, ease } from "./kit.js";
import { shape } from "./models3d.js";
// room of the symbol beside each of the four house sizes, and the most of the house's height it may have
export const ROOM = [0.46, 0.58, 0.64, 0.7], HALF = [0.52, 0.72, 0.76, 1.02], TALL = 0.8;
const files = new Map(), done = new Map();
export const loaded = (c) => done.get(c) || null;
export function loadProps(c) {
  if (!files.has(c)) files.set(c, (async () => {
    const r = await fetch(`models/props/${c}.json`); if (!r.ok) return null; const head = await r.json(), b = await fetch(`models/props/${c}.bin?v=${head.v}`); if (!b.ok) return null; const bin = await b.arrayBuffer();
    if (bin.byteLength !== head.bytes) return null; const o = { head: head.props, bin }; done.set(c, o); return o;          // an old and a new file never mix
  })().catch(() => { files.delete(c); return null; }));
  return files.get(c);
}
const A = new T.Vector3();
// one symbol: a group with its parts. h is the house, room the free circle beside it
export function make(file, key, room, top, mat, glow) {
  const d = file.head[key]; if (!d) return null; const g = new T.Group(), part = {}, s = Math.min(room / d.r, top / d.top);
  for (const [n, p] of Object.entries(d.parts)) { const m = new T.Mesh(shape(file.bin, p), n === "glow" ? glow : mat); m.position.set(...(p.p || [0, 0, 0])); m.castShadow = n !== "glow"; m.receiveShadow = true; m.userData.home = m.position.clone(); part[n] = m; g.add(m); }
  g.scale.setScalar(s); const mv = (d.move || []).map((m) => { const o = { ...m, m: part[m.part], ax: new T.Vector3(...(m.axis || [0, 1, 0])) }; if (m.kind === "smoke") { o.puff = puffs(5, m.color || "#ffffff", m.amount); o.puff.mesh.castShadow = false; o.puff.mesh.visible = false; g.add(o.puff.mesh); } return o; });
  return { g, r: d.r * s, move: mv, t: 0, k: 0 };
}
// alive 0 to 1: it starts and stops softly. With reduced motion it always stands still
export function live(p, on, dt) {
  const to = on && !calm.matches ? 1 : 0; if (!to && !p.k) return; p.k = calm.matches ? 0 : Math.max(0, Math.min(1, p.k + Math.sign(to - p.k) * Math.min(Math.abs(to - p.k), dt * 0.8))); p.t += dt * p.k;
  for (const m of p.move) {
    const o = m.m, x = p.t * m.speed + (m.phase || 0) * p.k, w = Math.sin(x * 6.2832) * p.k, c = (((x % 1) + 1) % 1) * 2, q = ease(Math.max(0, Math.min(1, (c < 1 ? c : 2 - c) * 1.5 - 0.25))) * p.k;      // q: to and back with a short rest at both ends
    if (m.kind === "smoke") { m.puff.mesh.visible = p.k > 0.02; if (m.puff.mesh.visible) m.puff.update(p.t * m.speed * 1.6, m.at, [m.drift ?? 0.12, 0], (m.rise ?? 0.6) * p.k); continue; }
    if (!o) continue; const home = o.userData.home;
    if (m.kind === "spin") o.quaternion.setFromAxisAngle(m.ax, x * 6.2832); else if (m.kind === "swing") o.quaternion.setFromAxisAngle(m.ax, w * m.amount); else if (m.kind === "open") o.quaternion.setFromAxisAngle(m.ax, q * m.amount);
    else if (m.kind === "bob") o.position.copy(home).addScaledVector(m.ax, w * m.amount); else if (m.kind === "slide") o.position.copy(home).addScaledVector(m.ax, q * m.amount);
    else if (m.kind === "pulse") { const z = (w * 0.5 + 0.5 * p.k) * m.amount; m.axis ? o.scale.set(1 + Math.abs(m.ax.x) * z, 1 + Math.abs(m.ax.y) * z, 1 + Math.abs(m.ax.z) * z) : o.scale.setScalar(1 + z); }
    else if (m.kind === "path") { const n = m.points.length - 1, f = (((x % 1) + 1) % 1) * n, i = Math.floor(f), a = m.points[i], b = m.points[i + 1] || a, u = f - i; o.position.copy(home).add(A.set(a[0] + (b[0] - a[0]) * u - m.points[0][0], a[1] + (b[1] - a[1]) * u - m.points[0][1], a[2] + (b[2] - a[2]) * u - m.points[0][2])); }
  }
}

