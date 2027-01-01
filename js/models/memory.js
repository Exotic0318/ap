// The multistore model as a marble machine: a tray, a small bowl, a big cabinet. What is not moved on falls down and is lost.
import { T, Kit, box, cyl, ball, lit } from "../kit.js";
const R = 0.17, NEW = 12, FEW = 5, OLD = 9, BACK = 3, DARK = "#0f3b47", WOOD = "#b98249", WOOD2 = "#8f5f3b";
// sensory tray, short term bowl, long term cabinet: middle and height of the floor
const SX = -2.75, SY = 3.35, BX = 0.15, BY = 2.05, LX = 2.95, LY = 0.1, CELL = 0.46, COLS = 5, ROWS = 4, TROUGH = [-3.95, 0.24, 1.55];
const inTray = (i) => [SX + ((i % 4) - 1.5) * 0.42, SY + R, (Math.floor(i / 4) - 1) * 0.38];
const inBowl = (i) => (i === 0 ? [BX, BY + 0.5, 0] : [BX + Math.cos(i * 1.5708 + 0.785) * 0.3, BY + 0.28, Math.sin(i * 1.5708 + 0.785) * 0.3]);
const inCab = (i) => [LX + ((i % COLS) - 2) * CELL, LY + 0.1 + Math.floor(i / COLS) * CELL + R + 0.02, 0.28];
const inTrough = (i) => [TROUGH[0] + 0.3 + i * 0.37, TROUGH[1] + R * 0.6, TROUGH[2]];
const GATE1 = [SX + 1.1, SY + R, 0], RIM = [BX - 0.74, BY + 0.66, 0], GATE2 = [BX + 0.76, BY + 0.6, 0], HATCH = [LX - 0.95, LY + 2.32, 0.28];
// the glass tube of retrieval
const ARC = [[LX + 0.6, 1.9, -0.15], [LX + 0.62, 3, -0.2], [LX - 0.1, 4.25, -0.25], [LX - 1.5, 4.55, -0.25], [BX + 0.12, 4, -0.15], [BX, 3.1, 0]].map((p) => new T.Vector3(...p));

export default {
  title: "The memory machine", alt: "A marble machine with three stores: a tray for sensory memory, a small bowl for short term memory and a big cabinet for long term memory. Lost marbles lie in a trough in front.",
  view: { at: [0, 2.2, 0], size: 6.5, w: 8.7, h: 6.4, yaw: 0.08, pitch: 0.34, turn: 0.8 },
  controls: [{ id: "k", label: "What happens to the information", options: [["none", "No attention"], ["attn", "Attention"], ["enc", "Encoding"], ["ret", "Retrieval"]], value: "none" }],
  build({ scene, calm }) {
    const mat = lit(), k = new Kit();
    k.add(box(9, 0.16, 4), "#9cc37a", [0, -0.08, 0.1]).add(box(9, 0.34, 4), "#a98f6d", [0, -0.33, 0.1]);
    // tower of the tray
    for (const x of [-0.95, 0.95]) for (const z of [-0.5, 0.5]) k.add(box(0.14, SY - 0.1, 0.14), WOOD2, [SX + x, (SY - 0.1) / 2, z]); for (const y of [0.9, 2.1]) for (const z of [-0.5, 0.5]) k.add(box(1.8, 0.1, 0.09), WOOD, [SX, y, z]);
    for (const s of [-1, 1]) k.add(box(1.98, 0.08, 0.07), WOOD, [SX, 1.5, -0.5 - s * 0.012], [0, 0, s * 0.56]);
    k.add(box(2.16, 0.1, 1.3), "#2f93a8", [SX, SY - 0.05, 0]).add(box(2.16, 0.42, 0.08), "#3aa7bd", [SX, SY + 0.17, -0.61]).add(box(0.08, 0.42, 1.14), "#3aa7bd", [SX - 1.04, SY + 0.17, 0]); for (const s of [-1, 1]) k.add(box(0.08, 0.42, 0.34), "#3aa7bd", [SX + 1.04, SY + 0.17, s * 0.4]);
    // pillar of the bowl
    k.add(cyl(0.34, 0.46, BY - 0.15, 12), "#f2e6c9", [BX, (BY - 0.15) / 2, 0]).add(cyl(0.6, 0.66, 0.16, 12), WOOD2, [BX, 0.08, 0]).add(cyl(0.52, 0.36, 0.14, 12), WOOD2, [BX, BY - 0.16, 0]);
    // two slides
    const slide = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - R - 0.03, a[2] + (b[2] - a[2]) / 2], ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); k.add(box(l, 0.06, 0.46), WOOD, m, [0, ry, r]); for (const s of [-1, 1]) k.add(box(l, 0.16, 0.05), WOOD2, [m[0] - Math.sin(ry) * -s * 0.24, m[1] + 0.07, m[2] + s * 0.24], [0, ry, r]); };
    slide([GATE1[0] + 0.02, GATE1[1], 0], RIM); slide(GATE2, HATCH);
    // cabinet: back, sides, roof, a wall for each place
    const cw = COLS * CELL, ch = ROWS * CELL, cy = LY + 0.1; k.add(box(cw + 0.3, 0.1, 0.9), WOOD2, [LX, LY + 0.03, 0.05]).add(box(cw + 0.2, ch + 0.1, 0.1), "#22606f", [LX, cy + ch / 2, -0.33]); for (const s of [-1, 1]) k.add(box(0.1, ch + 0.06, 0.82), WOOD, [LX + s * (cw / 2 + 0.05), cy + ch / 2, 0.08]);
    for (let r = 1; r <= ROWS; r++) k.add(box(cw + (r === ROWS ? 0.3 : 0), 0.05, r === ROWS ? 0.9 : 0.72), r === ROWS ? WOOD2 : WOOD, [LX, cy + r * CELL - 0.01, 0.05]); for (let c = 1; c < COLS; c++) k.add(box(0.045, ch - 0.06, 0.7), WOOD, [LX + (c - COLS / 2) * CELL, cy + ch / 2 - 0.02, 0.045]);
    k.add(cyl(0.26, 0.2, 0.2, 12, true), DARK, [LX + 0.6, 2.05, -0.15]);
    // trough for what is lost
    const tl = 5.1, tx = TROUGH[0] + tl / 2 - 0.05; k.add(box(tl, 0.1, 0.62), "#c9bda7", [tx, 0.05, TROUGH[2]]).add(box(tl, 0.34, 0.07), "#d9cfbd", [tx, 0.17, TROUGH[2] + 0.31]).add(box(tl, 0.34, 0.07), "#d9cfbd", [tx, 0.17, TROUGH[2] - 0.31]); for (const s of [-1, 1]) k.add(box(0.07, 0.34, 0.55), "#d9cfbd", [tx + s * (tl / 2 - 0.035), 0.17, TROUGH[2]]);
    scene.add(k.mesh(mat));
    // parts that move: the front of the tray, the two gates, the bowl
    const part = (kit, p) => { const g = new T.Group(); g.position.set(...p); g.add(kit.mesh(mat)); scene.add(g); return g; };
    const flap = part(new Kit().add(box(2.0, 0.42, 0.08), "#ffc53d", [0, 0.21, 0]), [SX, SY - 0.04, 0.61]), g1 = part(new Kit().add(box(0.1, 0.5, 0.42), "#ffc53d", [0, 0.25, 0]), [SX + 1.04, SY, 0]);
    const g2 = part(new Kit().add(box(0.08, 0.44, 0.44), "#ffc53d", [0, 0.22, 0]), [BX + 0.8, BY + 0.4, 0]);
    const cup = new T.LatheGeometry([[0, 0.06], [0.42, 0.08], [0.62, 0.18], [0.72, 0.36], [0.79, 0.36], [0.69, 0.12], [0.4, -0.06], [0, -0.06]].reverse().map(([a, b]) => new T.Vector2(a, b)), 20), bowl = part(new Kit().add(cup, "#2f93a8"), [BX, BY + 0.02, 0]); bowl.children[0].material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    const curve = new T.CatmullRomCurve3(ARC), glass = new T.Mesh(new T.TubeGeometry(curve, 44, 0.24, 10), new T.MeshLambertMaterial({ color: "#8fd6e2", transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); scene.add(glass);
    const rings = new Kit(); for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) { const p = curve.getPointAt(u), q = curve.getTangentAt(u), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), q)); rings.add(new T.TorusGeometry(0.25, 0.035, 5, 14), WOOD2, [p.x, p.y, p.z], [e.x, e.y, e.z]); } rings.add(box(0.1, 4.35, 0.1), WOOD2, [LX - 1.5, 2.17, -0.62]); scene.add(rings.mesh(mat));
    // marbles
    const big = ball(R, 2), mk = (c) => { const m = new T.InstancedMesh(big, new T.MeshLambertMaterial({ color: c }), NEW); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; }, fresh = mk("#ffc53d"), old = mk("#e0604a"); old.count = OLD;
    // the way of each marble: a list of [point, seconds, kind]. kind: roll, fall, wait, tube
    const way = (o, i, v) => {
      if (o) { const home = inCab(i); if (v !== "ret" || i >= BACK) return [[home, 0]]; const j = BACK - 1 - i; return [[home, 0], [home, 0.15 + i * 0.28, "wait"], [[home[0], home[1], 0.62], 0.2, "roll"], [[ARC[0].x, ARC[0].y, 0.62], 0.35, "roll"], [ARC[0].toArray(), 0.15, "roll"], [ARC[5].toArray(), 1, "tube"], [inBowl(j), 0.2, "fall"]]; }
      const a = inTray(i), high = [a[0], a[1] + 2.1, a[2]], w = [[high, 0], [a, 0.34 + (i % 4) * 0.05 + Math.floor(i / 4) * 0.06, "fall"]]; if (v === "ret") return w.slice(0, 0);
      const n = i - (NEW - FEW), seen = v !== "none" && [3, 7, 11, 2, 6].indexOf(i), lost = (slot, from) => [[[from[0], from[1] + 0.02, from[2] + 0.5], 0.14, "roll"], [inTrough(slot), 0.42, "fall"]];
      if (seen === false || seen < 0) return [...w, [a, 0.45 + (2 - Math.floor(i / 4)) * 0.1 + (i % 4) * 0.03, "wait"], [[a[0], a[1], 0.72], 0.2, "roll"], [inTrough(v === "none" ? i : [0, 1, 4, 5, 8, 9, 10].indexOf(i)), 0.44, "fall"]];
      const b = inBowl(seen), c = inCab(OLD + seen); w.push([a, 0.4 + seen * 0.16, "wait"], [GATE1, 0.16, "roll"], [RIM, 0.42, "roll"], [b, 0.2, "fall"]);
      if (v === "attn") w.push([b, 1.5 - seen * 0.1, "wait"], ...lost(NEW - FEW + seen, b));
      else w.push([b, 0.5, "wait"], [GATE2, 0.2, "roll"], [HATCH, 0.42, "roll"], [[c[0], HATCH[1], 0.66], 0.2, "roll"], [[c[0], c[1], 0.66], 0.2, "fall"], [c, 0.14, "roll"]);
      return w;
    };
    const P = new T.Vector3(), O = new T.Object3D(), where = (w, s) => { let p = w[0][0]; for (let i = 1; i < w.length; i++) { const [q, d, kind] = w[i]; if (s >= d) { s -= d; p = q; continue; } const f = d ? s / d : 1; if (kind === "wait") return P.set(...p); if (kind === "tube") return curve.getPointAt(f, P); return P.set(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * (kind === "fall" ? f * f : f), p[2] + (q[2] - p[2]) * f); } return P.set(...p); };
    let was = null, clock = 0, ways = [], dur = 0, open = { flap: 0, g1: 0, g2: 0, tip: 0 };
    const put = (m, list, s) => { list.forEach((w, i) => { if (w.length) { O.position.copy(where(w, s)); O.scale.setScalar(1); } else O.scale.setScalar(0.0001); O.rotation.set(0, 0, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; };
    return {
      labels: [
        { at: [SX - 0.2, 4.85, 0], text: "Sensory memory" }, { at: [BX - 0.7, 1.25, 0.5], text: "Short-term memory" }, { at: [LX - 0.1, -0.35, 1.6], text: "Long-term memory" },
        { at: [-0.95, 3.85, 0], text: "Attention", show: (v) => v.k === "attn" || v.k === "enc" }, { at: [1.75, 3.15, 0], text: "Encoding", show: (v) => v.k === "enc" }, { at: [LX - 1.5, 5.1, 0], text: "Retrieval", show: (v) => v.k === "ret" }, { at: [-2.6, -0.35, 2], text: "Lost", show: (v) => v.k !== "ret" },
      ],
      say: (v) => ({
        none: "Everything lands in <b>sensory memory</b> first. Without attention it goes no further and is lost.",
        attn: "<b>Attention</b> moves information to short-term memory. It holds only a few items for a short time, so without encoding they are lost too.",
        enc: "<b>Encoding</b> moves information from short-term to long-term memory. There it is stored and stays over time.",
        ret: "<b>Retrieval</b> brings information back from long-term to short-term memory when you need it.",
      })[v.k],
      update(t, dt, v) {
        if (v.k !== was) { was = v.k; clock = 0; ways = [Array.from({ length: NEW }, (_, i) => way(0, i, v.k)), Array.from({ length: OLD }, (_, i) => way(1, i, v.k))]; dur = Math.max(...ways.flat().map((w) => w.reduce((a, x) => a + x[1], 0))); }
        clock = calm ? dur + 1 : Math.min(dur + 1, clock + dt); put(fresh, ways[0], clock); put(old, ways[1], clock);
        const e = calm ? 1 : Math.min(1, dt * 9), to = { flap: was !== "ret" && clock > 0.72 ? 1 : 0, g1: (was === "attn" || was === "enc") && clock > 0.6 ? 1 : 0, g2: was === "enc" && clock > 1.5 ? 1 : 0, tip: was === "attn" && clock > 2.9 && clock < dur + 0.5 ? 1 : 0 };
        for (const n in open) open[n] += (to[n] - open[n]) * e;
        flap.rotation.x = open.flap * 2.2; g1.position.y = SY + open.g1 * 0.55; g2.position.y = BY + 0.4 + open.g2 * 0.5; bowl.rotation.x = open.tip * 0.5;
      },
    };
  },
};
