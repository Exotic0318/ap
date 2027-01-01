// Related rates: the 13 ft ladder of the worked example. The bottom is pulled away at 2 ft/s, the top comes down faster and faster.
import { T, Kit, box, ball, cyl, cone, prism, lit } from "../kit.js";
const L = 13, DX = 2, S = 0.3, Y = (x) => Math.sqrt(L * L - x * x), DY = (x) => (-x * DX) / Y(x), LONG = 0.42;      // LONG: length of an arrow for 1 ft/s
const n = (x, d = 2) => String(+x.toFixed(d)).replace("-", "−"), len = (x) => LONG * Math.abs(x), eq = (x) => (Math.abs(x - +x.toFixed(2)) < 1e-9 ? "= " : "≈ ") + n(x); // ≈ when the number is rounded
export default {
  title: "Pull the ladder away", alt: "A ladder leans on the wall of a house and a worker pulls its bottom away with a rope. An arrow at the top shows how fast the top comes down, it gets longer and longer.",
  view: { at: [1.42, 1.9, 0], size: 6.5, w: 7.6, h: 6.55, yaw: 0.46, pitch: 0.17, turn: 1 },
  controls: [{ id: "x", label: "Bottom to wall, x", min: 0, max: 12.5, step: 0.5, value: 5, show: (x) => `${n(x)} ft` }],
  build({ scene }) {
    const mat = lit(), bright = new T.MeshBasicMaterial({ vertexColors: true }), k = new Kit(), H = 4.2, D = 2.5;
    k.add(box(7.9, 0.24, 3.6), "#9cc37a", [1.45, -0.12, 0]).add(box(7.9, 0.24, 3.6), "#a98f6d", [1.45, -0.36, 0]).add(box(5.38, 0.02, 1.15), "#e6d3a3", [2.71, 0.01, 0]);
    // the house, its right wall is the wall of the problem
    k.add(box(2, H, D), "#f2e6c9", [-1, H / 2, 0]).add(box(2.06, 0.3, D + 0.06), "#c9bda7", [-1, 0.15, 0]).add(prism(2.24, 0.95, D + 0.5), "#c8573c", [-1, H, 0]);
    for (const [x, y] of [[-1.45, 3.1], [-0.55, 3.1], [-0.55, 1.35]]) k.add(box(0.56, 0.72, 0.06), "#fffaf0", [x, y, D / 2 + 0.02]).add(box(0.42, 0.58, 0.06), "#5bb7cf", [x, y, D / 2 + 0.035]).add(box(0.05, 0.58, 0.06), "#fffaf0", [x, y, D / 2 + 0.045]).add(box(0.64, 0.08, 0.14), "#b98249", [x, y - 0.4, D / 2 + 0.06]);
    k.add(box(0.66, 1.5, 0.08), "#b98249", [-1.45, 0.75, D / 2 + 0.03]).add(box(0.52, 1.38, 0.08), "#16958f", [-1.45, 0.72, D / 2 + 0.045]).add(ball(0.045, 1), "#ffc53d", [-1.27, 0.72, D / 2 + 0.1]);
    // one mark for each foot, on the wall and on the ground
    for (let i = 0; i <= L; i++) { const w = i % 5 ? 0.16 : 0.34; k.add(box(0.02, 0.03, w), "#0f3b47", [0.008, i * S + (i ? 0 : 0.03), 0.62 - w / 2 + 0.17]).add(box(0.03, 0.02, w), "#0f3b47", [i * S, 0.014, 0.57 - w / 2]); }
    scene.add(k.mesh(mat));
    // the ladder turns around its bottom
    const lad = new T.Group(), a = new Kit(), R = 0.045; for (const z of [-0.26, 0.26]) a.add(box(L * S, 0.09, 0.07), "#ffc53d", [(-L * S) / 2, R, z]); for (let i = 1; i < L; i++) a.add(cyl(0.028, 0.028, 0.5, 6), "#d99a1e", [-i * S, R, 0], [Math.PI / 2, 0, 0]); lad.add(a.mesh(mat)); scene.add(lad);
    // pegs on the wall: where the top was after each second
    const pegs = []; for (let x = 0; x <= 12; x += DX) { const m = new Kit().add(ball(0.062, 1), "#e4573d").mesh(bright); m.position.set(0.03, Y(x) * S, -0.98); scene.add(m); const g = new Kit().add(ball(0.062, 1), "#2f7de0").mesh(bright); g.position.set(x * S, 0.05, -0.98); scene.add(g); pegs.push({ x, m, g }); }
    // arrows: a stick that stretches and a tip
    const arrow = (c) => { const g = new T.Group(), s = new Kit().add(cyl(0.07, 0.07, 1, 8), c, [0, 0.5, 0]).mesh(bright), tip = new Kit().add(cone(0.18, 0.3, 12), c, [0, 0.15, 0], [Math.PI, 0, 0]).mesh(bright); s.castShadow = tip.castShadow = false; g.add(s, tip); scene.add(g); return { g, set(l) { const t = Math.min(1, l / 0.36); tip.scale.setScalar(Math.max(0.001, t)); s.position.y = 0.26 * t; s.scale.y = Math.max(0.001, l - 0.26 * t); g.visible = l > 0.01; } }; };
    const down = arrow("#e4573d"), out = arrow("#2f7de0"); out.g.rotation.z = Math.PI / 2; out.set(len(DX));
    // the worker, walks backwards with the rope
    const man = new T.Group(), b = new Kit(); b.add(box(0.3, 0.44, 0.36), "#ea7f2c", [0, 0.74, 0]).add(ball(0.17, 2), "#e8b68c", [0, 1.13, 0]).add(cyl(0.18, 0.19, 0.1, 12), "#2b6fd0", [0, 1.24, 0]).add(cyl(0.1, 0.18, 0.07, 12), "#2b6fd0", [0, 1.32, 0]).add(box(0.16, 0.035, 0.24), "#2b6fd0", [-0.2, 1.21, 0]);
    for (const z of [-0.2, 0.2]) b.add(box(0.46, 0.1, 0.1), "#ea7f2c", [-0.26, 0.8, z * 0.95], [0, z * 1.3, 0.12]).add(ball(0.065, 1), "#e8b68c", [-0.5, 0.77, z * 0.5]); man.add(b.mesh(mat));
    const legs = [-0.1, 0.1].map((z) => { const p = new T.Group(); p.position.set(0, 0.54, z); p.add(new Kit().add(box(0.15, 0.5, 0.14), "#0f3b47", [0, -0.25, 0]).add(box(0.24, 0.08, 0.15), "#7a4a2a", [-0.04, -0.5, 0]).mesh(mat)); man.add(p); return p; }); man.rotation.z = -0.1; scene.add(man);
    const rope = new Kit().add(cyl(0.02, 0.02, 1, 6), "#fff6e2", [0, 0.5, 0]).mesh(mat), A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0); scene.add(rope);
    let x = 5, first = true;
    return {
      labels: [
        { at: () => [x * S / 2, -0.1, 1.15], text: (v) => `x = ${n(v.x)}`, show: (v) => v.x >= 1 },
        { at: () => [-0.3, Y(x) * S * 0.4, 1], text: (v) => `y ${eq(Y(v.x))}` },
        { at: () => [x * S * 0.36 + 0.72, Y(x) * S * 0.64 + 0.06, 0], text: `${L} ft`, show: (v) => v.x < 12 },
        { at: () => [2.02, Y(x) * S + 0.12 + len(DY(x)) / 2, 0], text: (v) => `dy/dt ${eq(DY(v.x))}` },
        { at: () => [x * S + 1.5 - Math.max(0, x - 9) * 0.18 + Math.max(0, 2 - x) * 0.2, 1.72, 0], text: `dx/dt = ${DX}` },
      ],
      say: (v) => { const y = n(Y(v.x)), d = (v.x !== 5 && eq(DY(v.x))[0] === "≈" ? "about " : "") + n(Math.abs(DY(v.x))); return v.x === 0 ? "The ladder stands straight up. <b>x dx/dt + y dy/dt = 0</b> with x = 0 gives <b>dy/dt = 0</b>."
        : v.x < 6 ? `x dx/dt + y dy/dt = 0, so dy/dt ${eq(Y(v.x))[0]} −⁠(${n(v.x)}·${DX})/${y}. The top slides <b>down at ${v.x === 5 ? "5/6 ≈ " : ""}${d} ft/s</b>.`
        : v.x < 9 ? `It is one second from dot to dot. Equal steps on the ground, bigger and bigger steps on the wall. The top slides <b>down at ${d} ft/s</b>.`
        : `The bottom still moves at ${DX} ft/s, but the top falls at <b>${d} ft/s</b>. dy/dt = −⁠(x/y)⁠·⁠dx/dt, so the lower the ladder, <b>the faster the top falls</b>.`; },
      update(t, dt, v) {
        if (first) { x = v.x; first = false; } const go = v.x - x; x += go * Math.min(1, dt * 7); if (Math.abs(v.x - x) < 0.003) x = v.x;
        const y = Y(x), px = x * S; lad.position.set(px, 0.02, 0); lad.rotation.z = -Math.atan2(y, x); lad.position.x += 0.02;
        down.g.position.set(0.2, y * S + 0.1, 0); down.set(len(DY(x))); out.g.position.set(px + 0.12 + len(DX), 0.1, 0.42); for (const p of pegs) p.m.visible = p.g.visible = p.x <= x + 0.01;
        man.position.set(px + 1.35, 0.02, 0); const w = Math.sin(x * 2.4) * Math.min(1, Math.abs(go) * 2) * 0.5; legs[0].rotation.z = 0.22 + w; legs[1].rotation.z = -0.1 - w;
        A.set(px + 0.03, 0.16, 0); B.set(px + 1.35 - 0.42, 0.84, 0); rope.position.copy(A); B.sub(A); rope.scale.y = B.length(); rope.quaternion.setFromUnitVectors(up, B.normalize());
      },
    };
  },
};
