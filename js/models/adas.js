// The AD AS graph as a standing board. One curve slides, the ball is the equilibrium, three arrows give the answer for the exam.
import { T, Kit, box, cyl, cone, ball, lit, glowing, isNight } from "../kit.js";
const ink = "#0f3b47", coral = "#cf4636", blue = "#2767b8", gold = "#ffc53d", wood = "#b98249", up = "#ea7f2c", down = "#2f8fa3";
function word(s, h, color = ink) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), font = `700 64px ${getComputedStyle(document.body).fontFamily}`; g.font = font; c.width = Math.ceil(g.measureText(s).width) + 12; c.height = 84; g.font = font; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, c.width / 2, 45);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry((h * c.width) / c.height, h), new T.MeshBasicMaterial({ map, transparent: true }));
}
// board: middle of the graph (0, MY), all curves cross there at the start, slope 0.8 as in the lesson
const MY = 3.55, LEFT = -2.95, BOT = 1.8, TOP = 5.3, Z = -0.9, HALF = 1.66, SL = 0.8, MAX = 1.2;
const sizeOf = (v) => (v.x / 10) * MAX, shift = (v) => { const s = sizeOf(v) * (v.k.endsWith("r") ? 1 : -1); return v.k[0] === "a" ? [s, 0] : [0, s]; };
// AD: y = -SL (x - a), SRAS: y = SL (x - b), they cross at x = (a + b) / 2, y = SL (a - b) / 2
const eq = (a, b) => [(a + b) / 2, (SL * (a - b)) / 2];
export default {
  title: "Shift one curve", alt: "A board with the AD, SRAS and LRAS curves. One curve slides and the equilibrium ball moves. Three arrows show what happens to the price level, real GDP and unemployment.",
  view: { at: [0, 2.27, 0], size: 6, w: 8.3, h: 7.35, yaw: 0.14, pitch: 0.16, turn: 0.9 },
  controls: [{ id: "k", label: "Shift", options: [["ar", "AD right"], ["al", "AD left"], ["sr", "SRAS right"], ["sl", "SRAS left"]], value: "ar" }, { id: "x", label: "Size of the shift", min: 0, max: 10, step: 1, value: 7, show: (x) => (x === 0 ? "none" : x < 4 ? "small" : x < 8 ? "medium" : "large") }],
  build({ scene }) {
    const mat = lit(), k = new Kit();
    k.add(box(8, 0.3, 3.9), "#9cc37a", [0, -0.15, 0.1]).add(box(8, 0.45, 3.9), "#a98f6d", [0, -0.525, 0.1]);
    for (const x of [-3, 3]) k.add(box(0.2, 1.4, 0.2), wood, [x, 0.65, Z - 0.2]);
    k.add(box(7.5, 4.75, 0.12), wood, [0, 3.52, Z - 0.12]).add(box(7.24, 4.49, 0.12), "#fbf6ea", [0, 3.52, Z - 0.07]);
    k.add(box(0.07, TOP - BOT + 0.15, 0.05), ink, [LEFT, (TOP + BOT) / 2 + 0.06, Z + 0.02]).add(box(6.15, 0.07, 0.05), ink, [0.1, BOT, Z + 0.02]);
    k.add(box(0.13, TOP - BOT, 0.08), ink, [0, (TOP + BOT) / 2, Z + 0.05]);
    const stand = [-2.65, -0.2, 2.6]; for (const x of stand) k.add(cyl(0.62, 0.72, 0.18, 20), "#d9cfbd", [x, 0.09, 1.38]).add(cyl(0.46, 0.46, 0.06, 20), "#f4efe2", [x, 0.2, 1.38]);
    scene.add(k.mesh(mat));
    const put = (m, x, y, z = Z + 0.03) => { m.position.set(x, y, z); scene.add(m); return m; };
    put(word("Price level", 0.4), LEFT + 0.84, TOP + 0.26); put(word("Real GDP", 0.4), 2.75, BOT - 0.24); put(word("LRAS", 0.42), 0, TOP + 0.24); put(word("YF", 0.4), 0, BOT - 0.24); put(word("PL1", 0.35), LEFT - 0.33, MY);
    const PL2 = put(word("PL2", 0.35, "#a84f0a"), LEFT - 0.33, MY), Y2 = put(word("Y2", 0.4, "#a84f0a"), 0, BOT - 0.24);
    // a curve: the old place stays as a thin pale line, the thick ribbon slides
    const curve = (c, pale, s, z, name) => {
      const l = 2 * HALF * Math.hypot(1, SL), r = Math.atan(SL) * s, old = new T.Mesh(box(l, 0.07, 0.02), glowing(pale)), g = new T.Group(); old.rotation.z = r; put(old, 0, MY, Z + 0.02);
      const rib = new T.Mesh(box(l, 0.17, 0.09), new T.MeshLambertMaterial({ color: c })); rib.rotation.z = r; rib.castShadow = true; g.add(rib); g.position.set(0, MY, Z + z); scene.add(g);
      const at = (w) => { w.position.set(HALF + (s > 0 ? 0.1 : 0.4), s * SL * HALF + (s > 0 ? 0.28 : 0.02), 0); g.add(w); return w; }, n = at(word(name, 0.42, c)), n2 = at(word(name + "2", 0.42, c)), n1 = put(word(name + "1", 0.35, c), s > 0 ? -HALF + 0.42 : -HALF - 0.1, MY - s * (SL * HALF + 0.24));
      // the arrow between the old and the new curve
      const A = new T.Group(), shaft = new T.Mesh(box(1, 0.09, 0.05), glowing(c)), tip = new T.Mesh(cone(0.15, 0.26, 10), glowing(c)); A.add(shaft, tip); A.position.set(1.15, MY + s * SL * 1.15, Z + 0.33); scene.add(A);
      return (x, now) => { g.position.x = x; old.visible = n1.visible = n2.visible = Math.abs(now) > 0; n.visible = !n2.visible; if (s > 0) n2.position.x = HALF + 0.1 + (x < 0 ? (-x / MAX) * 0.38 : 0); const d = Math.sign(x), L = Math.abs(x); A.visible = L > 0.45; if (A.visible) { const len = L - 0.42; shaft.scale.x = len; shaft.position.x = d * (0.12 + len / 2); tip.position.x = d * (0.12 + len + 0.1); tip.rotation.z = (-d * Math.PI) / 2; } };
    };
    const AD = curve(coral, isNight() ? "#c9786a" : "#eab3a8", -1, 0.25, "AD"), SRAS = curve(blue, isNight() ? "#5f86bd" : "#a9c3e3", 1, 0.15, "SRAS");
    const first = new T.Mesh(ball(0.11, 1), glowing(ink)); put(first, 0, MY, Z + 0.28); const dot = new T.Mesh(ball(0.21, 2), new T.MeshLambertMaterial({ color: gold })); dot.castShadow = true; scene.add(dot);
    const thin = () => { const m = new T.Mesh(box(1, 1, 0.03), glowing("#e08a3c")); scene.add(m); return m; }, toY = thin(), toX = thin(), gap = new T.Mesh(box(1, 0.2, 0.06), glowing(up)); scene.add(gap); const base = new T.Mesh(box(1, 0.045, 0.02), glowing("#9fb0b0")); base.scale.x = -LEFT; put(base, LEFT / 2, MY, Z + 0.01);
    // three big arrows in front
    const big = stand.map((x) => { const g = new T.Group(), c = new T.MeshLambertMaterial({ color: up }), s = new T.Mesh(box(0.38, 1, 0.26), c), t = new T.Mesh(cone(0.48, 0.5, 4), c), flat = new T.Mesh(box(0.6, 0.1, 0.26), new T.MeshLambertMaterial({ color: "#7f9aa1" })); t.geometry.rotateY(Math.PI / 4); t.scale.z = 0.5; s.castShadow = t.castShadow = true; flat.position.y = 0.05; g.add(s, t, flat); g.position.set(x, 0.24, 1.38); scene.add(g); return (d) => { const L = Math.min(1, Math.abs(d)), on = L > 0.04; s.visible = t.visible = on; flat.visible = !on; if (!on) return; const h = 0.1 + L * 0.38; s.scale.y = h; c.color.set(d > 0 ? up : down); t.rotation.z = d > 0 ? 0 : Math.PI; s.position.y = d > 0 ? h / 2 : 0.48 + h / 2; t.position.y = d > 0 ? h + 0.24 : 0.25; }; });
    let a = 0, b = 0;
    const WORDS = {
      ar: "AD moves right. The price level and real GDP <b>rise</b>, unemployment <b>falls</b>. Actual output is above potential, an <b>inflationary gap</b>.",
      al: "AD moves left. The price level and real GDP <b>fall</b>, unemployment <b>rises</b>. Actual output is below potential, a <b>recessionary gap</b>.",
      sr: "SRAS moves right. The price level <b>falls</b>, real GDP <b>rises</b> and unemployment <b>falls</b>. Actual output is above potential, an <b>inflationary gap</b>.",
      sl: "SRAS moves left. The price level <b>rises</b>, real GDP <b>falls</b> and unemployment <b>rises</b>. This mix is <b>stagflation</b>, with a recessionary gap.",
    };
    return {
      labels: [...["Price level", "Real GDP", "Unemployment"].map((text, i) => ({ at: [stand[i], -0.36, 2.05], text })), { at: (v) => [eq(...shift(v))[0] * 1.2, 1.06, Z + 0.1], text: (v) => (eq(...shift(v))[0] > 0 ? "Inflationary gap" : "Recessionary gap"), show: (v) => v.x > 0 }],
      say: (v) => (v.x === 0 ? "AD and SRAS cross exactly on LRAS. Real GDP is equal to potential output, so there is <b>no gap</b>." : WORDS[v.k]),
      update(t, dt, v) {
        const [ga, gb] = shift(v), q = Math.min(1, dt * 4.5); a += (ga - a) * q; b += (gb - b) * q; if (Math.abs(ga - a) < 0.004) a = ga; if (Math.abs(gb - b) < 0.004) b = gb;
        AD(a, a || ga); SRAS(b, b || gb); const [x, y] = eq(a, b), on = Math.abs(x) > 0.03;
        dot.position.set(x, MY + y, Z + 0.34); first.visible = PL2.visible = Y2.visible = toY.visible = toX.visible = gap.visible = on;
        PL2.position.y = MY + Math.sign(y) * Math.max(0.3, Math.abs(y)); Y2.position.x = Math.sign(x) * Math.max(0.48, Math.abs(x));
        toY.scale.set(x - LEFT, 0.045, 1); toY.position.set((x + LEFT) / 2, MY + y, Z + 0.025); toX.scale.set(0.045, MY + y - BOT, 1); toX.position.set(x, (MY + y + BOT) / 2, Z + 0.025);
        gap.scale.x = Math.max(0.01, Math.abs(x)); gap.position.set(x / 2, BOT + 0.16, Z + 0.13);
        big[0](y / (SL * MAX / 2)); big[1](x / (MAX / 2)); big[2](-x / (MAX / 2));
      },
    };
  },
};
