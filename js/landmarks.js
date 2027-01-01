// One landmark on every island, it stands for the class. Each gets a kit for the fixed parts and returns what moves.
import { T, Kit, box, cyl, cone, ball, dome, prism, slab, lit, puffs, glowing } from "./kit.js";
const wood = "#a9744a", stone = "#efe6d6", dark = "#3b4a52";
const moving = (k) => { const m = k.mesh(); return m; };
export const LAND = {
  // a roller coaster, a curve with slopes you can ride
  calc(k) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * 1.9, 1.35 + 0.85 * Math.sin(a * 2 + 0.6), Math.sin(a) * 1.05)); }
    const c = new T.CatmullRomCurve3(pts, true); k.add(new T.TubeGeometry(c, 90, 0.075, 5, true), "#f4f7f8");
    for (let i = 0; i < 20; i++) { const p = c.getPointAt(i / 20); k.add(box(0.07, p.y, 0.07), "#2b6fd0", [p.x, p.y / 2 - 0.05, p.z]); }
    const cars = [0, 1, 2].map(() => { const m = moving(new Kit().add(box(0.4, 0.24, 0.3), "#ffc53d", [0, 0.2, 0]).add(box(0.3, 0.1, 0.2), dark, [0, 0.33, 0])); return m; }), v = new T.Vector3(), w = new T.Vector3();
    return { parts: cars, update(t) { cars.forEach((m, i) => { const u = (((t * 0.06 - i * 0.042) % 1) + 1) % 1; c.getPointAt(u, v); c.getTangentAt(u, w); m.position.copy(v); m.rotation.set(0, 0, 0); m.rotation.order = "YXZ"; m.rotation.y = Math.atan2(-w.z, w.x); m.rotation.z = Math.asin(w.y); }); } };
  },
  // a harbor crane and its containers
  macro(k) {
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) k.add(box(0.13, 2, 0.13), "#dd4a3c", [x, 1, z]);
    k.add(box(1.3, 0.16, 1.2), "#dd4a3c", [0, 2, 0]).add(box(0.5, 0.45, 0.5), "#f7f3ea", [-0.3, 2.3, 0]).add(box(4, 0.15, 0.2), "#dd4a3c", [0.7, 2.75, 0]).add(box(0.12, 1, 0.12), "#dd4a3c", [0, 2.7, 0]).add(cyl(0.03, 0.03, 2.1, 4), dark, [1.1, 3.02, 0], [0, 0, 1.33]);
    [["#2f8fa3", -1.9, 0, 0.2], ["#ffc53d", -1.9, 0.44, 0.2], ["#f7f3ea", -1.9, 0, -0.5], ["#35a06a", 1.9, 0, 0.5]].forEach(([c, x, y, z]) => k.add(box(1.1, 0.42, 0.5), c, [x, y + 0.24, z]));
    const load = moving(new Kit().add(box(0.03, 1, 0.03), dark, [0, 0.5, 0]).add(box(1, 0.4, 0.48), "#ea7f2c", [0, -0.16, 0]));
    return { parts: [load], update(t) { const a = (Math.sin(t * 0.5) + 1) / 2; load.position.set(0.9 + a * 1.5, 1.55, 0); } };
  },
  // a tree whose crown looks like a brain
  psych(k) {
    k.add(cyl(0.2, 0.34, 1.4, 7), wood, [0, 0.7, 0]).add(cyl(0.08, 0.13, 0.7, 5), wood, [0.35, 1.25, 0], [0, 0, -0.8]).add(cyl(0.08, 0.13, 0.7, 5), wood, [-0.35, 1.25, 0], [0, 0, 0.8]);
    for (const s of [-1, 1]) [[0.5, 2.1, 0.35, 0.56], [0.62, 2.45, -0.15, 0.6], [0.42, 2.72, 0.2, 0.5], [0.85, 2, -0.1, 0.48], [0.4, 2.05, -0.5, 0.52], [0.55, 1.75, 0.1, 0.42], [0.78, 2.3, 0.4, 0.4]].forEach(([x, y, z, r], i) => k.add(ball(r, 1), i % 2 ? "#f29a9a" : "#ee8788", [s * x, y, z]));
    return {};
  },
  // a small temple
  felsefe(k) {
    k.add(box(2.9, 0.16, 2.1), stone, [0, 0.08, 0]).add(box(2.6, 0.16, 1.85), "#f7efe0", [0, 0.24, 0]);
    for (let i = 0; i < 5; i++) for (const z of [-0.7, 0.7]) k.add(cyl(0.12, 0.15, 1.3, 9), "#fbf6ea", [-1.05 + i * 0.525, 0.97, z]);
    for (const x of [-1.05, 1.05]) k.add(cyl(0.12, 0.15, 1.3, 9), "#fbf6ea", [x, 0.97, 0]);
    k.add(box(1.5, 1.2, 0.75), "#dccfb6", [0, 0.92, 0]).add(box(2.55, 0.2, 1.8), stone, [0, 1.7, 0]);
    k.add(prism(1.85, 0.62, 2.6), "#16958f", [0, 1.8, 0], [0, Math.PI / 2, 0]); return {};
  },
  // a steam mill
  tarih(k) {
    k.add(box(2.3, 1.1, 1.3), "#b65b38", [-0.2, 0.55, 0]); for (let i = 0; i < 3; i++) k.add(slab([[0, 0], [0.76, 0], [0, 0.5]], 1.3), "#8c4128", [-1.35 + i * 0.767, 1.1, -0.65]);
    for (let i = 0; i < 4; i++) k.add(box(0.26, 0.5, 0.04), "#ffe2a0", [-1.05 + i * 0.55, 0.6, 0.66]);
    k.add(cyl(0.2, 0.3, 3.1, 9), "#a24c2d", [1.35, 1.55, 0]).add(cyl(0.24, 0.24, 0.16, 9), "#f7efe0", [1.35, 3, 0]).add(cyl(0.23, 0.23, 0.12, 9), "#f7efe0", [1.35, 2.55, 0]);
    const p = puffs(7, "#ffffff", 0.3); return { parts: [p.mesh], update: (t) => p.update(t, [1.35, 3.1, 0], [0.7, -0.1], 2.1) };
  },
  // a mill, turned by water
  cog(k) {
    k.add(box(1.3, 1.2, 1.1), "#f7f3ea", [-0.6, 0.6, 0]).add(prism(1.5, 0.75, 1.35), "#4bb3dd", [-0.6, 1.2, 0]).add(box(0.3, 0.55, 0.05), wood, [-0.6, 0.28, 0.57]);
    k.add(box(0.7, 0.14, 3.2), "#7fd0ea", [0.72, 0.05, 0.2]).add(box(0.85, 0.1, 3.3), "#a9b7ae", [0.72, 0, 0.2]).add(box(0.5, 0.1, 1.3), "#7fd0ea", [0.72, 1.95, -1]).add(box(0.62, 0.1, 1.4), wood, [0.72, 1.87, -1]).add(box(0.1, 1.9, 0.1), wood, [0.5, 0.95, -1.5]).add(box(0.1, 1.9, 0.1), wood, [0.95, 0.95, -1.5]);
    const w = new Kit(); w.add(new T.TorusGeometry(0.8, 0.06, 5, 16), wood, [0, 0, 0.18]).add(new T.TorusGeometry(0.8, 0.06, 5, 16), wood, [0, 0, -0.18]); for (let i = 0; i < 8; i++) w.add(box(1.72, 0.06, 0.44), "#8f5f3b", [0, 0, 0], [0, 0, (i / 8) * Math.PI]);
    const m = moving(w), g = new T.Group(); m.rotation.order = "ZYX"; g.rotation.y = Math.PI / 2; g.position.set(0.72, 1, -0.05); g.add(m);
    return { parts: [g], update: (t) => (m.rotation.z = -t * 0.9) };
  },
  // a mosque with two minarets
  din(k) {
    k.add(box(1.9, 0.95, 1.6), "#f3ecdd", [0, 0.48, 0]).add(box(2.1, 0.1, 1.8), "#e2d8c4", [0, 0.96, 0]).add(cyl(0.78, 0.82, 0.26, 12), "#f3ecdd", [0, 1.12, 0]).add(dome(0.78), "#8fa7ab", [0, 1.24, 0]).add(cone(0.05, 0.4, 5), "#ffc53d", [0, 2.18, 0]);
    for (const [x, z] of [[-0.72, 0.58], [0.72, 0.58], [-0.72, -0.58], [0.72, -0.58]]) k.add(dome(0.26, 9), "#8fa7ab", [x, 1, z]);
    k.add(box(0.36, 0.62, 0.05), wood, [0, 0.31, 0.81]); for (const x of [-0.6, 0.6]) k.add(box(0.2, 0.42, 0.04), "#7fb9bd", [x, 0.5, 0.81]);
    for (const x of [-1.25, 1.25]) k.add(cyl(0.12, 0.15, 2.5, 8), "#f8f2e5", [x, 1.25, -0.4]).add(cyl(0.22, 0.14, 0.12, 8), "#e2d8c4", [x, 1.9, -0.4]).add(cone(0.15, 0.6, 8), "#8fa7ab", [x, 2.8, -0.4]);
    return {};
  },
  // an open book on the hill, the crocodile swims in front of the island
  tde(k, R) {
    for (const s of [-1, 1]) k.add(box(1.35, 0.12, 1.7), "#d4547d", [s * 0.66, 0.72, 0], [0.5, 0, s * 0.2]).add(box(1.22, 0.14, 1.56), "#fffaf0", [s * 0.64, 0.84, 0.03], [0.5, 0, s * 0.2]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(box(0.85, 0.02, 0.07), "#c9b9a4", [s * 0.64, 1.12 - i * 0.16, -0.36 + i * 0.3], [0.5, 0, s * 0.2]);
    k.add(box(1.5, 0.5, 0.8), stone, [0, 0.25, -0.1]);
    const g = new T.Group(), gr = "#5f9a4e", b = new Kit().add(box(1.7, 0.34, 0.62), gr, [0, 0.08, 0]).add(box(1.1, 0.16, 0.5), gr, [1.3, 0.02, 0]).add(box(0.9, 0.24, 0.4), gr, [-1.2, 0.05, 0]).add(box(0.7, 0.16, 0.24), gr, [-1.9, 0.05, 0]); for (let i = 0; i < 6; i++) b.add(cone(0.1, 0.2, 4), "#47803a", [-1.4 + i * 0.42, 0.32, 0]); for (const z of [-0.2, 0.2]) b.add(ball(0.13, 1), "#fff8e0", [0.78, 0.32, z]).add(ball(0.07, 0), "#22333a", [0.87, 0.35, z]);
    const jaw = moving(new Kit().add(box(1.1, 0.12, 0.48), "#6eae5b", [0.55, 0.06, 0]).add(box(0.9, 0.05, 0.34), "#fff8e0", [0.5, -0.02, 0])); jaw.position.set(0.75, 0.12, 0);
    g.add(moving(b), jaw); g.position.set(-R * 0.72, -99, 0);
    return { parts: [], sea: [g], update(t) { g.position.set(-R * 0.62 + Math.sin(t * 0.18) * 0.7, 0.02 + Math.sin(t * 1.3) * 0.03, R + 0.9); g.rotation.y = 0.2; jaw.rotation.z = 0.12 + Math.max(0, Math.sin(t * 0.9)) * 0.4; } };
  },
  // Algernon's maze
  eng(k) {
    k.add(box(2.9, 0.12, 2.3), "#e9d7ad", [0, 0.06, 0]); const h = "#4f8d4e", w = (x, z, a, b) => k.add(box(a, 0.5, b), h, [x, 0.35, z]);
    w(0, -1.07, 2.9, 0.16); w(-1.37, 0, 0.16, 2.3); w(1.37, 0, 0.16, 2.3); w(-0.45, 1.07, 1.95, 0.16); w(-0.75, 0.35, 0.16, 1.4); w(-0.1, -0.35, 1.4, 0.16); w(0.6, 0.3, 0.16, 1.4); w(0.15, 0.4, 0.9, 0.16); w(-0.8, -0.66, 0.16, 0.7);
    k.add(box(0.3, 0.16, 0.26), "#ffc53d", [0.2, 0.2, 0.72]);
    const m = moving(new Kit().add(ball(0.17, 1), "#ffffff", [0, 0.12, 0], [0, 0, 0], [1.4, 0.9, 1]).add(ball(0.07, 1), "#f3b6b0", [0.1, 0.27, 0.09]).add(ball(0.07, 1), "#f3b6b0", [0.1, 0.27, -0.09]).add(box(0.3, 0.03, 0.03), "#f3b6b0", [-0.34, 0.1, 0]));
    const way = [[1, 1.3], [1, -0.7], [-0.45, -0.7], [-0.45, -0.1], [-1.05, 0.1], [-1.05, 0.85], [-0.35, 0.85], [-0.35, 0.1], [0.3, 0], [-0.35, 0.1], [-0.35, 0.85], [-1.05, 0.85], [-1.05, 0.1], [-0.45, -0.1], [-0.45, -0.7], [1, -0.7]];
    return { parts: [m], update(t) { const u = (t * 0.45) % way.length, i = Math.floor(u), a = way[i], b = way[(i + 1) % way.length], f = u - i; m.position.set(a[0] + (b[0] - a[0]) * f, 0.12, a[1] + (b[1] - a[1]) * f); m.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); } };
  },
  // the wheel of the captain
  lm(k) {
    k.add(box(1.7, 0.2, 1.1), wood, [0, 0.1, 0]).add(box(0.3, 1.5, 0.3), "#8f5f3b", [0, 0.9, -0.25]);
    const w = new Kit().add(new T.TorusGeometry(0.85, 0.11, 6, 20), "#d9a02b").add(cyl(0.22, 0.22, 0.24, 10), "#d9a02b", [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; w.add(cyl(0.05, 0.05, 1.25, 6), wood, [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [0, 0, a - Math.PI / 2]).add(ball(0.09, 1), wood, [Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0]); }
    const m = moving(w); m.position.set(0, 1.6, 0); return { parts: [m], update: (t) => (m.rotation.z = Math.sin(t * 0.45) * 0.9) };
  },
  // a giant pencil and the house it draws
  dte(k) {
    k.add(cyl(0.36, 0.36, 2.1, 6), "#ea7f2c", [0.75, 1.15, 0]).add(cyl(0.37, 0.37, 0.22, 6), "#b9c6c8", [0.75, 0.12, 0]).add(cone(0.36, 0.6, 6), "#f2d6a6", [0.75, 2.5, 0]).add(cone(0.13, 0.22, 6), dark, [0.75, 2.7, 0]);
    const f = "#f7f3ea", b = (x, y, z, w, h, d) => k.add(box(w, h, d), f, [x - 0.75, y, z]); for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) b(x, 0.5, z, 0.08, 1, 0.08); for (const y of [0.06, 1]) { for (const z of [-0.5, 0.5]) b(0, y, z, 1.28, 0.08, 0.08); for (const x of [-0.6, 0.6]) b(x, y, 0, 0.08, 0.08, 1.08); }
    for (const z of [-0.5, 0.5]) k.add(box(0.95, 0.08, 0.08), f, [-1.08, 1.33, z], [0, 0, 0.8]).add(box(0.95, 0.08, 0.08), f, [-0.42, 1.33, z], [0, 0, -0.8]); k.add(box(0.08, 0.08, 1.08), f, [-0.75, 1.66, 0]); return {};
  },
};
export const ROOF = { calc: "#2b6fd0", macro: "#dd4a3c", psych: "#35a06a", felsefe: "#16958f", tarih: "#b0603a", cog: "#4bb3dd", din: "#8aa42f", tde: "#d4547d", eng: "#3d5f8c", lm: "#d9a02b", dte: "#ea7f2c" };
// the ferry of the Bosphorus: black hull, white decks, yellow funnel
export function ferry() {
  const k = new Kit(), hull = (w, l, h, c, y) => k.add(slab([[-l / 2, -w / 2 * 0.72], [-l / 2 + 0.3, -w / 2], [l / 2 - 0.75, -w / 2], [l / 2, 0], [l / 2 - 0.75, w / 2], [-l / 2 + 0.3, w / 2], [-l / 2, w / 2 * 0.72]], h), c, [0, y, 0], [-Math.PI / 2, 0, 0]);
  hull(1.1, 3.9, 0.3, "#25343b", 0.02); hull(1.14, 3.94, 0.08, "#c8423a", 0.3); hull(1.08, 3.8, 0.1, "#ffffff", 0.38);
  k.add(box(2.7, 0.34, 0.86), "#ffffff", [-0.15, 0.62, 0]).add(box(2.9, 0.07, 0.98), "#e8eef0", [-0.15, 0.82, 0]).add(box(1.9, 0.3, 0.7), "#ffffff", [-0.1, 0.98, 0]).add(box(2.1, 0.07, 0.84), "#e8eef0", [-0.1, 1.15, 0]).add(box(0.5, 0.28, 0.56), "#ffffff", [0.55, 1.3, 0]).add(box(0.56, 0.06, 0.64), wood, [0.55, 1.46, 0]);
  for (const z of [-0.44, 0.44]) for (let i = 0; i < 8; i++) k.add(box(0.2, 0.15, 0.02), "#3d6a7a", [-1.25 + i * 0.32, 0.65, z]); for (const z of [-0.36, 0.36]) for (let i = 0; i < 5; i++) k.add(box(0.2, 0.13, 0.02), "#3d6a7a", [-0.8 + i * 0.34, 1, z]);
  k.add(cyl(0.17, 0.2, 0.62, 10), "#ffc53d", [-0.25, 1.48, 0]).add(cyl(0.18, 0.18, 0.14, 10), "#25343b", [-0.25, 1.8, 0]).add(cyl(0.02, 0.02, 0.7, 4), dark, [1.3, 0.9, 0]).add(slab([[0, 0], [0.34, -0.1], [0, -0.2]], 0.02), "#dd4a3c", [1.3, 1.24, 0]);
  return k.mesh();
}
export function lighthouse() {
  const k = new Kit(); k.add(cyl(0.95, 1.35, 0.5, 9), "#b9ab95", [0, 0.1, 0]).add(cyl(1, 1, 0.12, 12), "#efe6d6", [0, 0.4, 0]); for (let i = 0; i < 5; i++) k.add(cyl(0.5 - i * 0.055, 0.555 - i * 0.055, 0.62, 12), i % 2 ? "#dd4a3c" : "#fffaf0", [0, 0.76 + i * 0.62, 0]);
  k.add(cyl(0.42, 0.42, 0.09, 12), "#25343b", [0, 3.6, 0]).add(cyl(0.44, 0.44, 0.03, 12, true), "#25343b", [0, 3.78, 0]).add(cone(0.36, 0.36, 12), "#dd4a3c", [0, 4.3, 0]).add(box(0.3, 0.5, 0.05), wood, [0, 0.7, 0.54]).add(box(0.9, 0.6, 0.7), "#fffaf0", [-0.75, 0.72, 0]).add(prism(1, 0.34, 0.85), "#dd4a3c", [-0.75, 1.02, 0]);
  const g = new T.Group(), lamp = new T.Mesh(cyl(0.24, 0.24, 0.46, 10), glowing("#ffe7a0")); lamp.position.y = 3.88; g.add(k.mesh(), lamp); return { group: g, lamp };
}
