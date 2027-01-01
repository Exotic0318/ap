// Circular flow: the coins run between households and firms. Leakages take coins out, injections bring coins in.
import { T, Kit, box, cyl, cone, ball, dome, prism, slab, lit } from "../kit.js";
const clamp = (x) => Math.max(0, Math.min(1, x)), ink = "#0f3b47", wall = "#f7efe0", roof = "#c8573c", stone = "#d9cfbd", wood = "#b98249", OUT = "#dd4a3c", IN = "#2f9e62", OFF = "#cfc6b2", SAND = "#f3dfae";
function word(s, h, color = ink) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), font = `700 64px ${getComputedStyle(document.body).fontFamily}`; g.font = font; c.width = Math.ceil(g.measureText(s).width) + 12; c.height = 84; g.font = font; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, c.width / 2, 45);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry((h * c.width) / c.height, h), new T.MeshBasicMaterial({ map, transparent: true }));
}
// the roads, x and z on the ground. The first point is where the money starts when it is a leakage
const ROADS = {
  spend: [[-3.3, -0.6], [-1.9, -1.55], [0, -1.8], [1.9, -1.55], [3.3, -0.6]], income: [[3.3, 0.6], [1.9, 1.4], [0, 1.6], [-1.9, 1.4], [-3.3, 0.6]],
  hb: [[-3.9, 0.7], [-3.1, 2.3], [-1, 3]], bf: [[1, 3], [3.1, 2.3], [3.9, 0.7]], hg: [[-2.6, 0], [-0.8, 0]], fg: [[2.6, 0], [0.8, 0]], hw: [[-3.9, -0.8], [-3, -2.9], [-0.9, -4.2]], wf: [[0.9, -4.2], [3, -2.9], [3.9, -0.8]],
};
// what runs on which road: [road, coins, back]. loop: how much money the households spend and get, 9 is the start
const CASES = {
  bl: { name: "Savings", at: [-3.5, 0, 3.05], spend: 6, income: 9, on: [["hb", 3]], say: "<b>Savings</b> are a leakage. Households keep money in the bank, so firms receive less. The flow gets <b>smaller</b>." },
  bi: { name: "Investment", at: [3.5, 0, 3.05], spend: 9, income: 12, on: [["bf", 3]], say: "<b>Investment</b> is an injection. Firms borrow the saved money and buy new plant and equipment. The flow gets <b>bigger</b>." },
  gl: { name: "Taxes", at: [0, 0, 0.84], spend: 5, income: 7, on: [["hg", 2], ["fg", 2]], say: "<b>Taxes</b> are a leakage. Households and firms pay the government, so less money is left to spend. The flow gets <b>smaller</b>." },
  gi: { name: "Government spending", at: [0, 0, 0.84], spend: 10, income: 12, on: [["hg", 2, 1], ["fg", 2, 1]], say: "<b>Government spending</b> is an injection. The government buys goods from firms and pays its workers. The flow gets <b>bigger</b>." },
  wl: { name: "Imports", at: [-3.3, 0, -4.75], spend: 6, income: 9, on: [["hw", 3]], say: "<b>Imports</b> are a leakage. Households buy goods from abroad, so this money leaves the country. The flow gets <b>smaller</b>." },
  wi: { name: "Exports", at: [3.3, 0, -4.75], spend: 9, income: 12, on: [["wf", 3]], say: "<b>Exports</b> are an injection. People abroad buy our goods, so money comes into the country. The flow gets <b>bigger</b>." },
};
const now = (v) => CASES[v.p + v.k];
export default {
  title: "Follow the coins", alt: "An island with households, firms, the government and a bank, and the rest of the world across the water. Coins run on the roads. Leakages take coins out of the flow, injections bring coins in.",
  view: { at: [0, 0.25, -0.5], size: 7, w: 10.4, h: 8, yaw: 0, pitch: 0.72, turn: 0.8 },
  controls: [{ id: "k", label: "Kind", options: [["l", "Leakage"], ["i", "Injection"]], value: "l" }, { id: "p", label: "Where", options: [["b", "Bank"], ["g", "Government"], ["w", "World"]], value: "b" }],
  build({ scene, calm }) {
    const mat = lit(), k = new Kit(), flat = [-Math.PI / 2, 0, 0];
    const oval = (a, b, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, p = 0.62, c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.abs(c) ** p, b * Math.sign(s) * Math.abs(s) ** p]; });
    const isle = (a, b, x, z) => k.add(slab(oval(a, b), 0.28), "#9cc37a", [x, -0.28, z], flat).add(slab(oval(a * 0.985, b * 0.985), 0.4), "#a98f6d", [x, -0.68, z], flat).add(slab(oval(a + 0.16, b + 0.16), 0.1), SAND, [x, -0.5, z], flat);
    isle(5, 2.95, 0, 0.95); isle(1.75, 1.1, 0, -4.5);
    // households
    for (const [x, z, s] of [[-4.15, -0.25, 1], [-3.35, 0.05, 1.12], [-4.2, 0.5, 0.92]]) k.add(box(0.66, 0.5, 0.56), wall, [x, 0.25 * s, z], [0, 0, 0], s).add(prism(0.82, 0.36, 0.72), roof, [x, 0.5 * s, z], [0, 0, 0], s).add(box(0.14, 0.27, 0.03), wood, [x - 0.12 * s, 0.135 * s, z + 0.29 * s], [0, 0, 0], s).add(box(0.15, 0.14, 0.03), "#4fa9bd", [x + 0.15 * s, 0.29 * s, z + 0.29 * s], [0, 0, 0], s);
    // firms
    k.add(box(1.3, 0.62, 0.9), "#b65b38", [3.7, 0.31, 0.05]); for (let i = 0; i < 3; i++) k.add(slab([[0, 0], [0.43, 0], [0, 0.3]], 0.9), "#8c4128", [3.05 + i * 0.433, 0.62, -0.4]); for (let i = 0; i < 3; i++) k.add(box(0.22, 0.26, 0.03), "#ffe2a0", [3.3 + i * 0.4, 0.33, 0.51]);
    k.add(cyl(0.12, 0.17, 1.6, 9), "#a24c2d", [4.5, 0.8, -0.1]).add(cyl(0.15, 0.15, 0.1, 9), wall, [4.5, 1.55, -0.1]);
    // government
    k.add(box(1.5, 0.1, 1.1), stone, [0, 0.05, 0]).add(box(1.2, 0.42, 0.7), wall, [0, 0.31, -0.08]).add(box(1.36, 0.08, 0.9), stone, [0, 0.56, 0]).add(cyl(0.34, 0.36, 0.16, 14), wall, [0, 0.68, 0]).add(dome(0.34, 14), "#2f8fa3", [0, 0.76, 0]).add(ball(0.06, 1), "#ffc53d", [0, 1.13, 0]); for (let i = 0; i < 6; i++) k.add(cyl(0.05, 0.05, 0.42, 7), "#ffffff", [-0.55 + i * 0.22, 0.31, 0.36]);
    // bank
    k.add(box(1.5, 0.1, 1), stone, [0, 0.05, 3]).add(box(1.1, 0.5, 0.6), "#e4dccb", [0, 0.35, 2.92]).add(prism(1.4, 0.36, 0.86), "#2b6f7d", [0, 0.6, 3]); for (let i = 0; i < 4; i++) k.add(cyl(0.065, 0.065, 0.5, 7), "#ffffff", [-0.48 + i * 0.32, 0.35, 3.34]);
    // the rest of the world: a globe, and a bridge on posts
    k.add(cyl(0.34, 0.44, 0.16, 14), wood, [0, 0.08, -4.6]).add(ball(0.72, 2), "#4fb0c9", [0, 0.86, -4.6]); for (const [a, b, r] of [[0.5, 0.35, 0.3], [0.9, 0.1, 0.22], [-0.5, 0.5, 0.3], [-0.35, -0.15, 0.24], [-1.1, 0.2, 0.3], [1.5, 0.5, 0.26], [0.15, 0.95, 0.22], [0.35, -0.35, 0.17]]) { const q = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; k.add(ball(r, 1), "#9cc37a", [q[0] * 0.53, 0.86 + q[1] * 0.53, -4.6 + q[2] * 0.53]); }
    for (const s of [-1, 1]) for (const [x, z] of [[2.75, -2.75], [2.2, -3.35]]) k.add(cyl(0.07, 0.07, 0.7, 6), wood, [s * x, -0.33, z]);
    for (const [x, z, s] of [[-1.75, 3.5, 0.9], [1.85, 3.5, 0.8], [-4.5, 1.7, 0.9], [4.45, 1.6, 1], [1.2, -4.9, 0.8], [-1.2, -4.8, 0.7]]) k.add(cyl(0.05, 0.07, 0.3, 5), wood, [x, 0.15 * s, z], [0, 0, 0], s).add(cone(0.24, 0.6, 7), "#5f9c58", [x, 0.55 * s, z], [0, 0, 0], s);
    scene.add(k.mesh(mat));
    // roads
    const v3 = (p) => new T.Vector3(p[0], 0, p[1]), R = {}, white = new T.Color("#ffffff");
    for (const [id, p] of Object.entries(ROADS)) {
      const c = p.length > 2 ? new T.CatmullRomCurve3(p.map(v3)) : new T.LineCurve3(v3(p[0]), v3(p[1])), main = id === "spend" || id === "income", w = main ? 0.34 : 0.27, a = [], b = [], n = 30;
      for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), t = c.getTangentAt(i / n); a.push([q.x - t.z * w, -(q.z + t.x * w)]); b.unshift([q.x + t.z * w, -(q.z - t.x * w)]); }
      const g = slab([...a, ...b], 0.08), m = new T.Mesh(g, new T.MeshLambertMaterial({ color: main ? SAND : OFF })); g.rotateX(-Math.PI / 2); m.receiveShadow = true; scene.add(m);
      // arrows on the road show the way, also when nothing moves
      const arrow = (back) => { const K = new Kit(), L = c.getLength(), cnt = Math.max(2, Math.round(L / 1.05)); for (let i = 0; i < cnt; i++) { const u = (i + 0.5) / cnt, q = c.getPointAt(u), t = c.getTangentAt(u); K.add(slab([[-0.1, 0.17], [0.0, 0.17], [0.12, 0], [0.0, -0.17], [-0.1, -0.17], [0.02, 0]], 0.012), main ? "#c79a45" : "#ffffff", [q.x, 0.082, q.z], [-Math.PI / 2, 0, Math.atan2(-t.z, t.x) + (back ? Math.PI : 0)]); } const x = K.mesh(mat, false); scene.add(x); return x; };
      R[id] = { c, m, main, L: c.getLength(), f: arrow(0), b: main ? null : arrow(1), n: main ? 9 : 0, goal: 0, back: 0, u: 0, col: new T.Color(OFF) };
    }
    const sp = word("Spending", 0.46, "#12331d"), inc = word("Income", 0.52, "#12331d"); sp.rotation.x = inc.rotation.x = -Math.PI / 2; sp.position.set(-1.6, 0.02, -0.74); inc.position.set(1.85, 0.02, 2.14); scene.add(sp, inc);
    // coins: some run on the roads, some lie in piles where the money waits
    const coin = new Kit().add(cyl(0.17, 0.17, 0.07, 11), "#ffc53d").add(new T.CircleGeometry(0.11, 10), "#ffe08a", [0, 0.041, 0], flat), SL = 12, ids = Object.keys(ROADS), PN = 12, N = ids.length * SL + 3 * PN, coins = new T.InstancedMesh(coin.geometry(), mat, N), o = new T.Object3D(); coins.castShadow = true; coins.frustumCulled = false; scene.add(coins);
    const piles = { b: { x: 0, z: 3.75, n: 7 }, g: { x: 1.35, z: -0.62, n: 7 }, w: { x: 0, z: -3.72, n: 7 } };
    const colour = new T.Color();
    return {
      labels: [{ at: [-4, 1.35, 0], text: "Households" }, { at: [3.9, 1.95, 0], text: "Firms" }, { at: [0, 1.42, 0], text: "Government" }, { at: [0, -0.62, 3.95], text: "Bank" }, { at: [0, 1.95, -4.6], text: "Rest of the world" }, { at: (v) => now(v).at, text: (v) => now(v).name }],
      say: (v) => now(v).say,
      update(t, dt, v) {
        const C = now(v), q = Math.min(1, dt * 5); let j = 0;
        for (const id of ids) {
          const r = R[id], on = C.on.find((x) => x[0] === id), goal = r.main ? C[id] : on ? on[1] : 0, back = on ? !!on[2] : r.back; if (r.back !== back) { r.back = back; r.n = Math.min(r.n, 0.3); }
          r.n += (goal - r.n) * q; if (Math.abs(goal - r.n) < 0.01) r.n = goal; r.m.material.color.lerp(colour.set(r.main ? SAND : on ? (v.k === "l" ? OUT : IN) : OFF), q); if (!r.main) { r.f.visible = !!on && !back; r.b.visible = !!on && back; }
          if (!calm) r.u = (r.u + (dt * (r.main ? 0.85 : 0.6)) / r.L) % 1;
          for (let i = 0; i < SL; i++) { let u = (r.u + (i + 0.5) / Math.max(1, r.n)) % 1; const s = clamp(r.n - i) * clamp(Math.min(u, 1 - u) * 14 + 0.15); if (r.back) u = 1 - u; r.c.getPointAt(u, o.position); o.position.y = 0.13; o.rotation.set(0, 0, 0); o.scale.setScalar(s + 0.0001); o.updateMatrix(); coins.setMatrixAt(j++, o.matrix); }
        }
        for (const id of ["b", "g", "w"]) { const p = piles[id], goal = v.p === id ? (v.k === "l" ? PN : 3) : 7; p.n += (goal - p.n) * Math.min(1, dt * 2.5); for (let i = 0; i < PN; i++) { const s = clamp(p.n - i); o.position.set(p.x + ((i % 3) - 1) * 0.37, 0.045 + Math.floor(i / 3) * 0.085, p.z); o.scale.setScalar(s + 0.0001); o.updateMatrix(); coins.setMatrixAt(j++, o.matrix); } }
        coins.instanceMatrix.needsUpdate = true;
      },
    };
  },
};
