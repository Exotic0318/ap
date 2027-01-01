// One landmark on every island, it stands for the class. The shapes come from Blender (blender/town.py), here is only what moves.
import { T, lit, puffs, glowing, ease } from "./kit.js";
import { geo, pivot, meta } from "./models3d.js";
const mesh = (name, part, mat) => { const m = new T.Mesh(geo(name, part), mat); m.position.set(...pivot(name, part)); m.castShadow = true; return m; };
// r: room on the hill, s: size
export const SLOT = { calc: [2.45, 1], macro: [2.3, 0.95], psych: [1.75, 1.22], felsefe: [2.2, 1], tarih: [2.35, 0.95], cog: [2.05, 1], din: [2.1, 1], tde: [1.8, 1], eng: [2.1, 1], lm: [1.95, 1], dte: [2, 1] };
// every function gets the material and gives back the moving parts
export const MOVE = {
  calc(mat) {
    const P = meta("calc").path.map((p) => [new T.Vector3(...p.slice(0, 3)), new T.Vector3(...p.slice(3))]), n = P.length, top = Math.max(...P.map((p) => p[0].y)), time = [0];
    for (let i = 0; i < n; i++) { const a = P[i][0], b = P[(i + 1) % n][0]; time.push(time[i] + a.distanceTo(b) / Math.sqrt(0.35 + 1.5 * Math.max(0, top + 0.05 - (a.y + b.y) / 2))); }
    const all = time[n], cars = [0, 1, 2, 3].map(() => mesh("calc", "car", mat)), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), M = new T.Matrix4();
    return { parts: cars, update(t) { cars.forEach((m, k) => { const q = (((t - k * 0.2) % all) + all) % all; let a = 0, b = n; while (b - a > 1) { const c = (a + b) >> 1; if (time[c] <= q) a = c; else b = c; } const f = (q - time[a]) / (time[a + 1] - time[a]), [p, u] = P[a], [p2, u2] = P[(a + 1) % n]; x.subVectors(p2, p).normalize(); y.lerpVectors(u, u2, f).normalize(); z.crossVectors(x, y).normalize(); M.makeBasis(x, y, z); m.quaternion.setFromRotationMatrix(M); m.position.lerpVectors(p, p2, f); }); } };
  },
  macro(mat) { const m = mesh("macro", "load", mat); return { parts: [m], update: (t) => (m.position.x = 1.5 + Math.sin(t * 0.5) * 0.85) }; },
  tarih(mat, glow) {
    const a = mesh("tarih", "train", mat), b = mesh("tarih", "trainglow", glow), p = puffs(8, "#ffffff", 0.3), s = puffs(5, "#ffffff", 0.1), at = meta("tarih").smoke; b.castShadow = false;
    return { parts: [a, b, p.mesh, s.mesh], update(t) { const k = (t * 0.07) % 2, e = ease(k < 1 ? k : 2 - k), x = -1.45 + e * 3; a.position.x = b.position.x = x; p.update(t, at, [0.7, -0.1], 2); s.update(t * 1.6, [x + 0.28, 0.85, 1.12], [-0.25, 0], 0.7); } };
  },
  cog(mat) { const m = mesh("cog", "wheel", mat); return { parts: [m], update: (t) => (m.rotation.x = t * 0.8) }; },
  tde(mat) { const g = new T.Group(), a = mesh("tde", "croc", mat), j = mesh("tde", "jaw", mat); g.add(a, j); return { parts: [], sea: [g], update(t, R) { g.position.set(-R * 0.6 + Math.sin(t * 0.18) * 0.7, 0.01 + Math.sin(t * 1.3) * 0.03, R * 0.86 + 1.2); g.rotation.y = 0.2 + Math.sin(t * 0.3) * 0.08; j.rotation.z = 0.05 + Math.max(0, Math.sin(t * 0.9)) * 0.45; } }; },
  eng(mat) {
    const m = mesh("eng", "mouse", mat), way = [[1, 1.3], [1, -0.7], [-0.45, -0.7], [-0.45, -0.1], [-1.05, 0.1], [-1.05, 0.85], [-0.35, 0.85], [-0.35, 0.1], [0.3, 0], [-0.35, 0.1], [-0.35, 0.85], [-1.05, 0.85], [-1.05, 0.1], [-0.45, -0.1], [-0.45, -0.7], [1, -0.7]].map(([x, z]) => [x * 1.2, z * 1.25]);
    return { parts: [m], update(t) { const u = (t * 0.42) % way.length, i = Math.floor(u), a = way[i], b = way[(i + 1) % way.length], f = u - i, to = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); m.position.set(a[0] + (b[0] - a[0]) * f, 0.07 + Math.abs(Math.sin(t * 9)) * 0.02, a[1] + (b[1] - a[1]) * f); let d = to - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.rotation.y += d * 0.2; } };
  },
  lm(mat) { const m = mesh("lm", "wheel", mat); return { parts: [m], update: (t) => (m.rotation.z = Math.sin(t * 0.45) * 0.9) }; },
};
export const ROOF = { calc: "#2b6fd0", macro: "#dd4a3c", psych: "#35a06a", felsefe: "#16958f", tarih: "#b0603a", cog: "#4bb3dd", din: "#8aa42f", tde: "#d4547d", eng: "#3d5f8c", lm: "#d9a02b", dte: "#ea7f2c" };
// what grows on the island
export const GREEN = { calc: ["oak", "pine"], macro: ["pine", "oak"], psych: ["blossom", "oak", "blossom"], felsefe: ["olive", "cypress", "olive"], tarih: ["pine", "oak"], cog: ["pine", "oak", "pine"], din: ["cypress", "blossom", "oak"], tde: ["oak", "blossom"], eng: ["oak", "blossom"], lm: ["pine", "oak"], dte: ["oak", "blossom", "pine"] };
const group = (name, mat, glow) => { const g = new T.Group(); g.add(mesh(name, "main", mat)); const w = mesh(name, "glow", glow); w.castShadow = false; g.add(w); return g; };
export const ferry = (mat, glow) => group("ferry", mat, glow);
export function lighthouse(mat, glow) { const g = group("lighthouse", mat, glow), lamp = new T.Mesh(geo("lighthouse", "lamp"), glowing("#ffe7a0")); g.add(lamp); return { group: g, lamp }; }
