// Method of loci: five things of a shopping list stand at five places of a house. Walk the route to put them there, walk it again to recall them.
import { T, lit } from "../kit.js";
import { own } from "../models3d.js";
const F = await own(new URL("./loci", import.meta.url));
// place, thing, where it stands, its turn, where its name hangs
const L = [
  { at: "at the door", thing: "bread", p: [-3.02, 0.26, 0.62], r: [0, -0.15, 0.06], k: 1.05, tag: [-3.3, 1.52, 0.62] },
  { at: "on the stove", thing: "milk", p: [-1.3, 1.26, -0.65], r: [0, 0, 0], k: 0.68, tag: [-2.02, 1.62, -0.3] },
  { at: "on the stairs", thing: "soap", p: [1.36, 1.22, 0.54], r: [0, 0.2, 0.12], k: 0.95, tag: [1.5, 0.72, 0.95] },
  { at: "in the bed", thing: "apples", p: [2.1, 2.47, -0.24], r: [0, -0.75, 0], k: 0.66, tag: [1.5, 3.3, -0.3] },
  { at: "in the bathtub", thing: "eggs", p: [-1.35, 2.4, -0.42], r: [0, 0, 0], k: 1, tag: [-1.4, 3.3, -0.3] },
];
// the way between the places, the last point of each row is where the walker stops
const WAY = [[[-3.95, 0.25, 1.25]], [[-3.75, 0.25, 0.95]], [[-3.7, 0.25, 0.1], [-2.8, 0.34, 0], [-2.2, 0.37, 0.15], [-0.62, 0.37, 0.15]], [[-0.3, 0.37, 0.42], [0.42, 0.37, 0.54]], [[0.66, 0.5, 0.54], [2.28, 2.11, 0.54], [2.25, 2.11, 0.02], [0.95, 2.11, 0.02], [0.5, 2.11, 0.05]], [[0, 2.11, 0.35], [-0.42, 2.11, 0.25]]];
const LOOK = [0.6, 1.9, -2.3, 1.5, 1.9, -2.2], A = new T.Vector3(), Z = new T.Vector3();
const spot = (s) => { const i = Math.min(5, Math.ceil(s - 1e-6)), pts = i === 0 ? WAY[0] : [WAY[i - 1].at(-1), ...WAY[i]], u = i === 0 ? 0 : s - (i - 1), len = pts.slice(1).map((p, j) => Math.hypot(...p.map((x, k) => x - pts[j][k]))); let d = u * len.reduce((a, b) => a + b, 0), j = 0; while (j < len.length - 1 && d > len[j]) d -= len[j++]; if (!len.length) return [pts[0], pts[0]]; const f = Math.min(1, d / len[j]); return [pts[j].map((x, k) => x + (pts[j + 1][k] - x) * f), pts[j + 1].map((x, k) => x - pts[j][k])]; };
export default {
  title: "Walk through the house", alt: "A house without a front wall and a person who walks from the door over the stairs to the bathtub. At five places stand bread, milk, soap, apples and eggs, much too big.",
  view: { at: [-0.6, 2.4, 0], size: 6.4, w: 7.5, h: 5.7, yaw: 0.14, pitch: 0.16, turn: 0.95 },
  controls: [
    { id: "m", label: "What you do", options: [["in", "Encode"], ["out", "Recall"]], value: "in" },
    { id: "s", label: "Your walk", min: 0, max: 5, step: 1, value: 0, show: (s) => (s ? L[s - 1].at : "start") },
  ],
  build({ scene, calm }) {
    const mat = lit(), home = lit(), house = new T.Mesh(F.geo("house"), home); house.castShadow = house.receiveShadow = true; scene.add(house);
    const cover = new T.Mesh(F.geo("blanket"), home); cover.position.set(1.28, 2.44, -0.52); cover.castShadow = cover.receiveShadow = true; scene.add(cover);
    const things = L.map((l) => { const o = new T.Mesh(F.geo(l.thing), mat); o.position.set(...l.p); o.rotation.set(...l.r); o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return { o, k: 0 }; });
    const who = F.group("walker", mat); who.scale.setScalar(1.02); scene.add(who);
    const light = new T.PointLight("#ffd98a", 0, 2.6, 1.2); scene.add(light); const day = new T.Color("#ffffff"), shut = new T.Color("#a3b6c0");
    let s = 0, face = LOOK[0], dark = 0, step = 0;
    return {
      labels: L.map((l, i) => ({ at: l.tag, text: (v) => (v.s > i ? l.thing : v.m === "in" ? String(i + 1) : "?") })),
      say(v) {
        const l = L[v.s - 1];
        if (v.m === "in") return v.s === 0 ? "You need to learn a shopping list. Take a <b>route that you know well</b>, such as your own house." : v.s === 5 ? "Put the <b>eggs</b> in the bathtub. Now every thing has its own place on the route." : `Put the <b>${l.thing}</b> ${l.at} and picture it. A strange picture is easy to keep.`;
        return v.s === 0 ? "Close your eyes and stand at the start again. You only need to <b>walk the same route</b>." : v.s === 5 ? "The <b>eggs</b> are in the bathtub. You have the whole list, in the right order." : `You look ${l.at}, and there is the <b>${l.thing}</b>. The place brings it back.`;
      },
      update(t, dt, v) {
        const d = v.s - s, go = Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(0.75, Math.abs(d) * 1.3)); s += calm ? d : go; const walk = !calm && Math.abs(d) > 0.002; step += walk ? dt * 9 : 0;
        const [p, way] = spot(s), q = Math.min(1, dt * 7); who.position.set(...p); if (walk) who.position.y += Math.abs(Math.sin(step)) * 0.045;
        const to = walk ? Math.atan2(way[0] * Math.sign(d), way[2] * Math.sign(d)) : LOOK[v.s]; let turn = (to - face) % (2 * Math.PI); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI; face += turn * (calm ? 1 : q); who.rotation.y = face;
        const sw = walk ? Math.sin(step) * 0.6 : 0, reach = !walk && v.s > 0 ? -1.15 : 0; who.part.armL.rotation.x += (sw - who.part.armL.rotation.x) * q; who.part.armR.rotation.x += ((walk ? -sw : reach) - who.part.armR.rotation.x) * q;
        things.forEach((e, i) => { const on = s > i + 0.96 && v.s > i ? 1 : 0; e.k = calm ? on : Math.max(0, Math.min(1, e.k + (on ? dt * 2.6 : -dt * 5))); const b = e.k < 1 ? e.k * (1 + 0.5 * Math.sin(e.k * Math.PI)) : 1; e.o.visible = e.k > 0.01; e.o.scale.setScalar(Math.max(0.001, b * L[i].k)); });
        // with closed eyes the house is pale, only the place where you are is bright
        dark += ((v.m === "out" ? 1 : 0) - dark) * Math.min(1, dt * 5); home.color.copy(day).lerp(shut, dark); const l = L[Math.max(0, v.s - 1)]; light.position.lerp(A.set(l.p[0], l.p[1] + 0.7, l.p[2] + 0.5), calm ? 1 : q); light.intensity = v.s ? 5 * dark : 0;
      },
    };
  },
};
