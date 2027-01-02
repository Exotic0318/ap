// A small island that is a whole economy. Every part of AD has its own place, and more or less spending there moves the AD curve.
import { T, Kit, box, cyl, lit, glowing, puffs, ease } from "../kit.js";
import { own } from "../models3d.js";
const F = await own(new URL("./economy", import.meta.url)), GROUND = 0.34, N = 3;
const WHO = { c: "Households", i: "Firms", g: "Government", x: "Foreign buyers" };
const WHY = {
  c: ["People feel safe about the future and spend more", "People are afraid of the future, so they save more and spend less"],
  i: ["Firms expect good business and buy more machines", "Firms expect bad sales and buy fewer machines"],
  g: ["The government builds more schools", "The government builds fewer schools"],
  x: ["Incomes in other countries rise, and foreigners buy more of our goods", "Incomes in other countries fall, and foreigners buy less of our goods"],
};
const PART = { c: "C", i: "I", g: "G", x: "Xn" };
// six places for each part, three are full at the start
const SPOT = {
  c: [[-2.55, -0.72], [-1.85, -0.8], [-1.25, -0.42], [-2.25, -1.3], [-1.5, -1.38], [-0.75, -1.15]].map(([x, y]) => [x, GROUND, -y]),
  i: [0, 1, 2, 3, 4, 5].map((i) => [-0.72 + (i % 3) * 0.62, GROUND + 0.03, -(0.66 - Math.floor(i / 3) * 0.58)]),
  g: [0, 1, 2, 3, 4, 5].map((i) => [1.17 + (i % 3) * 0.56, GROUND + 0.03, -(0.92 - Math.floor(i / 3) * 0.85)]),
  x: [0, 1, 2, 3, 4, 5].map((i) => [(i % 2 ? 0.155 : -0.155), 0.38 + (i > 3 ? 0.245 : 0), [0.42, 0.42, -0.2, -0.2, 0.42, 0.42][i]]),
};
const paint = ["#c8573c", "#5bb7cf", "#ffc53d", "#9cc37a", "#2f8fa3", "#e98b74"], B = { x: -0.05, y: 2.95, z: -2.05 }, HALF = 0.82;
export default {
  title: "Who spends more?", alt: "An island with a shop, a factory, schools and a harbour. More or less spending at one place moves the AD curve on a board to the right or to the left.",
  view: { at: [0, 1.5, 0], size: 6.4, w: 8.3, h: 5.9, yaw: 0.2, pitch: 0.5, turn: 1.1 },
  controls: [
    { id: "k", label: "Who", options: Object.entries(WHO), value: "c" },
    { id: "v", label: "Spending", min: -3, max: 3, step: 1, value: 0, show: (v) => (v === 0 ? "as before" : v > 0 ? "more" : "less") },
  ],
  build({ scene, calm }) {
    const mat = lit(), put = (g, p = [0, 0, 0], r = 0, m = mat) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.y = r; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
    put(F.geo("island")); const ship = put(F.geo("ship"), [3.72, 0.04, 0.3], Math.PI);
    const all = { c: [], i: [], g: [], x: [] };
    SPOT.c.forEach((p, i) => all.c.push(put(F.geo(i % 2 ? "buyer2" : "buyer"), p, [-2.6, 2.8, -0.5, 0.4, -0.3, 0.9][i]))); SPOT.i.forEach((p) => all.i.push(put(F.geo("machine"), p))); SPOT.g.forEach((p) => all.g.push(put(F.geo("school"), p)));
    SPOT.x.forEach((p, i) => { const m = lit(); m.color.set(paint[i]); const o = put(F.geo("container"), p, 0, m); scene.remove(o); ship.add(o); all.x.push(o); });
    const size = { c: 0.66, i: 1.25, g: 1.15, x: 1 }, now = { c: N, i: N, g: N, x: N };
    // the board: price level up, real GDP to the right, the curve slides along the same price level
    const board = new Kit(), { x, y, z } = B; for (const s of [-1, 1]) board.add(box(0.1, 3.2, 0.1), "#8f5f3b", [x + s * 1.35, 1.9, z - 0.08]);
    board.add(box(3.1, 2.3, 0.1), "#b98249", [x, y, z - 0.04]).add(box(2.92, 2.12, 0.06), "#fbf6ea", [x, y, z + 0.01]).add(box(0.05, 1.75, 0.04), "#0f3b47", [x - 1.25, y + 0.03, z + 0.05]).add(box(2.55, 0.05, 0.04), "#0f3b47", [x, y - 0.83, z + 0.05]);
    for (let i = 0; i < 12; i++) board.add(box(0.11, 0.025, 0.02), "#8aa0a6", [x - 1.15 + i * 0.205, y, z + 0.05]);
    const line = (c, w, d) => new Kit().add(box(w, 1.75, d), c, [0, 0, 0], [0, 0, 0.72]); const old = line("#c3cdcf", 0.06, 0.02).mesh(mat, false); old.position.set(x, y, z + 0.05); scene.add(old, board.mesh(mat));
    const ad = line("#c8463a", 0.085, 0.05).add(new T.CylinderGeometry(0.1, 0.1, 0.07, 18), "#ffc53d", [0, 0, 0.03], [Math.PI / 2, 0, 0]).mesh(mat, false); ad.position.set(x, y, z + 0.09); scene.add(ad);
    const smoke = puffs(5, "#f4f1ea", 0.16); scene.add(smoke.mesh);
    const ring = new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 40), glowing("#ffc53d")); ring.rotation.x = Math.PI / 2; scene.add(ring);
    const at = { c: [-1.65, 0.38, 0.95, 1.3, 0.7], i: [-0.1, 0.4, -0.38, 1.05, 0.68], g: [1.72, 0.4, -0.5, 1, 0.92], x: [3.62, 0.14, 0.2, 0.62, 1.6] }; let rg = at.c.slice(), s = 0, first = true, steam = 1;
    return {
      labels: [
        ...["c", "i", "g", "x"].map((k) => ({ at: { c: [-2.35, 2.05, -0.1], i: [-1.1, 1.75, -1.2], g: [1.9, 1.5, -1.1], x: [3.5, 1.75, 0.9] }[k], text: PART[k] })),
        { at: () => [x + s - 0.5, y + 0.72, z + 0.1], text: "AD" },
      ],
      say: (v) => (v.v === 0 ? "AD is <b>C + I + G + Xn</b>. Choose who spends, then move the slider. The price level stays the same." : `${WHY[v.k][v.v > 0 ? 0 : 1]}. <b>${PART[v.k]}</b> ${v.v > 0 ? "rises" : "falls"}, so AD shifts <b>${v.v > 0 ? "right" : "left"}</b>.`),
      update(t, dt, v) {
        const q = first ? 1 : Math.min(1, dt * 5); first = false;
        for (const k in all) { now[k] += (N + (v.k === k ? v.v : 0) - now[k]) * q; all[k].forEach((o, i) => { const e = ease(Math.max(0, Math.min(1, now[k] - i + 0.02))); o.visible = e > 0.01; o.scale.setScalar(Math.max(0.001, e * size[k])); }); }
        s += ((v.v / 3) * HALF - s) * q; ad.position.x = x + s; rg = rg.map((a, i) => a + (at[v.k][i] - a) * q); ring.position.set(rg[0], rg[1], rg[2]); ring.scale.set(rg[3], rg[4], 1);
        ship.position.y = 0.04 - (now.x - N) * 0.018 + (calm ? 0 : Math.sin(t * 1.3) * 0.015); steam += ((v.k === "i" ? 1 + v.v * 0.2 : 1) - steam) * q; smoke.update(calm ? 2 : t, [0.92, GROUND + 1.6, -1.47], [0.25, 0], 0.9 * steam);
      },
    };
  },
};
