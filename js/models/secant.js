// A hill road as the curve f, a beam through two points of it. h gets small and the secant line becomes the tangent line.
import { T, Kit, box, cyl, cone, ball, slab, lit } from "../kit.js";
const f = (x) => (x * x) / 4, A = 1, FA = f(A), Q = (h) => (f(A + h) - FA) / h, D = A / 2; // f'(x) = x/2
const num = (x, n = 4) => String(+x.toFixed(n)), L = -2.2, R = 4.3, LOW = -0.95, Z = 1.1;
export default {
  title: "Shrink h", alt: "A hill road in the shape of f(x) = x²/4 with two flags on it and a straight green beam through both points. When h gets smaller, the beam turns until it lies on the red tangent line.",
  view: { at: [1.05, 1.95, 0], size: 6, w: 7.3, h: 6.7, yaw: -0.2, pitch: 0.17, turn: 0.7 },
  controls: [{ id: "h", label: "h", min: 0.01, max: 3, step: 0.01, value: 3, show: (h) => num(h, 2) }],
  build({ scene, calm }) {
    const mat = lit(), k = new Kit(), N = 44, top = (o) => Array.from({ length: N + 1 }, (_, i) => { const x = L + ((R - L) * i) / N; return [x, f(x) + o]; }), band = (a, b) => [...top(a), ...top(b).reverse()];
    // the hill is cut open in front, so the front is the graph
    k.add(slab([...top(-0.1), [R, LOW], [L, LOW]], Z * 2 - 0.06), "#fdeec6", [0, 0, -Z + 0.03]).add(slab(band(0, -0.2), Z * 2), "#9cc37a", [0, 0, -Z]).add(slab(band(0.035, -0.1), 0.86), "#56656c", [0, 0, -0.62]).add(box(R - L + 0.1, 0.22, Z * 2 + 0.1), "#a98f6d", [(L + R) / 2, LOW - 0.1, 0]);
    for (let x = -2.05; x < 4.2; x += 0.52 / Math.hypot(1, x / 2)) { const s = Math.atan(x / 2); k.add(box(0.24, 0.03, 0.07), "#fff8e6", [x, f(x) + 0.045, -0.19], [0, 0, s]); }
    for (const [x, s] of [[-1.75, 1], [-1.15, 0.72], [-0.2, 0.9], [2.1, 0.85]]) k.add(cyl(0.05, 0.07, 0.4, 6), "#b98249", [x, f(x) + 0.12, -0.85]).add(cone(0.27 * s, 0.85 * s, 7), "#5d9a5b", [x, f(x) + 0.3 + 0.42 * s, -0.85]);
    // x axis with a mark at every whole number
    k.add(box(R - L - 0.1, 0.04, 0.03), "#8f7a55", [(L + R) / 2, 0, Z]); for (let i = -2; i < 5; i++) k.add(box(0.04, 0.2, 0.03), "#8f7a55", [i, 0, Z]);
    scene.add(k.mesh(mat));
    // the tangent line at a, broken, it waits behind the beam
    const t = new Kit(), s0 = Math.atan(D); for (let x = -1.35; x < 4.95; x += 0.3) t.add(box(0.2, 0.085, 0.05), "#dd4a3c", [x, FA + D * (x - A), Z + 0.05], [0, 0, s0]); scene.add(t.mesh(mat));
    const flag = (c, side, high) => { const g = new Kit().add(cyl(0.035, 0.035, high, 7), "#0f3b47", [0, high / 2, 0]).add(ball(0.065, 1), "#ffc53d", [0, high, 0]).add(slab([[0, 0], [side * 0.72, -0.2], [0, -0.42]], 0.04), c, [side * 0.03, high - 0.05, -0.02]).mesh(mat); scene.add(g); return g; };
    const fa = flag("#dd4a3c", -1, 0.9), fb = flag("#23a06e", 1, 1.05); fa.position.set(A, FA - 0.03, Z - 0.16);
    const bar = (c, w, d) => { const m = new Kit().add(box(1, w, d), c).mesh(mat); scene.add(m); return m; }, beam = bar("#23a06e", 0.13, 0.14), run = bar("#2f7fa8", 0.07, 0.05), rise = bar("#ea7f2c", 0.07, 0.05);
    const dot = (c) => { const m = new Kit().add(ball(0.15, 2), c).mesh(mat); scene.add(m); return m; }, da = dot("#dd4a3c"), db = dot("#ffc53d"); da.position.set(A, FA, Z + 0.16);
    const lay = (m, x1, y1, x2, y2, z) => { const l = Math.max(0.001, Math.hypot(x2 - x1, y2 - y1)); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); m.scale.x = l; };
    // 0 while the points are far apart, 1 when they meet
    const near = (h) => { const k = Math.max(0, Math.min(1, 1 - h / 1.2)); return k * k * (3 - 2 * k); };
    let h = 3;
    return {
      labels: [
        { at: [A + 0.3, -0.58, Z], text: "a = 1" }, { at: () => [A + h - 1.3 + 1.3 * near(h), f(A + h) + 1.25 + 0.25 * near(h), Z - 0.16], text: (v) => "a + h = " + num(A + v.h, 2) },
        { at: () => [A + h / 2 + 0.1, FA - 0.42, Z], text: "h", show: (v) => v.h > 2.3 },
        // on the beam while the points are far apart, later between the two lines, at the end under both of them
        { at: () => { const k = Math.max(0, Math.min(1, (h - 2.02) / 0.06)), x = (A + h * 0.48) * k + 3.85 * (1 - k); const red = FA + D * (x - A), low = ((Q(h) - D) * (x - A) / 2) * (1 - near(h)) - 0.55 * near(h); return [x, k ? (FA + Q(h) * (x - A) + 0.25) * k + (red + low) * (1 - k) : red + low, Z + 0.16]; }, text: (v) => "slope " + num(Q(v.h)) },
        { at: [3.82, 0.8, Z], text: "slope " + num(D), show: (v) => v.h > 2.05 },
      ],
      say: (v) => { const q = num(Q(v.h)), b = num(A + v.h, 2), top = `f(x) = x²/4. `; return v.h > 1.5 ? `${top}The green secant line has slope (f(${b}) − f(1)) / ${num(v.h, 2)} = <b>${q}</b>. That is the average rate on [1, ${b}]. Make h smaller.` : v.h > 0.1 ? `${top}The difference quotient is now <b>${q}</b>. The beam turns toward the red tangent line, slope ${num(D)}.` : `${top}The difference quotient is <b>${q}</b>. As h → 0 it goes to <b>f'(1) = ${num(D)}</b>, the slope of the tangent line. This is the instantaneous rate.`; },
      update(t, dt, v) {
        h += (v.h - h) * (calm ? 1 : Math.min(1, dt * 9)); if (Math.abs(v.h - h) < 0.0005) h = v.h; const q = Q(h), x = A + h, y = f(x), x1 = Math.max(-0.75, A - (FA + 0.8) / q), x2 = 4.5 - 0.2 * near(h);
        lay(beam, x1, FA + q * (x1 - A), x2, FA + q * (x2 - A), Z + 0.16); lay(run, A, FA, x, FA, Z + 0.03); lay(rise, x, FA, x, y, Z + 0.03); db.position.set(x, y, Z + 0.17); fb.position.set(x, y - 0.03, Z - 0.16);
        fa.rotation.y = calm ? 0 : Math.sin(t * 1.7) * 0.12; fb.rotation.y = calm ? 0 : Math.sin(t * 1.7 + 1) * 0.12;
      },
    };
  },
};
