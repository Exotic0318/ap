// The visual cliff: a strong glass top, the pattern right under it on one side and far below on the other.
import { T, Kit, box, cyl, ball, lit, glowing } from "../kit.js";
const clamp = (x) => Math.max(0, Math.min(1, x)), Q = 0.3125, L = Q * 10, D = Q * 4, TOP = 2.3, UP = TOP - 0.07, LOW = 0.07, EDGE = 7, BIG = 1.22; // squares of one real size everywhere; EDGE: slider value at which the baby reaches the drop
const SLOPE = 2.5, stop = (x) => x >= EDGE, place = (s) => -2.16 + s * 1.61;
// eyes of the baby and the point straight down the line of sight on the shallow pattern: behind 0 there is only the drop
const eye = (x, a) => [x + BIG * (0.42 + 0.46 * Math.cos(a + 0.35)), TOP + 0.03 + BIG * (0.62 + 0.46 * Math.sin(a + 0.35))], ahead = ([x, y]) => x + (y - UP) / SLOPE, over = (x) => ahead(eye(place(clamp(x / EDGE)), 0.06)) > 0;
export default {
  title: "Would a baby cross?", alt: "A table with a glass top. Under the left half a checked pattern lies right under the glass, under the right half it lies far below. A baby crawls and stops at the edge, a parent waits at the other end.",
  view: { at: [0.38, 1.6, 0], size: 6.5, w: 7.7, h: 5, yaw: 0.24, pitch: 0.34, turn: 0.45 },
  controls: [{ id: "x", label: "Crawl to the parent", min: 0, max: 10, step: 1, value: 0, show: (x) => (x === 0 ? "start" : stop(x) ? "stops" : "crawls") }],
  build({ scene, calm }) {
    const mat = lit(), red = "#c8573c", light = "#fff3dc", wood = "#b98249", flat = [-Math.PI / 2, 0, 0], k = new Kit(), sq = new T.PlaneGeometry(Q, Q);
    k.add(box(8.1, 0.12, 3.5), "#e4d3b0", [0.42, -0.06, 0]).add(box(8.1, 0.14, 3.5), "#a98f6d", [0.42, -0.19, 0]);
    // the shallow side is a solid block, the deep side is open
    k.add(box(L, UP - 0.02, D * 2), "#efe3ca", [-L / 2, (UP - 0.02) / 2, 0]).add(box(L + 0.02, 0.1, D * 2 + 0.06), wood, [-L / 2, UP - 0.07, 0]).add(box(L + 0.02, 0.12, D * 2 + 0.06), wood, [-L / 2, 0.06, 0]);
    for (const z of [-1, 1]) k.add(box(0.14, UP, 0.14), wood, [L - 0.07, UP / 2, z * (D - 0.04)]).add(box(L - 0.14, 0.1, 0.07), wood, [L / 2 - 0.07, UP - 0.07, z * (D - 0.005)]);
    k.add(box(0.1, 0.1, D * 2 - 0.2), wood, [L - 0.07, UP - 0.07, 0]).add(box(L, 0.05, D * 2), "#efe3ca", [L / 2 + 0.005, 0.03, 0]);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const c = (i + j) % 2 ? red : light, z = -D + Q * (j + 0.5); k.add(sq, c, [-L + Q * (i + 0.5), UP, z], flat).add(sq, c, [Q * (i + 0.5) + 0.01, LOW, z], flat); if (i < 6) k.add(new T.PlaneGeometry(Q, (UP - LOW - 0.14) / 6), (i + j) % 2 ? light : red, [0.012, LOW + ((UP - LOW - 0.14) / 6) * (i + 0.5), z], [0, Math.PI / 2, 0]); }
    scene.add(k.mesh(mat));
    // the glass reaches over both sides
    const glass = new T.Mesh(box(L * 2 + 0.1, 0.05, D * 2 + 0.08), new T.MeshLambertMaterial({ color: "#bfe9f2", transparent: true, opacity: 0.3, depthWrite: false })); glass.position.y = TOP; scene.add(glass);
    const rim = new Kit(); for (const z of [-1, 1]) rim.add(box(L * 2 + 0.12, 0.055, 0.03), "#5bb7cf", [0, TOP, z * (D + 0.05)]); for (const x of [-1, 1]) rim.add(box(0.03, 0.055, D * 2 + 0.1), "#5bb7cf", [x * (L + 0.06), TOP, 0]); scene.add(rim.mesh(mat));
    const shine = new Kit(); for (const [x, w] of [[1.5, 0.22], [1.85, 0.08]]) shine.add(new T.PlaneGeometry(w, 2.3), "#ffffff", [x, TOP + 0.032, 0], [-Math.PI / 2, 0, -0.5]); const sh = shine.mesh(new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }), false); scene.add(sh);
    // the parent at the end of the deep side
    const skin = "#f0c19a", p = new Kit(), px = L + 0.62; for (const z of [-0.17, 0.17]) p.add(cyl(0.16, 0.13, 1.6, 8), "#3b5563", [px, 0.82, z]).add(box(0.42, 0.13, 0.2), "#0f3b47", [px - 0.08, 0.065, z]);
    p.add(cyl(0.3, 0.37, 1.25, 10), "#2f8fa3", [px - 0.13, 2.1, 0], [0, 0, 0.22]).add(cyl(0.1, 0.12, 0.22, 7), skin, [px - 0.3, 2.78, 0], [0, 0, 0.22]).add(ball(0.31, 2), skin, [px - 0.38, 3.1, 0]).add(ball(0.335, 2), "#4a3022", [px - 0.31, 3.17, 0]).add(ball(0.17, 1), "#4a3022", [px + 0.03, 3.28, 0]);
    for (const z of [-1, 1]) p.add(cyl(0.085, 0.1, 0.8, 7), "#2f8fa3", [px - 0.6, 2.53, z * 0.38], [0, 0, 2.1]).add(ball(0.11, 1), skin, [px - 0.99, 2.4, z * 0.38]).add(ball(0.035, 1), "#22333a", [px - 0.675, 3.14, z * 0.11]);
    p.add(box(0.03, 0.03, 0.13), "#b5523f", [px - 0.685, 2.99, 0]); scene.add(p.mesh(mat));
    // the baby: body, head and four limbs that turn
    const B = new T.Group(), suit = "#ffdf8a"; B.position.y = TOP + 0.03; B.scale.setScalar(BIG); scene.add(B);
    B.add(new Kit().add(ball(0.3, 2), suit, [0, 0.47, 0], [0, 0, 0.1], [1.45, 0.92, 0.95]).add(ball(0.29, 2), "#ffffff", [-0.3, 0.45, 0], [0, 0, 0], [0.95, 0.95, 1.06]).mesh(mat));
    const head = new T.Group(); head.position.set(0.42, 0.62, 0); B.add(head);
    const hk = new Kit().add(ball(0.3, 2), skin, [0.14, 0.14, 0]).add(ball(0.3, 2), "#8a5a34", [0.095, 0.185, 0]).add(ball(0.045, 1), "#e9a98a", [0.45, 0.1, 0]); for (const z of [-1, 1]) hk.add(ball(0.04, 1), "#22333a", [0.405, 0.18, z * 0.115]).add(ball(0.07, 1), skin, [0.12, 0.12, z * 0.3]).add(ball(0.055, 1), "#f0a58c", [0.36, 0.07, z * 0.17]); head.add(hk.mesh(mat));
    const limb = (x, z, arm) => { const g = new T.Group(); g.position.set(x, 0.42, z); g.add((arm ? new Kit().add(cyl(0.085, 0.07, 0.34, 7), suit, [0, -0.17, 0]).add(ball(0.085, 1), skin, [0.03, -0.345, 0], [0, 0, 0], [1.25, 0.75, 1]) : new Kit().add(cyl(0.11, 0.09, 0.32, 7), skin, [0.03, -0.17, 0], [0, 0, 0.2]).add(cyl(0.08, 0.06, 0.36, 7), skin, [-0.12, -0.335, 0], [0, 0, Math.PI / 2]).add(ball(0.075, 1), skin, [-0.34, -0.335, 0])).mesh(mat)); B.add(g); return g; };
    const arms = [limb(0.3, 0.2, 1), limb(0.3, -0.2, 1)], legs = [limb(-0.3, 0.19, 0), limb(-0.3, -0.19, 0)];
    // where the baby looks: a straight line from the eyes down to the pattern
    const gold = glowing("#ffc53d"), dots = new T.InstancedMesh(ball(0.042, 1), gold, 16), o = new T.Object3D(), spot = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 6, 24), gold); dots.frustumCulled = false; spot.rotation.x = Math.PI / 2; scene.add(dots, spot);
    const depth = new Kit().add(box(0.05, UP - LOW, 0.05), "#ffc53d", [0, (UP + LOW) / 2, 0]).add(box(0.28, 0.05, 0.05), "#ffc53d", [0, LOW + 0.03, 0]).add(box(0.28, 0.05, 0.05), "#ffc53d", [0, UP - 0.16, 0]).mesh(gold, false); depth.position.set(2.5, 0, D - 0.14); scene.add(depth);
    let s = 0, down = 0;
    return {
      labels: [{ at: [-1.75, 1.15, D + 0.05], text: "Shallow side" }, { at: [1.05, 0, D + 0.32], text: "Deep side" }, { at: [L + 0.3, 3.85, 0], text: "Parent" }, { at: [1.75, TOP + 0.4, -D], text: "Glass top" }],
      say: (v) => (v.x === 0 ? "The <b>strong glass top</b> covers both sides. Only the right side looks deep. Move the baby." : !over(v.x) ? "Here the pattern lies right under the glass. The yellow line shows where the baby looks." : !stop(v.x) ? "Now the baby looks over the edge. The same pattern lies far below, so this side looks deep." : "The baby <b>stops</b> at the drop. Most babies who can crawl refuse to cross. This tests <b>depth perception</b>."),
      update(t, dt, v) {
        if (calm) dt = 9; // reduced motion: jump to the end
        const e = Math.min(1, dt * 5), to = clamp(v.x / EDGE), old = s; s += (to - s) * Math.min(1, dt * 3.5); const back = clamp((v.x - EDGE) / 3); down += ((stop(v.x) ? 1 : 0) - down) * e;
        const x = place(s), w = s * 15, go = Math.min(1, Math.abs(s - old) / Math.max(dt, 0.001) * 6) * 0.3 + 0.16; B.position.x = x - back * 0.12 * down;
        arms[0].rotation.z = Math.sin(w) * go; arms[1].rotation.z = -Math.sin(w) * go; legs[0].rotation.z = -Math.sin(w) * go * 0.7; legs[1].rotation.z = Math.sin(w) * go * 0.7; head.rotation.z = 0.06 - down * 0.5;
        const [ex, ey] = eye(B.position.x, head.rotation.z), deep = ahead([ex, ey]) > 0, hy = deep ? LOW : UP, hx = ex + (ey - hy) / SLOPE, len = Math.hypot(hx - ex, ey - hy), n = Math.min(16, Math.floor(len / 0.2));
        for (let i = 0; i < 16; i++) { const f = (i + 0.6) / n; o.position.set(ex + (hx - ex) * f, ey + (hy - ey) * f, 0); o.scale.setScalar(i < n ? 1 : 0.0001); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); } dots.instanceMatrix.needsUpdate = true; spot.position.set(hx, hy + 0.03, 0); depth.visible = deep;
      },
    };
  },
};
