// A roller coaster that is the graph of f. Under it stands the sign chart of f', the part where the car is lights up.
import { T, Kit, box, cyl, cone, ball, lit } from "../kit.js";
const f = (x) => x ** 3 - 12 * x, df = (x) => 3 * x * x - 12, C = 2, S = 1.06, H = 1 / 8, END = 3.8, GR = -2.35, Z = 1.35; // critical values -2 and 2
const n = (x) => String(x).replace("-", "−"), UP = "#2f9e6b", DOWN = "#dd4a3c", FLAT = "#ffc53d";
export default {
  title: "Ride the sign chart", alt: "A roller coaster in the shape of f(x) = x³ − 12x, green where f rises and red where f falls. A car shows the tangent line. Tiles with plus, zero and minus under the track are the sign chart of f'.",
  view: { at: [0, -0.62, 0], size: 6, w: 9.6, h: 7.9, yaw: 0.12, pitch: 0.2, turn: 0.75 },
  controls: [{ id: "x", label: "Car at x", min: -3.5, max: 3.5, step: 0.5, value: -3.5, show: (x) => n(x) }],
  build({ scene, calm }) {
    const mat = lit(), k = new Kit(), P = (x, z = 0) => new T.Vector3(x * S, f(x) * H, z), seg = (a, b, z) => new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => P(a + ((b - a) * i) / 24, z)));
    // ground, its front carries the sign chart
    k.add(box(9, 0.22, Z * 2), "#9cc37a", [0, GR - 0.11, 0]).add(box(8.9, 1.3, Z * 2 - 0.1), "#a98f6d", [0, GR - 0.85, 0]);
    for (const [a, b, c] of [[-END, -C, UP], [-C, C, DOWN], [C, END, UP]]) for (const z of [-0.3, 0.3]) k.add(new T.TubeGeometry(seg(a, b, z), 40, 0.062, 7), c);
    for (let x = -END; x <= END + 0.01; x += 0.34 / Math.hypot(S, df(x) * H)) k.add(box(0.08, 0.05, 0.72), "#fff6e2", [x * S, f(x) * H - 0.07, 0], [0, 0, Math.atan((df(x) * H) / S)]);
    for (const x of [-3.5, -2.75, -2, -1.25, -0.5, 0.25, 1, 2, 3, 3.6]) { const y = f(x) * H - 0.1, l = y - GR; if (l < 0.15) continue; for (const z of [-0.3, 0.3]) k.add(box(0.075, l, 0.075), "#e9edeb", [x * S, GR + l / 2, z]); for (let q = GR + 0.9; q < y - 0.3; q += 1.1) k.add(box(0.06, 0.06, 0.6), "#e9edeb", [x * S, q, 0]); }
    for (const [x, z, s] of [[-4.1, -0.85, 1], [-1.2, -0.95, 1.15], [0.1, -0.9, 0.85], [2.75, -0.95, 1.05], [4.1, 0.55, 0.75]]) k.add(cyl(0.05, 0.07, 0.4, 6), "#b98249", [x, GR + 0.18, z]).add(cone(0.3 * s, 0.95 * s, 7), "#5d9a5b", [x, GR + 0.35 + 0.47 * s, z]);
    scene.add(k.mesh(mat));
    // the tiles of the sign chart
    const W = C * S, e = 0.36, tile = (x1, x2, sign) => {
      const m = lit(), g = new Kit().add(box(x2 - x1 - 0.08, 0.98, 0.16), sign > 0 ? UP : sign < 0 ? DOWN : FLAT), ink = sign ? "#fff8e8" : "#0f3b47";
      if (sign) { g.add(box(0.56, 0.14, 0.1), ink, [0, 0, 0.12]); if (sign > 0) g.add(box(0.14, 0.56, 0.1), ink, [0, 0, 0.121]); } else g.add(new T.TorusGeometry(0.2, 0.06, 6, 20), ink, [0, 0, 0.1], [0, 0, 0], [0.8, 1.15, 1]);
      const q = g.mesh(m); q.position.set((x1 + x2) / 2, GR - 0.84, Z); scene.add(q); return { q, m, on: 0 };
    };
    const tiles = [tile(-4.4, -W - e, 1), tile(-W - e, -W + e, 0), tile(-W + e, W - e, -1), tile(W - e, W + e, 0), tile(W + e, 4.4, 1)], where = (x) => (x < -C ? 0 : x === -C ? 1 : x < C ? 2 : x === C ? 3 : 4);
    // car, tangent and the mark above the chart
    const car = new Kit().add(box(0.86, 0.26, 0.5), "#1f6f8b", [0, 0.24, 0]).add(box(0.16, 0.3, 0.5), "#1f6f8b", [-0.36, 0.46, 0]).add(box(0.88, 0.07, 0.52), "#fff6e2", [0, 0.2, 0]).add(box(0.14, 0.16, 0.46), "#175870", [0.38, 0.42, 0]);
    for (const x of [-0.27, 0.27]) for (const z of [-0.3, 0.3]) car.add(cyl(0.1, 0.1, 0.07, 10), "#0f3b47", [x, 0.1, z], [Math.PI / 2, 0, 0]);
    for (const [x, z, c] of [[-0.12, 0.12, "#ea7f2c"], [-0.12, -0.12, "#35a06a"], [0.16, 0.12, "#fff6e2"], [0.16, -0.12, "#c8573c"]]) car.add(box(0.16, 0.2, 0.17), c, [x, 0.44, z]).add(ball(0.095, 1), "#f0c49a", [x, 0.63, z]);
    const cart = car.mesh(mat); scene.add(cart);
    const tan = new Kit().add(box(2.9, 0.1, 0.1), FLAT).add(ball(0.13, 2), "#0f3b47", [0, 0, 0.03]).mesh(mat); scene.add(tan);
    const mark = new Kit().add(cone(0.17, 0.34, 4), FLAT, [0, 0, 0], [Math.PI, Math.PI / 4, 0]).mesh(mat); scene.add(mark);
    let x = -3.5;
    // free place for the number beside the car, never on the track
    const near = (x) => { const a = x * S, y = f(x) * H; return x < -3.2 ? [a + 1.9, y - 0.3, 0] : x < -C ? [a, Math.max(y + 1.2, 2.75), 0] : x < C ? [a + Math.max(0, Math.min((x + C) * 1.8, 0.9, 0.9 - x * 0.45)), y + 1.2, 0] : [a - Math.min(1.25, (x - C) * 0.9), y + 1.35 - 0.2 * Math.min(1, x - C), 0]; };
    return {
      labels: [
        { at: () => near(x), text: (v) => "f'(x) = " + n(df(v.x)) },
        { at: [-W - 0.25, GR - 1.78, Z], text: "x = −2" }, { at: [W + 0.25, GR - 1.78, Z], text: "x = 2" }, { at: [0, GR - 1.78, Z], text: "sign of f'" },
      ],
      say: (v) => { const a = v.x, b = "f(x) = x³ − 12x. "; return a === -C ? `<b>f has a relative maximum at x = −2 because f'(x) changes from positive to negative there.</b> The tangent is horizontal, f'(−2) = ${n(df(a))}.` : a === C ? `<b>f has a relative minimum at x = 2 because f'(x) changes from negative to positive there.</b> The tangent is horizontal, f'(2) = ${n(df(a))}.` : df(a) > 0 ? `${b}The tangent goes up, f'(x) is positive. So <b>f is increasing</b> for ${a < 0 ? "x < −2" : "x > 2"}.` : `${b}The tangent goes down, f'(x) is negative. So <b>f is decreasing</b> for −2 < x < 2.`; },
      update(t, dt, v) {
        x += (v.x - x) * (calm ? 1 : Math.min(1, dt * 6)); if (Math.abs(v.x - x) < 0.003) x = v.x; const a = Math.atan((df(x) * H) / S), i = where(v.x);
        cart.position.set(x * S, f(x) * H, 0); cart.rotation.z = a; tan.position.set(x * S, f(x) * H, 0.5); tan.rotation.z = a; mark.position.set(x * S, GR + 0.2, Z - 0.12);
        tiles.forEach((o, j) => { o.on += ((i === j ? 1 : 0) - o.on) * (calm ? 1 : Math.min(1, dt * 8)); o.q.position.z = Z + o.on * 0.24; o.m.color.setScalar(0.62 + o.on * 0.5); });
      },
    };
  },
};
