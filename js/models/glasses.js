// Conservation: juice from a wide glass goes into a tall thin one. Heights and volumes come from the radius of each glass.
import { T, Kit, box, cyl, ball, lit, glowing, ease } from "../kit.js";
const clamp = (x) => Math.max(0, Math.min(1, x)), CM = 5, R1 = 0.75, R2 = 0.48, H1 = 1.5, H2 = 2.62, ML = 200; // one unit is 5 cm
const full = ML / (Math.PI * (R1 * CM) ** 2) / CM, ml = (r, h) => Math.round(Math.PI * (r * CM) ** 2 * h * CM), higher = (R1 / R2) ** 2, tall = (f) => full * f * higher;
// juice in a turned glass: the level is y = a + s * x. Strips across the glass give the volume, a and s follow from it.
const N = 60, STR = Array.from({ length: N }, (_, i) => { const x = R1 * (((i + 0.5) / N) * 2 - 1); return [x, (Math.sqrt(R1 * R1 - x * x) * 2 * R1 * 2) / N / (Math.PI * R1 * R1)]; });
const mean = (a, s) => STR.reduce((q, [x, w]) => q + w * Math.max(0, Math.min(H1, a + s * x)), 0);
const solve = (f, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; f(m) > 0 ? (hi = m) : (lo = m); } return (lo + hi) / 2; };
const lipTilt = (h) => (h < 0.0005 ? 400 : solve((s) => h - mean(H1 - s * R1, s), 0, 400)), level = (h, s) => solve((a) => mean(a, s) - h, -s * R1 - 0.01, H1 + s * R1);
const XA = -1.4, XB = 0.45, XC = 2.25, JUICE = "#ea7f2c", TOPJ = "#f6a04f";
export default {
  title: "Same juice, new shape", alt: "A child looks at two equal wide glasses of juice on a desk. One of them is poured into a tall thin glass, where the juice stands higher.",
  view: { at: [-0.35, 1.5, 0], size: 6, w: 7.5, h: 6.2, yaw: 0.1, pitch: 0.2, turn: 0.4 },
  controls: [
    { id: "x", label: "Pour", min: 0, max: 10, step: 1, value: 0, show: (x) => `${x * 10}%` },
    { id: "k", label: "Stage of the child", options: [["pre", "Preoperational"], ["con", "Concrete operational"]], value: "pre" },
  ],
  build({ scene, calm }) {
    const mat = lit(), Z = 1.1, DZ = 2, MZ = Z - DZ / 2, k = new Kit();
    k.add(box(7.3, 0.2, DZ), "#c89358", [-0.35, -0.1, MZ]).add(box(6.9, 1.2, DZ - 0.3), "#b98249", [-0.35, -0.8, MZ]).add(box(7.1, 0.12, DZ - 0.1), "#8f5f3b", [-0.35, -1.42, MZ]);
    for (const x of [-2.6, -0.35, 1.9]) k.add(box(2.1, 0.92, 0.05), "#c89358", [x, -0.78, Z - 0.14]);
    k.add(box(5.7, 0.03, 1.75), "#f6ecd6", [0.35, 0.015, MZ]); scene.add(k.mesh(mat));
    // a glass: clear wall, thick bottom and rim. y = 0 is the inside of the bottom
    const clear = new T.MeshLambertMaterial({ color: "#dff4f8", transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide }), glass = (r, h) => { const g = new T.Group(), w = new T.Mesh(cyl(r + 0.05, r + 0.05, h, 36, true), clear); w.position.y = h / 2; w.renderOrder = 2; const e = new Kit().add(new T.TorusGeometry(r + 0.035, 0.03, 6, 36), "#f4fcfd", [0, h, 0], [Math.PI / 2, 0, 0]).add(cyl(r + 0.05, r + 0.05, 0.07, 36), "#a9d8e2", [0, -0.045, 0]).mesh(mat); e.castShadow = false; g.add(w, e); const q = new T.Mesh(new T.PlaneGeometry(r * 0.16, h * 0.72), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false })); q.position.set(-r * 0.62, h * 0.5, r * 0.84); q.rotation.y = -0.62; q.renderOrder = 3; g.add(q); scene.add(g); return g; };
    const G0 = 0.11, A = glass(R1, H1), B = glass(R1, H1), C = glass(R2, H2); A.position.set(XA, G0, 0); C.position.set(XC, G0, 0);
    const pillar = (r) => { const m = new Kit().add(cyl(r - 0.01, r - 0.01, 0.996, 36), JUICE, [0, 0.498, 0]).add(cyl(r - 0.01, r - 0.01, 0.004, 36), TOPJ, [0, 0.998, 0]).mesh(mat); return m; }, ja = pillar(R1), jc = pillar(R2); ja.scale.y = full; A.add(ja); C.add(jc);
    // juice of the glass that turns: top and side are made again for each tilt
    const RN = 14, SN = 48, tri = SN * (RN * 2 - 1) + SN * 2, pos = new Float32Array(tri * 9), col = new Float32Array(tri * 9), jg = new T.BufferGeometry(), c1 = new T.Color(JUICE), c2 = new T.Color(TOPJ); jg.setAttribute("position", new T.BufferAttribute(pos, 3)); jg.setAttribute("color", new T.BufferAttribute(col, 3));
    for (let i = 0; i < tri * 3; i++) { const c = i < SN * (RN * 2 - 1) * 3 ? c2 : c1; col.set([c.r, c.g, c.b], i * 3); }
    const jb = new T.Mesh(jg, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); jb.frustumCulled = false; jb.castShadow = true; B.add(jb);
    const shape = (a, s) => {
      let n = 0; const R = R1 - 0.01, P = (r, i) => { const q = (i / SN) * Math.PI * 2, x = Math.cos(q) * r; return [x, Math.max(0, Math.min(H1, a + s * x)), Math.sin(q) * r]; }, put = (u, v, w) => { const dry = u[1] <= 0 && v[1] <= 0 && w[1] <= 0; for (const p of dry ? [u, u, u] : [u, v, w]) { pos[n++] = p[0]; pos[n++] = p[1] + 0.003; pos[n++] = p[2]; } };
      for (let j = 0; j < RN; j++) for (let i = 0; i < SN; i++) { const r = (j / RN) * R, q = ((j + 1) / RN) * R; put(P(r, i), P(q, i + 1), P(q, i)); if (j) put(P(r, i), P(r, i + 1), P(q, i + 1)); }
      for (let i = 0; i < SN; i++) { const u = P(R, i), v = P(R, i + 1); put(u, v, [v[0], 0, v[2]]); const d = [u[0], 0, u[2]]; if (u[1] <= 0) { put(u, u, u); } else put(u, [v[0], 0, v[2]], d); }
      jg.attributes.position.needsUpdate = true; jg.computeVertexNormals();
    };
    const flow = new Kit().add(cyl(0.055, 0.04, 1, 9), JUICE, [0, 0.5, 0]).mesh(mat); scene.add(flow);
    // two children of different ages
    const kid = (o) => {
      const g = new T.Group(), b = new Kit(), skin = o.skin; b.add(cyl(0.34, 0.47, 1.9, 12), o.shirt, [0, -0.1, 0]).add(cyl(0.13, 0.14, 0.22, 8), skin, [0, 0.92, 0]);
      for (const s of [-1, 1]) b.add(cyl(0.11, 0.1, 0.74, 8), o.shirt, [s * 0.44, 0.47, 0.16], [-0.5, 0, s * 0.3]).add(cyl(0.085, 0.085, 0.5, 8), skin, [s * 0.46, 0.17, 0.5], [-1.45, 0, 0]).add(ball(0.11, 1), skin, [s * 0.46, 0.13, 0.76]);
      const h = new T.Group(); h.position.set(0, 1.42, 0); const f = new Kit().add(ball(0.5, 3), skin, [0, 0, 0], [0, 0, 0], [1, 1.02, 0.96]).add(ball(0.525, 3), o.hair, [0, 0.11, -0.09]).add(ball(0.055, 1), o.nose, [0, -0.05, 0.49]).add(new T.TorusGeometry(0.12, 0.022, 5, 12, Math.PI), "#a8453a", [0, -0.16, 0.455], [0.25, 0, Math.PI]);
      for (const s of [-1, 1]) { f.add(ball(0.062, 1), "#22333a", [s * 0.18, 0.05, 0.445]).add(ball(0.1, 1), skin, [s * 0.5, -0.02, 0]).add(ball(0.075, 1), "#ec9c86", [s * 0.29, -0.12, 0.37], [0, 0, 0], [1, 0.8, 0.5]); if (o.tails) f.add(ball(0.2, 1), o.hair, [s * 0.58, 0.2, -0.12]).add(ball(0.07, 1), "#dd4a3c", [s * 0.48, 0.2, -0.1]); }
      h.add(f.mesh(mat)); g.add(b.mesh(mat), h); scene.add(g); return { g, h };
    };
    const small = kid({ skin: "#f0c19a", nose: "#e5a984", hair: "#5a3a26", shirt: "#5f9a4e", tails: 1 }), big = kid({ skin: "#e3ab80", nose: "#d4946a", hair: "#2e2622", shirt: "#2f8fa3" });
    small.g.scale.setScalar(0.88); small.g.position.set(-3.22, 0.05, -1.38); big.g.position.set(-3.22, 0.42, -1.42);
    // what the eyes compare: the height of the juice
    const gold = glowing("#ffc53d"), mark = (x, h) => { const m = new Kit().add(box(0.05, h, 0.05), "#ffc53d", [0, h / 2, 0]).add(box(0.24, 0.05, 0.05), "#ffc53d", [0, h, 0]).add(box(0.24, 0.05, 0.05), "#ffc53d", [0, 0.02, 0]).mesh(gold, false); m.position.set(x, G0, 0.1); scene.add(m); return m; }, m1 = mark(XA + R1 + 0.2, full), m2 = mark(XC + R2 + 0.22, tall(1));
    const tag = new T.Vector3(XB, -0.42, Z + 0.05); let f = 0, up = 0, run = 0, th = -1;
    return {
      labels: [
        { at: [XA, -0.42, Z + 0.05], text: () => `${ml(R1, full)} ml` },
        { at: () => tag, text: () => `${ml(R1, full * (1 - f))} ml` },
        { at: [XC, -0.42, Z + 0.05], text: () => `${ml(R2, tall(f))} ml` },
        { at: (v) => [-3, v.k === "pre" ? 2.2 : 2.78, -1.38], text: (v) => (v.x === 0 ? "\u201cThe same.\u201d" : v.k === "pre" ? "\u201cThe tall one has more!\u201d" : "\u201cStill the same.\u201d"), show: (v) => (v.x === 0 || v.x === 10) && up < 0.1 },
      ],
      say: (v) => (v.x === 0 ? "Two equal glasses with the same juice. Pour one into the tall thin glass." : v.x < 10 ? "What leaves the wide glass arrives in the thin one. Nothing is added and nothing is lost." : v.k === "pre" ? `The juice stands <b>${higher.toFixed(1)} times higher</b>, so this child says there is more and fails the <b>conservation</b> task.` : "Only the shape changed, not the amount. This child understands <b>conservation</b> and <b>reversibility</b>."),
      update(t, dt, v) {
        if (calm) dt = 9; // reduced motion: jump to the end
        // lift, pour, put back
        const to = v.x / 10, left = Math.abs(to - f) > 0.002, high = left || (v.x > 0 && v.x < 10); up += Math.max(-dt * 2.6, Math.min(dt * 2.6, (high ? 1 : 0) - up)); const old = f; if (left && up > 0.99) f += Math.sign(to - f) * Math.min(Math.abs(to - f), dt * 0.85); else if (!left) f = to;
        run += ((f - old > 0.0005 ? 1 : 0) - run) * Math.min(1, dt * 14);
        const e = ease(clamp(up)), h = full * (1 - f), s0 = lipTilt(h), turn = Math.atan(s0) * clamp((e - 0.45) / 0.55), s = Math.tan(Math.min(turn, 1.5675)), key = f * 1000 + turn;
        // the lip stands over the middle of the tall glass
        const lx = XC - 0.12, ly = G0 + H2 + 0.16, gx = lx - (Math.cos(turn) * R1 + Math.sin(turn) * H1), gy = ly - (-Math.sin(turn) * R1 + Math.cos(turn) * H1), a = clamp(e / 0.75), ah = Math.min(1, e * 1.5);
        B.position.set(XB + (gx - XB) * ease(a), G0 + (gy - G0) * ease(ah), 0); B.rotation.z = -turn; tag.set(XB + (gx - 0.1 - XB) * e, -0.42 + (gy - 0.5 + 0.42) * e, (Z + 0.05) * (1 - e)); if (key !== th) { th = key; jb.visible = h > 0.002; if (jb.visible) shape(level(h, s), s); }
        const c = tall(f); jc.visible = f > 0.002; jc.scale.y = Math.max(0.001, c); const y0 = G0 + c, y1 = ly + 0.03; flow.visible = run > 0.06; flow.position.set(lx + 0.05, y0, 0); flow.scale.set(run, y1 - y0, run);
        const pre = v.k === "pre"; small.g.visible = pre; big.g.visible = !pre; for (const q of [small, big]) { q.h.rotation.y += ((v.x === 0 ? 0.5 : 0.85) - q.h.rotation.y) * Math.min(1, dt * 4); q.h.rotation.x = pre ? -0.12 : 0.02; }
        m1.visible = m2.visible = pre && v.x === 10 && f > 0.99;
      },
    };
  },
};
