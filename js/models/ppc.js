// The island makes bikes and computers. Workers change jobs, the point runs along the PPC and every step costs more.
import { T, Kit, box, cyl, ball, dome, lit, glowing, ease } from "../kit.js";
const clamp = (x) => Math.max(0, Math.min(1, x)), STEP = 10, MAX = 40;
// the curve goes through every row of the table in the lesson: 0 100, 10 90, 20 70, 30 40, 40 0
const pcs = (b) => 100 - b / 2 - (b * b) / 20, cost = (b) => pcs(b) - pcs(b + STEP);
const ink = "#0f3b47", orange = "#ea7f2c", green = "#35a06a", blue = "#2f8fa3", wood = "#b98249";
// a word that is painted on the board
function word(s, h, color = ink) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), font = `700 64px ${getComputedStyle(document.body).fontFamily}`; g.font = font; c.width = Math.ceil(g.measureText(s).width) + 12; c.height = 84; g.font = font; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, c.width / 2, 45);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry((h * c.width) / c.height, h), new T.MeshBasicMaterial({ map, transparent: true }));
}
// board: bikes run to the right, computers up
const X0 = -1.5, Y0 = 1.3, W = 3.3, H = 3.3, Z = -1.3, px = (b) => X0 + (b / MAX) * W, py = (c) => Y0 + (c / 100) * H;
export default {
  title: "Move the workers", alt: "An island with a pile of bikes, a pile of computers and a board with a bowed out PPC. When workers move to the bikes, bikes rise, computers fall and the point runs along the curve.",
  view: { at: [0, 1.98, 0], size: 6, w: 8.9, h: 6.5, yaw: 0.2, pitch: 0.2, turn: 0.9 },
  controls: [{ id: "x", label: "Bikes", min: 0, max: MAX, step: STEP, value: 10, show: (b) => `${b} bikes, ${pcs(b)} computers` }],
  build({ scene }) {
    const mat = lit(), k = new Kit();
    k.add(box(8.8, 0.3, 4.1), "#9cc37a", [0, -0.15, -0.1]).add(box(8.8, 0.45, 4.1), "#a98f6d", [0, -0.525, -0.1]).add(box(8.2, 0.05, 0.95), "#f3dfae", [0, 0.02, 1.35]);
    // the board on two legs
    for (const x of [-1.8, 1.8]) k.add(box(0.16, 1.4, 0.16), wood, [x, 0.6, Z - 0.16]);
    k.add(box(4.4, 4.5, 0.12), wood, [0, 2.9, Z - 0.1]).add(box(4.16, 4.26, 0.12), "#fbf6ea", [0, 2.9, Z - 0.06]);
    k.add(box(0.06, H + 0.25, 0.05), ink, [X0, Y0 + H / 2 + 0.1, Z + 0.02]).add(box(W + 0.28, 0.06, 0.05), ink, [X0 + W / 2 + 0.11, Y0, Z + 0.02]);
    for (let b = STEP; b <= MAX; b += STEP) k.add(box(0.035, 0.14, 0.04), ink, [px(b), Y0, Z + 0.02]);
    // the curve itself, a real tube through the real numbers
    const pts = []; for (let i = 0; i <= 24; i++) pts.push(new T.Vector3(px((i / 24) * MAX), py(pcs((i / 24) * MAX)), Z + 0.07)); k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.055, 6), blue);
    // a shelf for 4 x 10 bikes and a shelf for 10 x 10 computers
    const BX = -3.3, CX = 3.3, BZ = -0.35, BH = 0.8, CH = 0.66, rack = (x, n, h, top) => { for (let i = 0; i < n; i++) k.add(box(1.72, 0.07, 0.8), wood, [x, 0.12 + i * h, BZ]); for (const a of [-0.88, 0.88]) for (const z of [-0.36, 0.36]) k.add(box(0.08, top, 0.08), "#8f5f3b", [x + a, top / 2, BZ + z]); k.add(box(1.84, 0.07, 0.8), wood, [x, top, BZ]); };
    rack(BX, 4, BH, 3.42); for (let i = 0; i < 4; i++) k.add(box(1.68, 0.2, 0.05), "#8f5f3b", [BX, 0.11 + i * BH, BZ + 0.42]); rack(CX, 5, CH, 3.42);
    scene.add(k.mesh(mat));
    const put = (m, x, y) => { m.position.set(x, y, Z + 0.03); scene.add(m); };
    const up = word("Computers", 0.36); up.rotation.z = Math.PI / 2; put(up, X0 - 0.27, Y0 + H / 2); put(word("Bikes", 0.36), X0 + W / 2, Y0 - 0.3); put(word("PPC", 0.34, "#17616f"), px(15), py(56));
    // the steps: green is what you get, orange is what you give up
    const steps = []; for (let b = 0; b < MAX; b += STEP) { const c = cost(b), o = new T.Mesh(box(0.15, (c / 100) * H, 0.08), glowing(orange)), g = new T.Mesh(box(W / 4, 0.07, 0.06), glowing(green)); o.position.set(px(b + STEP), py(pcs(b) - c / 2), Z + 0.1); g.position.set(px(b + STEP / 2), py(pcs(b)), Z + 0.08); o.material.transparent = g.material.transparent = true; scene.add(o, g); steps.push({ o, g, b, c, a: 0 }); }
    const dot = new T.Mesh(ball(0.17, 2), new T.MeshLambertMaterial({ color: "#ffc53d" })); dot.castShadow = true; scene.add(dot);
    // one bike stands for 10 bikes, one computer for 10 computers
    const B = new Kit(), red = "#dd4a3c", bar = (x1, y1, x2, y2, c = red, t = 0.06) => B.add(box(Math.hypot(x2 - x1, y2 - y1) + 0.02, t, t), c, [(x1 + x2) / 2, (y1 + y2) / 2, 0], [0, 0, Math.atan2(y2 - y1, x2 - x1)]);
    for (const x of [-0.44, 0.44]) { B.add(new T.TorusGeometry(0.22, 0.035, 5, 16), ink, [x, 0.26, 0]).add(cyl(0.045, 0.045, 0.1, 8), "#d9cfbd", [x, 0.26, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) B.add(box(0.42, 0.012, 0.012), "#d9cfbd", [x, 0.26, 0], [0, 0, (i * Math.PI) / 3]); }
    bar(-0.44, 0.26, -0.15, 0.53); bar(-0.15, 0.5, 0.3, 0.52); bar(-0.04, 0.24, 0.31, 0.5); bar(-0.44, 0.26, -0.04, 0.24); bar(-0.04, 0.24, -0.17, 0.58); bar(0.44, 0.26, 0.29, 0.63); B.add(box(0.24, 0.05, 0.12), ink, [-0.18, 0.61, 0]).add(box(0.05, 0.05, 0.34), ink, [0.27, 0.64, 0]).add(cyl(0.07, 0.07, 0.08, 8), "#ffc53d", [-0.04, 0.24, 0], [Math.PI / 2, 0, 0]);
    const bikes = new T.InstancedMesh(B.geometry(), mat, MAX / STEP), C = new Kit().add(box(0.72, 0.43, 0.1), "#f4f1e8", [0, 0.34, -0.04]).add(box(0.62, 0.34, 0.02), "#123f4c", [0, 0.345, 0.02]).add(box(0.12, 0.14, 0.1), "#c9c3b4", [0, 0.1, -0.05]).add(box(0.62, 0.05, 0.3), "#d9d3c4", [0, 0.025, 0.12]), pc = new T.InstancedMesh(C.geometry(), mat, 10);
    const ten = word("x 10", 0.23, "#ffffff"), tens = new T.InstancedMesh(ten.geometry, ten.material, 14);
    const P = new Kit().add(cyl(0.1, 0.15, 0.36, 8), blue, [0, 0.2, 0]).add(ball(0.11, 1), "#e8b48c", [0, 0.48, 0]).add(dome(0.125, 9), "#ffc53d", [0, 0.52, 0]), men = new T.InstancedMesh(P.geometry(), mat, 8);
    for (const m of [bikes, pc, men, tens]) { m.castShadow = m.receiveShadow = m !== tens; m.frustumCulled = false; scene.add(m); }
    const o = new T.Object3D(), tint = new T.Color(), white = new T.Color("#ffffff"), mark = new T.Color(1.25, 0.42, 0.06); for (let i = 0; i < 10; i++) pc.setColorAt(i, white);
    let b = 0;
    return {
      labels: [{ at: [-3.1, -0.38, 1.95], text: (v) => `${v.x} bikes` }, { at: [3.1, -0.38, 1.95], text: (v) => `${pcs(v.x)} computers` }, { at: (v) => [px(v.x + STEP) + 0.12, py(pcs(v.x)) + 0.62, Z + 0.1], text: (v) => `costs ${cost(v.x)}`, show: (v) => v.x < MAX }],
      say: (v) => { const c = cost(v.x); return v.x >= MAX ? `All workers make bikes. The steps cost ${steps.map((s) => s.c).join(", ")} computers. This is <b>increasing opportunity cost</b>, so the PPC is bowed out.` : `${v.x ? "" : "All workers make computers. "}The next ${STEP} bikes cost <b>${c} computers</b>, so one bike costs ${c / STEP}. ${v.x ? "More than the step before, because the workers who move now are better at computers." : "This is cheap, because the best bike makers move first."}`; },
      update(t, dt, v) {
        b += (v.x - b) * Math.min(1, dt * 4); if (Math.abs(v.x - b) < 0.02) b = v.x; const c = pcs(b); dot.position.set(px(b), py(c), Z + 0.16);
        for (const s of steps) { const next = s.b === v.x, goal = next ? 1 : s.b < v.x ? 0.6 : 0; s.a += (goal - s.a) * Math.min(1, dt * 6); s.o.material.opacity = s.g.material.opacity = s.a; s.o.visible = s.g.visible = s.a > 0.02; }
        const plate = (i, x, y, z, s) => { o.rotation.set(0, 0, 0); o.position.set(x, y, z); o.scale.setScalar(s + 0.0001); o.updateMatrix(); tens.setMatrixAt(i, o.matrix); };
        for (let i = 0; i < 4; i++) { const s = clamp(b / STEP - i), y = 0.16 + i * BH; o.rotation.set(0, 0, 0); o.position.set(BX, y + (1 - s) * 0.2, BZ + 0.08); o.scale.setScalar(s + 0.0001); o.updateMatrix(); bikes.setMatrixAt(i, o.matrix); plate(i, BX, 0.115 + i * BH, BZ + 0.455, s); }
        const lost = v.x < MAX ? pcs(v.x + STEP) : 100;
        for (let i = 0; i < 10; i++) { const s = clamp(c / 10 - i), x = CX + (i % 2 ? 0.41 : -0.41), y = 0.16 + Math.floor(i / 2) * CH; o.position.set(x, y + (1 - s) * 0.2, BZ + 0.1); o.scale.setScalar(s * 0.92 + 0.0001); o.updateMatrix(); pc.setMatrixAt(i, o.matrix); pc.setColorAt(i, tint.copy(i * 10 >= lost && i * 10 < pcs(v.x) ? mark : white)); plate(4 + i, x, y + 0.318, BZ + 0.135, s); }
        for (let i = 0; i < 8; i++) { const p = Math.floor(i / 2), m = clamp(b / STEP - p), e = ease(m), x1 = 2.5 + p * 0.45, x2 = -3.85 + p * 0.45; o.position.set(x1 + (x2 - x1) * e, 0.04 + Math.abs(Math.sin(m * Math.PI * 7)) * 0.1, 1.27 + (i % 2) * 0.42); o.rotation.set(0, -Math.sin(m * Math.PI) * 1.3, 0); o.scale.setScalar(1.15); o.updateMatrix(); men.setMatrixAt(i, o.matrix); }
        bikes.instanceMatrix.needsUpdate = tens.instanceMatrix.needsUpdate = pc.instanceMatrix.needsUpdate = men.instanceMatrix.needsUpdate = pc.instanceColor.needsUpdate = true;
      },
    };
  },
};
