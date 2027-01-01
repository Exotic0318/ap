// Monocular depth cues: one road seen with one eye. A girl walks away, each cue shows another sign of the distance.
import { T, Kit, box, cyl, cone, ball, lit, glowing, slab, prism, rand, isNight, isDusk } from "../kit.js";
const YEL = "#ffc53d", TALL = 1.25, ROAD = 0.78, END = -36, EYE = 9.05, NEAR = EYE + 0.3, LONG = 4.2; // EYE: z of the camera at the start view
const clamp = (x) => Math.max(0, Math.min(1, x)), deep = (x) => NEAR * Math.pow(LONG, x / 10), FRONT = 1.65, wide = (z) => 2.3 + (FRONT - z) * 0.345;
// the way around the house for interposition: first in front of it, then behind its corner
const WAY = [[0, 2.3, -1.7], [0.2, 1.55, -2.9], [0.3, 1.2, -3.6], [0.5, 1.2, -5.2], [0.7, 1.35, -6], [0.8, 1.72, -6.4], [1, 1.88, -7]];
const way = (u) => { const s = clamp(u), i = Math.max(0, WAY.findIndex((p) => p[0] >= s) - 1), [a, x, z] = WAY[i], [b, x2, z2] = WAY[i + 1], f = (s - a) / (b - a); return [x + (x2 - x) * f, z + (z2 - z) * f]; };
// how much smaller the image is: the depth along the line of sight, the camera looks a little down
const LOOK = 0.4, times = (x) => ((deep(x) + LOOK) / (NEAR + LOOK)).toFixed(1).replace(".0", "");
// for the road cues she stops earlier, so the far marks stay big enough to see
const road = (x) => NEAR * Math.pow(2.7, x / 10), two = (x) => EYE - road(x) < -3;
// list of parts [geometry maker, color, place, turn]; grow makes the same parts a little bigger for the yellow edge
const parts = (list, grow = 0) => { const k = new Kit(); for (const [g, c, p, r] of list(grow)) k.add(g, c, p, r || [0, 0, 0]); return k; };
const torso = (e) => [[cyl(0.13 + e, 0.25 + e, 0.5 + e * 2, 9), "#dd4a3c", [0, 0.62, 0]], [ball(0.2 + e, 2), "#f0c19a", [0, 1.03, 0]], [ball(0.215 + e, 2), "#5a3a26", [0, 1.07, 0.035]], [cyl(0.05 + e, 0.05 + e, 0.44 + e * 2, 6), "#dd4a3c", [-0.24, 0.63, 0], [0, 0, -0.35]], [cyl(0.05 + e, 0.05 + e, 0.44 + e * 2, 6), "#dd4a3c", [0.24, 0.63, 0], [0, 0, 0.35]]];
const leg = (e) => [[box(0.11 + e * 2, 0.4 + e * 2, 0.12 + e * 2), "#2c5d73", [0, -0.2, 0]]];
const house = (e) => [[box(2.1 + e * 2, 1.5 + e * 2, 1.8 + e * 2), "#f6ecd6", [0, 0.75, 0]], [prism(2.5 + e * 2.4, 1 + e * 2, 2.2 + e * 2.4), "#c8573c", [0, 1.5 - e, 0]]];
export default {
  title: "How one eye sees depth", alt: "A road with trees, a house, a girl and mountains. The girl walks away, and the chosen depth cue is marked in yellow.",
  view: { at: [0, 1.3, -2], size: 12, w: 4.4, h: 4, yaw: 0, pitch: 0.16, turn: 0.12 },
  controls: [
    { id: "k", label: "Depth cue", options: [["size", "Relative size"], ["inter", "Interposition"], ["line", "Linear perspective"], ["clear", "Relative clarity"], ["grain", "Texture gradient"]], value: "size" },
    { id: "x", label: "The girl walks away", min: 0, max: 10, step: 1, value: 5, show: (x) => (x < 3 ? "near" : x < 7 ? "far" : "very far") },
  ],
  build({ scene, calm }) {
    const mat = lit(), R = rand(7), fog = (scene.fog = new T.Fog("#cfe6ea", 500, 900));
    // the land gets wider with the distance, so it fills the picture
    const plan = [[-wide(FRONT), -FRONT], [wide(FRONT), -FRONT], [wide(END), -END], [-wide(END), -END]], flat = [-Math.PI / 2, 0, 0], g = new Kit();
    g.add(slab(plan, 0.1), "#9cc37a", [0, -0.1, 0], flat).add(slab(plan.map(([a, b]) => [a * 0.995, b + (b < 0 ? 0.02 : -0.02)]), 0.17), "#a98f6d", [0, -0.27, 0], flat);
    g.add(box(ROAD * 2, 0.03, FRONT - END), "#b3a48b", [0, 0.005, (FRONT + END) / 2]);
    const land = g.mesh(mat); land.castShadow = false; scene.add(land);
    // paving stones, all of the same real size
    const st = new Kit(), W = ROAD * 2 / 5, tile = new T.PlaneGeometry(W - 0.055, W - 0.055); for (let r = 0; r < Math.floor((FRONT - END) / W); r++) for (let i = 0; i < 5; i++) st.add(tile, ["#e6dcc8", "#dccfb7", "#efe7d6"][Math.floor(R() * 3)], [-ROAD + W * (i + 0.5), 0.034, FRONT - W * (r + 0.5)], flat);
    const stones = st.mesh(mat); stones.castShadow = false; scene.add(stones);
    // trees of one size in two rows, mountains, a second house far away
    const s = new Kit(), tree = (x, z) => s.add(cyl(0.11, 0.16, 0.9, 6), "#8f5f3b", [x, 0.45, z]).add(ball(0.68, 1), "#5f9a4e", [x, 1.45, z], [0, z, 0], [1, 1.1, 1]).add(ball(0.42, 1), "#74ad5c", [x + 0.28, 1.9, z + 0.12], [0, x, 0]);
    for (let z = -3.4; z > -32; z -= 7) { tree(-2.3, z); if (z < -9) tree(2.3, z); }
    for (const [x, z] of [[-5.6, -12], [-6.8, -17], [6.2, -15], [7.6, -22], [-9, -26]]) tree(x, z);
    for (const [x, z, r, h] of [[-9, -32.5, 4.4, 6.6], [-4.4, -33.5, 3.4, 4.9], [4.9, -33.4, 3.7, 5.6], [9.6, -32.6, 4, 7]]) s.add(cone(r, h, 6), "#7d9296", [x, h / 2 - 0.1, z], [0, x, 0], [1, 1, 0.6]).add(cone(r * 0.315, h * 0.315, 6), "#f7f5ee", [x, h * 0.853 - 0.1, z], [0, x, 0], [1, 1, 0.6]);
    s.add(box(2, 1.4, 1.8), "#efe0c0", [-5, 0.7, -21]).add(prism(2.4, 0.9, 2.2), "#b9503a", [-5, 1.4, -21]);
    for (let i = 0; i < 90; i++) { const z = 1.4 - R() * R() * 20, a = ROAD + 0.2 + R() * (wide(z) - ROAD - 0.45); s.add(cone(0.035, 0.1, 4), R() < 0.3 ? "#fff6df" : "#84ae63", [R() < 0.5 ? a : -a, 0.05, z]); }
    scene.add(s.mesh(mat));
    const H = [2.95, 0, -4.6], home = parts((e) => [...house(e), [box(0.42, 0.85, 0.05), "#8f5f3b", [-0.45, 0.43, 0.91]], [box(0.5, 0.45, 0.05), "#7fb9bd", [0.45, 0.88, 0.91]], [box(0.05, 0.45, 0.5), "#7fb9bd", [-1.06, 0.88, 0]], [box(0.26, 0.7, 0.26), "#d9cfbd", [0.6, 2.2, -0.35]]]).mesh(mat); home.position.set(...H); scene.add(home);
    // two girls of the same size: one stays, one walks
    const edge = glowing(YEL, { side: T.BackSide, fog: false }), girl = (rim) => { const o = new T.Group(), L = [-0.09, 0.09].map((x) => { const l = parts(leg).mesh(mat), q = new T.Group(); q.position.set(x, 0.4, 0); q.add(l); if (rim) { const e = parts(leg, 0.035).mesh(edge, false); q.add(e); rim.push(e); } o.add(q); return q; }); o.add(parts(torso).mesh(mat)); if (rim) { const e = parts(torso, 0.035).mesh(edge, false); o.add(e); rim.push(e); } scene.add(o); return { o, L }; };
    const rim = [], A = girl(), B = girl(rim), rimH = parts(house, 0.06).mesh(edge, false); rimH.position.set(...H); scene.add(rimH); A.o.position.set(-1.25, 0, EYE - NEAR);
    // yellow marks, as thick on the picture when they are far away
    const gold = glowing(YEL, { fog: false }), put = (k) => { const m = k.mesh(gold, false); scene.add(m); return m; };
    const ruler = () => put(new Kit().add(box(0.035, TALL, 0.035), YEL, [0, TALL / 2, 0]).add(box(0.2, 0.035, 0.035), YEL, [0, 0.02, 0]).add(box(0.2, 0.035, 0.035), YEL, [0, TALL, 0])), r1 = ruler(), r2 = ruler();
    const side = (q) => { const a = 0.006 * (EYE - FRONT), b = 0.006 * (EYE - END), y = 0.05, v = [q * ROAD - a, y, FRONT, q * ROAD + a, y, FRONT, q * ROAD + b, y, END, q * ROAD - a, y, FRONT, q * ROAD + b, y, END, q * ROAD - b, y, END], G = new T.BufferGeometry(); G.setAttribute("position", new T.Float32BufferAttribute(v, 3)); return G; }, rails = put(new Kit().add(side(-1), YEL).add(side(1), YEL));
    const bar = () => put(new Kit().add(box(ROAD * 2, 0.02, 0.09), YEL, [0, 0.06, 0])), b1 = bar(), b2 = bar();
    const F = W * 5, squares = [0, 1].map(() => { const o = new T.Group(); o.bars = [0, 1, 2, 3].map(() => { const m = new T.Mesh(box(1, 0.02, 1), gold); o.add(m); return m; }); scene.add(o); return o; });
    const square = (o, z) => { const d = (EYE - z) * 0.0065, [a, b, c, e] = o.bars; o.position.set(0, 0.05, z); a.position.z = -F / 2; b.position.z = F / 2; c.position.x = -F / 2; e.position.x = F / 2; a.scale.set(F + d, 1, d * 1.6); b.scale.copy(a.scale); c.scale.set(d, 1, F); e.scale.copy(c.scale); };
    let u = 0.5, gone = 0, px = 0, pz = 0; const on = (v, ...k) => k.includes(v.k), snap = (z) => FRONT - W * (Math.round((FRONT - z) / W - 0.5) + 0.5);
    const top = () => [B.o.position.x, TALL + 0.1 + 0.03 * (EYE - pz), pz];
    return {
      labels: [
        { at: [-1.25, TALL + 0.42, EYE - NEAR], text: (v) => (v.k === "size" ? "near" : "clear"), show: (v) => on(v, "size", "clear") && v.x > 0 },
        { at: top, text: (v) => (v.x ? `image ${times(v.x)} times smaller` : "same size"), show: (v) => on(v, "size") },
        { at: top, text: (v) => (v.x < 3 ? "clear" : v.x < 7 ? "less clear" : "hazy"), show: (v) => on(v, "clear") },
        { at: [-7, 4.2, -32], text: "hazy", show: (v) => on(v, "clear") && v.x < 3 },
        { at: () => (u < 0.5 ? top() : [H[0], 2.95, H[2]]), text: (v) => (v.x < 3 ? "covers the house" : "covers the girl"), show: (v) => on(v, "inter") && (v.x < 3 || v.x > 7) },
        { at: [0, 2.9, END], text: "the sides seem to meet", show: (v) => on(v, "line") },
        { at: [-1.35, 0.05, EYE - NEAR + 0.3], text: "wide", show: (v) => on(v, "line") },
        { at: [-1.5, 0.05, 0.7], text: "big stones", show: (v) => on(v, "grain") },
        { at: top, text: "fine and close together", show: (v) => on(v, "grain") && two(v.x) },
      ],
      say: (v) => ({
        size: v.x ? "Both girls are the <b>same size</b>. The smaller image is farther, so your brain sees distance." : "Two girls of the <b>same size</b>, at the same distance. Their images are equal. Move the slider.",
        inter: v.x < 3 ? "The girl <b>covers</b> a part of the house, so the girl is closer." : v.x > 7 ? "Now the house <b>covers</b> a part of the girl, so the house is closer." : "Nothing is covered now. Walk on until the house hides a part of her.",
        line: `The sides of the road are <b>parallel</b>, but they seem to meet far away. ${v.x < 2 ? "Move the slider." : "Both yellow bars have the same real width."}`,
        clear: v.x < 3 ? "Near objects look clear. The mountains are <b>hazy</b>, so they look far away." : "The farther she goes, the <b>hazier</b> she looks. Hazy objects look farther.",
        grain: !two(v.x) ? `The yellow square holds ${5 * 5} stones. They look <b>big</b> because they are near. Move the slider.` : `Each yellow square holds ${5 * 5} equal stones. With distance the details become <b>finer and closer together</b>.`,
      })[v.k],
      update(t, dt, v) {
        if (calm) dt = 9; // reduced motion: jump to the end
        const e = Math.min(1, dt * 5); u += (v.x / 10 - u) * e; gone += ((v.k === "clear" ? 1 : 0) - gone) * Math.min(1, dt * 3);
        const i = v.k === "inter", [x, z] = i ? way(u) : [v.k === "grain" ? 0 : 0.34, EYE - (on(v, "line", "grain") ? road : deep)(u * 10)], far = Math.hypot(x - px, z - pz); px = x; pz = z;
        B.o.position.set(x, 0, z); const step = Math.sin(z * 4.2 + x * 3) * Math.min(0.5, far * 9); B.L[0].rotation.x += (step - B.L[0].rotation.x) * 0.3; B.L[1].rotation.x = -B.L[0].rotation.x;
        rim.forEach((m) => (m.visible = i && u < 0.25)); rimH.visible = i && u > 0.75; A.o.visible = on(v, "size", "clear");
        const size = v.k === "size", d = (EYE - z) / NEAR; r1.visible = r2.visible = size; r1.position.set(-1.68, 0, EYE - NEAR); r2.position.set(x + 0.26 + 0.14 * d, 0, z); r2.scale.set(d, 1, d);
        const line = v.k === "line"; rails.visible = b1.visible = b2.visible = line; b1.position.z = EYE - NEAR + 0.3; b2.position.z = z + 0.3; b2.scale.z = d * 1.3;
        const gr = v.k === "grain"; squares.forEach((q, j) => (q.visible = gr && (!j || two(u * 10)))); if (gr) { square(squares[0], snap(0.75)); square(squares[1], snap(Math.min(-1, z + 1))); }
        // haze takes the colour of the air
        fog.color.set(isNight() ? (isDusk() ? "#7a5f8c" : "#5d8591") : "#d3e9ec"); fog.near = 9 + (1 - gone) * 500; fog.far = 46 + (1 - gone) * 900;
      },
    };
  },
};
