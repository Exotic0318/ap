// Optimization: an open box from a 12 by 12 inch sheet. The sheet lies on a cutting mat with one line for each inch, V(x) is the hill behind it.
import { T, Kit, box, ball, cyl, slab, lit, ease, isNight } from "../kit.js";
const SIDE = 12, END = SIDE / 2, BEST = SIDE / 6, V = (x) => x * (SIDE - 2 * x) ** 2, dV = (x) => (SIDE - 2 * x) * (SIDE - 6 * x);
const n = (x) => String(+x.toFixed(2)).replace("-", "−"), S = 0.3, TH = 0.055, W = 4.4, HX = W / END, HY = 1.9 / V(BEST), Z = -2.75, FOOT = 0.42, hx = (x) => -W / 2 + x * HX, hy = (x) => FOOT + V(x) * HY, eq = (x) => (Math.abs(x - +x.toFixed(2)) < 1e-9 ? "= " : "≈ ") + n(x); // ≈ when the number is rounded
export default {
  title: "Fold a 12 by 12 sheet", alt: "A square sheet on a cutting mat. Squares are cut from the corners and the sides fold up into an open box. A hill behind it shows the volume, with a flag on the highest point.",
  view: { at: [0.05, 0.88, -0.55], size: 6, w: 6, h: 5.5, yaw: 0.27, pitch: 0.47, turn: 1.1 },
  controls: [{ id: "x", label: "Cut x", min: 0, max: END, step: 0.25, value: 1, show: (x) => `x = ${n(x)} in` }, { id: "k", label: "Sheet or box", options: [["a", "Flat sheet"], ["b", "Folded box"]], value: "b" }],
  build({ scene }) {
    const mat = lit(), still = new Kit(), M = 14.4 * S;
    // cutting mat with inch lines
    still.add(box(M + 0.16, 0.14, M + 0.16), "#3f8f7d", [0, -0.07, 0]); for (let i = -7; i <= 7; i++) still.add(box(0.014, 0.01, M - 0.1), "#8cc7b4", [i * S, 0.003, 0]).add(box(M - 0.1, 0.01, 0.014), "#8cc7b4", [0, 0.0042, i * S]);
    // the hill is the graph of V, x runs from 0 to 6
    const xs = Array.from({ length: 49 }, (_, i) => (i / 48) * END), top = xs.map((x) => [hx(x), hy(x)]);
    still.add(box(W + 0.5, FOOT, 0.74), "#b98249", [0, FOOT / 2 - 0.14, Z]).add(box(W + 0.5, 0.14, 0.74), "#cf9a5f", [0, FOOT - 0.07, Z]);
    still.add(slab([[hx(0), FOOT - 0.02], [hx(END), FOOT - 0.02], ...top.slice(1, -1).reverse()], 0.36), "#fbf3df", [0, 0, Z - 0.18]);
    still.add(slab([...top, ...top.map(([a, b]) => [a, b + 0.055]).reverse()], 0.42), "#c8573c", [0, 0, Z - 0.21]);
    // flag on the best x
    still.add(cyl(0.03, 0.03, 0.8, 6), isNight() ? "#8db8ff" : "#2b6fd0", [hx(BEST), hy(BEST) + 0.38, Z - 0.1]).add(slab([[0, 0], [0.56, 0.17], [0, 0.34]], 0.03), "#ffc53d", [hx(BEST) + 0.02, hy(BEST) + 0.43, Z - 0.115]);
    scene.add(still.mesh(mat));
    // numbers under the hill
    const c = document.createElement("canvas"); c.width = 1408; c.height = 96; const g = c.getContext("2d"); g.fillStyle = "#fff6e2"; g.font = `700 74px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i <= END; i++) g.fillText(i, 64 + (i / END) * 1280, 52);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const num = new T.Mesh(new T.PlaneGeometry(W * 1.1, W * 1.1 * 96 / 1408), new T.MeshBasicMaterial({ map: tex, transparent: true })); num.position.set(0, FOOT / 2 - 0.1, Z + 0.38); scene.add(num);
    // what moves: column, ball and tangent
    const col = new Kit().add(box(0.13, 1, 0.06), "#ffc53d", [0, 0.5, 0]).mesh(mat), pin = new T.Group(), dot = new Kit().add(ball(0.15, 2), "#ffc53d").mesh(mat), tan = new Kit().add(box(1.3, 0.07, 0.07), isNight() ? "#8db8ff" : "#2b6fd0").mesh(mat); pin.add(dot, tan); scene.add(col, pin);
    // the sheet: base, four sides with a light inside, four squares that are cut off
    const two = (w, d, o) => new Kit().add(box(w, TH / 2, d), "#b98249", [0, TH / 4, o]).add(box(w, TH / 2, d), "#e0b379", [0, TH * 0.75, o]), base = two(1, 1, 0).mesh(mat), sheet = new T.Group(); sheet.position.y = 0.012; scene.add(sheet); sheet.add(base);
    const sides = [0, 1, 2, 3].map((i) => { const turn = new T.Group(), hinge = new T.Group(), m = two(1, 1, 0.5).mesh(mat); turn.rotation.y = (i * Math.PI) / 2; hinge.add(m); turn.add(hinge); sheet.add(turn); return { hinge, m, i }; });
    const cut = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const m = new Kit().add(box(1, TH / 2, 1), "#b98249", [0, TH / 4, 0]).add(box(1, TH / 2, 1), "#f0cf9b", [0, TH * 0.75, 0]).mesh(mat); sheet.add(m); return { m, a, b }; });
    let x = 1, f = 1, first = true;
    return {
      labels: [
        { at: () => [END * S + 0.5, 0.05, Math.min(END - x / 2, END - 1) * S], text: (v) => `x = ${n(v.x)}`, show: (v) => v.x > 0 },
        { at: () => [-0.1, 0.05, (END - x * f) * S + 0.3 + 0.1 * f], text: (v) => `12 − 2x = ${n(SIDE - 2 * v.x)}`, show: (v) => v.x < END - 0.9 },
        { at: () => [hx(x) + (x < BEST ? -0.95 : 1.28), hy(x) + 0.22, Z + 0.2], text: (v) => `V ${eq(V(v.x))}` },
        { at: [hx(BEST) + 0.2, hy(BEST) + 1.04, Z], text: "max at x = 2" },
      ],
      say: (v) => v.x === 0 ? "No cut means no height, so <b>V = 0</b>. The feasible domain is <b>0 < x < 6</b>." : v.x === END ? "The cuts meet in the middle and no base is left, <b>V = 0</b>. The feasible domain is <b>0 < x < 6</b>."
        : v.k === "a" ? `Cut squares of side x = ${n(v.x)}. The base will be ${n(SIDE - 2 * v.x)} by ${n(SIDE - 2 * v.x)} and the height ${n(v.x)}. Primary equation, <b>V(x) = x(12 − 2x)²</b>.`
        : v.x === BEST ? `<b>V′⁠(x) = 0</b> at x = 2. V′ changes from + to −, so this is the max. The greatest volume is <b>V = ${n(V(BEST))}</b> cubic inches.`
        : v.x < BEST ? `V(x) = x(12 − 2x)² ${eq(V(v.x))}. Here <b>V′⁠(x) ${eq(dV(v.x))} > 0</b>, so a bigger cut still gives more volume.` : `V(x) = x(12 − 2x)² ${eq(V(v.x))}. Here <b>V′⁠(x) ${eq(dV(v.x))} < 0</b>. The box gets taller, but the base shrinks too much.`,
      update(t, dt, v) {
        const goal = v.k === "b" ? 1 : 0; if (first) { x = v.x; f = goal; first = false; }
        x += (v.x - x) * Math.min(1, dt * 9); if (Math.abs(v.x - x) < 0.002) x = v.x; f += Math.sign(goal - f) * Math.min(Math.abs(goal - f), dt * 1.25);
        const b = Math.max(0.001, (SIDE - 2 * x) * S), h = Math.max(0.001, x * S), on = x > 0.02 && x < END - 0.02;
        base.visible = x < END - 0.02; base.scale.set(b, 1, b);
        for (const s of sides) { const k = Math.max(0, Math.min(1, f * 1.3 - (s.i % 2) * 0.3)); s.hinge.visible = on; s.hinge.position.z = b / 2; s.hinge.rotation.x = -ease(k) * Math.PI / 2; s.m.scale.set(s.i % 2 ? Math.max(0.001, b - 2 * TH) : b, 1, h); }
        for (const q of cut) { const w = Math.max(0.001, h - 0.05); q.m.visible = x > 0.02; q.m.scale.set(w, 1, w); q.m.position.set(q.a * (END * S - h / 2 + 0.025), 0, q.b * (END * S - h / 2 + 0.025)); }
        col.position.set(hx(x), FOOT, Z + 0.23); col.scale.y = Math.max(0.001, V(x) * HY); pin.position.set(hx(x), hy(x) + 0.03, Z + 0.26); tan.rotation.z = Math.atan2(dV(x) * HY, HX);
      },
    };
  },
};
