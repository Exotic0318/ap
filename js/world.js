// The 3D harbor town: one island for every class, one house for every topic. It is the menu and the map of what you know.
// The picture is made once and moves from page to page, only the camera flies. The water is the page itself.
import { T, Kit, box, cyl, ball, lit, puffs, rand, ease, calm, isNight, isDusk, shadows } from "./kit.js";
import { SLOT, MOVE, ROOF, GREEN, ferry, lighthouse } from "./landmarks.js";
import { loadModels, geo, parts, meta } from "./models3d.js";
import { ROOM, HALF, TALL, loaded, loadProps, make, live } from "./props.js";
export const load = loadModels;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = new T.Object3D(), col = new T.Color();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WALL = ["#fffaf0", "#fff0dc", "#fbf7ee", "#ffe9d6", "#f4f5ec"];
const WIDE = [0.66, 0.88, 1, 1.24];                                   // room of the four house sizes
const unit = (k) => (HALF[k] + ROOM[k]) * 2 + 0.34, aside = (k) => HALF[k] + 0.04 + ROOM[k];      // a house and its symbol (props.js) take this much of a row, the symbol stands on the right
let looping = false, W = null;                                       // the one world of this page

// puts many shapes into one, so an island is one drawing
function join(list) {
  let v = 0, n = 0; list.forEach(([g]) => { v += g.attributes.position.count; n += g.index.count; }); const P = new Float32Array(v * 3), N = new Float32Array(v * 3), C = new Float32Array(v * 3), I = new Uint32Array(n), q = V(); let o = 0, k = 0;
  for (const [g, m] of list) { const p = g.attributes.position, r = g.attributes.normal; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); if (m) q.applyMatrix4(m); q.toArray(P, (o + i) * 3); q.fromBufferAttribute(r, i); if (m) q.transformDirection(m); q.toArray(N, (o + i) * 3); } C.set(g.attributes.color.array, o * 3); const ix = g.index; for (let i = 0; i < ix.count; i++) I[k++] = ix.getX(i) + o; o += p.count; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
const at = (x, y, z, turn = 0, s = 1) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), V(s, s, s));
// The houses read like a page (Ali, 2027-01-01): the first topic far left, the next one on its right, the last one near right.
// The rows are built from the pier to the hill, so the list comes in backwards and every row fills from right to left.
function rows(list, R, slot) {
  const out = []; let i = 0, row = 0, z = R * 0.77;
  while (i < list.length) {
    const big = Math.max(...list.slice(i, i + 3).map((t) => WIDE[t.size - 1])), zz = z - big * 0.82; if (zz < -R * 0.66) return null;
    const hw = R * 0.87 * Math.sqrt(Math.max(0, 1 - (zz / (R * 0.9)) ** 2)), dz = Math.abs(zz - slot.z), clear = slot.r + big * 0.72, free = dz < clear ? Math.sqrt(clear * clear - dz * dz) : 0, segs = free ? [[-hw, -free], [free, hw]] : [[-hw, hw]], dir = -1; if (dir < 0) segs.reverse().forEach((s) => s.reverse());
    const mine = []; let deep = 0;
    for (const [a, b] of segs) { const room = Math.abs(b - a), got = []; let sum = 0; while (i < list.length) { const w = unit(list[i].size - 1); if (sum + w > room) break; got.push([i, w]); sum += w; i++; } const gap = got.length ? Math.min(0.9, (room - sum) / got.length) : 0; let x = (a + b) / 2 - dir * (sum + gap * got.length) / 2; for (const [n, w] of got) { x += (dir * (w + gap)) / 2; const k = list[n].size - 1; mine.push({ n, x: x - ROOM[k] - 0.02, r: WIDE[k], k }); x += (dir * (w + gap)) / 2; deep = Math.max(deep, WIDE[list[n].size - 1]); } }
    if (mine.length) { mine.forEach((m) => out.push({ ...m, z: zz + (big - m.r) * 0.5, row, dir, side: hw })); z = zz - deep * 0.82 - 0.42; } else z -= 0.4; row++; if (z < -R) return null;
  }
  return out;
}
function island(c, seed) {
  const r = rand(seed), [sr, ss] = SLOT[c.id] || [2, 1], slot = { x: 0, z: 0, r: sr }; let R = Math.max(3.5, sr + 1.5), spots = null;
  for (; R < 16; R += 0.15) { slot.z = -(R - sr - 0.55); spots = rows([...c.topics].reverse(), R, slot); if (spots) break; } spots.forEach((s) => (s.n = c.topics.length - 1 - s.n));
  // the path still runs to and fro, so it passes every door without crossing the island
  const way0 = [...new Set(spots.map((s) => s.row))].sort((a, b) => a - b).flatMap((q, i) => spots.filter((s) => s.row === q).sort((a, b) => (i % 2 ? b.x - a.x : a.x - b.x)).map((s) => ({ ...s, dir: i % 2 ? -1 : 1 }))); spots.sort((a, b) => a.n - b.n);
  // the path from the pier to every door and up to the landmark
  const far = (s, d) => (d > 0 ? aside(s.k) + ROOM[s.k] : s.r), door = (s) => V(s.x, 0, s.z + s.r * 1.02), line = []; way0.forEach((s, i) => { const p = way0[i - 1]; if (p && p.row !== s.row) { const e = p.dir * Math.min(R * 0.88, Math.max(p.dir * p.x + far(p, p.dir), p.dir * s.x + far(s, p.dir)) + 0.24), a = p.z + p.r * 1.02, b = s.z + s.r * 1.02; line.push(V(e - p.dir * 0.12, 0, a - 0.06), V(e, 0, a * 0.6 + b * 0.4), V(e - p.dir * 0.12, 0, b + 0.06)); } line.push(door(s)); });
  const end = way0[way0.length - 1];
  // the last piece up to the landmark: straight, left round the house or right round its symbol, the first way that leaves every house and every symbol its room
  if (end.z > slot.z + sr * 0.6) { const sg = Math.sign(end.x || 1), q = V(slot.x + sg * Math.min(Math.abs(end.x), sr * 0.4), 0, slot.z + sr * 0.95), p = door(end), x1 = Math.min(R * 0.9, end.x + aside(end.k) + ROOM[end.k] + 0.26), left = [V(end.x - end.r * 0.95, 0, end.z + end.r * 0.7), V(end.x - end.r - 0.1, 0, end.z), q], right = [V(x1 - 0.12, 0, p.z - 0.02), V(x1, 0, end.z), V(x1 - 0.35, 0, end.z - end.r), V(slot.x + sr * 0.85, 0, slot.z + sr * 0.75)];
    const room = spots.flatMap((s) => [[s.x + aside(s.k), s.z + s.r * 1.02 - 0.2 - ROOM[s.k], ROOM[s.k] + 0.19], [s.x, s.z, s.r * 0.8]]), clear = (w) => new T.CatmullRomCurve3([p, ...w], false, "centripetal").getSpacedPoints(50).every((c) => room.every(([x, z, d]) => Math.hypot(c.x - x, c.z - z) > d)); line.push(...([[q], left, right].find(clear) || left)); }
  if (line.length < 2) line.push(V(line[0].x + 0.5, 0, line[0].z));
  const lay = (pts) => { const c2 = new T.CatmullRomCurve3(pts, false, "centripetal"); return c2.getSpacedPoints(Math.max(4, Math.ceil(c2.getLength() / 0.1))).filter((p) => Math.hypot(p.x, p.z) < R * 0.94); }, road = lay(line), near0 = road.filter((p) => p.z > way0[0].z).reduce((a, p) => (Math.abs(p.x) < Math.abs(a.x) - 0.01 ? p : a), road[0]), up = lay([V(0, 0, R * 0.935), V(near0.x * 0.35, 0, (R * 0.935 + near0.z) / 2), V(near0.x, 0, near0.z)]);
  const edge = (a) => R * (1 + 0.045 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 5 + seed * 2) + 0.014 * Math.sin(a * 11 + seed * 3));
  // the symbol stands on the right of its house, as far in front as the path allows
  for (const s of spots) { s.pr = ROOM[s.k]; s.px = s.x + aside(s.k); s.pz = s.z + s.r * 1.02 - 0.2 - s.pr; while (s.pz > s.z - 0.5 && (road.some((p) => Math.hypot(p.x - s.px, p.z - s.pz) < s.pr + 0.18) || up.some((p) => Math.hypot(p.x - s.px, p.z - s.pz) < s.pr + 0.18))) s.pz -= 0.05;
    const free = () => Math.min(edge(Math.atan2(s.pz, s.px)) * 0.94 - Math.hypot(s.px, s.pz), ...[...road, ...up].map((p) => Math.hypot(p.x - s.px, p.z - s.pz) - 0.15)); while (s.pr > 0.3 && free() < s.pr) { s.pr = Math.max(0.3, s.pr - 0.02); s.px = s.x + HALF[s.k] + 0.04 + s.pr; } }      // where it is tight the symbol is smaller and closer to its house
  const rise = Math.min(2.6, R * 0.34), hill = (x, z) => 0.56 + rise * smooth(-0.72, 0.72, -z / R) - 0.22 * smooth(0.5, 1, Math.abs(x) / R) + 0.06 * Math.sin(x * 1.3 + seed) * Math.cos(z * 1.1);
  // flat ground under every house with its symbol and under the landmark
  const flat = [...spots.flatMap((s) => [[s.x, s.z, s.r * 0.95, hill(s.x, s.z)], [s.px, s.pz, s.pr * 0.9, hill(s.x, s.z)]]), [slot.x, slot.z, sr * 0.98, hill(slot.x, slot.z + 0.3)]], H = (x, z) => { let h = hill(x, z); for (const [a, b, q, y] of flat) { const d = Math.hypot(x - a, z - b); if (d < q + 0.5) h += (y - h) * (1 - smooth(q, q + 0.5, d)); } return h; };
  // the ground: water line, beach, a band of rock, grass
  const N = Math.round(R * 15), P = [], NN = [], C = [], I = [], G = Math.ceil(R / 0.22), base = [new T.Color("#8dbd66"), new T.Color("#a6d17c"), new T.Color("#7fb05f")], tint = new T.Color(), wob = (a, k) => Math.sin(a * 7 + seed * k) * 0.5 + Math.sin(a * 17 + seed * 2 * k) * 0.3 + Math.sin(a * 29 + k) * 0.2;
  const ring = (f, y, c2, n) => { const o = P.length / 3; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, e = edge(a) * (typeof f === "function" ? f(a) : f), x = Math.cos(a) * e, z = Math.sin(a) * e; P.push(x, typeof y === "function" ? y(x, z, a) : y, z); tint.set(c2).offsetHSL(0, 0, wob(a, 3) * 0.02 + (r() - 0.5) * 0.02); C.push(tint.r, tint.g, tint.b); const m = V(Math.cos(a) * n[0], n[1], Math.sin(a) * n[0]).normalize(); NN.push(m.x, m.y, m.z); } return o; };
  const band = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(a + i, b + i, a + j, b + i, b + j, a + j); } };
  const s1 = [ring(1.17, -0.55, "#cdb684", [0.3, 1]), ring(1.075, 0.02, "#e6cf9c", [0.25, 1]), ring((a) => 1.03 + wob(a, 1) * 0.006, 0.13, "#f2e0b4", [0.15, 1]), ring((a) => 0.985 + wob(a, 2) * 0.012, 0.19, "#f2e0b4", [0.1, 1])]; for (let i = 0; i < 3; i++) band(s1[i], s1[i + 1]);
  const foot = (a) => 0.975 + wob(a, 2) * 0.014, rk = [ring(foot, 0.15, "#8f7c64", [1, 0.15]), ring((a) => foot(a) - 0.012, (x, z) => 0.15 + (H(x, z) - 0.15) * 0.55, "#b39878", [1, 0.3]), ring((a) => foot(a) - 0.027, (x, z) => H(x, z) + 0.02, "#c4aa86", [1, 0.5])]; band(rk[0], rk[1]); band(rk[1], rk[2]);
  const grass = (x, y, z, dark) => { P.push(x, y, z); const e = 0.12, n = V(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); NN.push(n.x, n.y, n.z); const q = Math.sin(x * 1.7 + seed) * Math.cos(z * 1.9 + seed) + Math.sin(x * 4.1 - z * 3.3) * 0.35; tint.copy(base[0]).lerp(q > 0 ? base[1] : base[2], Math.min(1, Math.abs(q)) * 0.75).offsetHSL(0, 0, (r() - 0.5) * 0.018 - dark); C.push(tint.r, tint.g, tint.b); };
  let last = null; for (let k = 0; k <= G; k++) { const o = P.length / 3; if (k === G) { grass(0, H(0, 0), 0, 0); for (let i = 0; i < N; i++) I.push(last + i, o, last + ((i + 1) % N)); break; } for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, e = edge(a) * (foot(a) - 0.028) * (1 - k / G), x = Math.cos(a) * e, z = Math.sin(a) * e; grass(x, H(x, z) + (k ? 0 : 0.015), z, k === 0 ? 0.05 : 0); } if (last !== null) band(last, o); last = o; }
  // the pier's way first, then the long one, both a little above the grass
  for (const way of [road, up]) { const o = P.length / 3; way.forEach((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, w = 0.15 + Math.sin(i * 0.9) * 0.008; for (const k of [-1.3, -1, 0, 1, 1.3]) { const x = p.x + nx * w * k, z = p.z + nz * w * k, side = Math.abs(k) > 1.1; P.push(x, H(x, z) + (side ? 0.012 : way === up ? 0.05 : 0.045), z); const e = 0.1, n = V(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); NN.push(n.x, n.y, n.z); tint.set(side ? "#cdb27c" : "#efdcb0").offsetHSL(0, 0, Math.sin(i * 1.7) * 0.008); C.push(tint.r, tint.g, tint.b); } if (i) for (let k = 0; k < 4; k++) { const q = o + i * 5 + k, u = q - 5; I.push(u, u + 1, q, q, u + 1, q + 1); } }); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(NN, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
  // trees, stones, lamps, the pier and a boat
  const list = [[g]], glow = [], add = (n, x, z, turn, s, y = H(x, z) - 0.03) => { const m = at(x, y, z, turn, s); list.push([geo(n), m]); const w = geo(n, "glow"); if (w) glow.push([w, m]); }, kinds = (blossom() && ["blossom"]) || GREEN[c.id] || ["oak", "pine"], near = (x, z, d) => road.some((p) => Math.hypot(p.x - x, p.z - z) < d), stand = [];
  add("pier", 0, R * 1.02 + 0.72, 0, 1, 0.02); add("boat", 1.05, R * 1.04 + 1.05, 1.25, 0.8, 0.02); const onSym = (x, z, w) => spots.some((s) => Math.hypot(s.px - x, s.pz - z) < s.pr + w); 
  // what stands before a symbol hides it, what stands right behind it melts into it (the camera looks a little from the right)
  const before = (x, z, w, deep) => spots.some((s) => { const d = z - s.pz; return d > 0 && d < deep && Math.abs(x - s.px - d * 0.22) < s.pr + w; }), behind = (x, z, w, deep) => spots.some((s) => { const d = s.pz - z; return d > 0 && d < deep && Math.abs(x - s.px + d * 0.22) < s.pr * 0.8 + w; });
  for (const k of [0.06, 0.45, 0.8]) lamp: for (const n of [0, 5, -5, 10, -10, 15, -15, 20]) { const i = Math.max(1, Math.min(road.length - 2, Math.floor(road.length * k) + n)), p = road[i], q = road[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; for (const d of [0.32, -0.32]) { const x = p.x - ((q.z - p.z) / l) * d, z = p.z + ((q.x - p.x) / l) * d; if (!onSym(x, z, 0.1) && !before(x, z, 0.08, 1.5) && !spots.some((s) => Math.hypot(s.x - x, s.z - z) < s.r * 0.9) && !stand.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1)) { add("lamp", x, z, 0, 1); stand.push([x, z, 0.2]); break lamp; } } }
  const much = 8 + R * R * 0.42; for (let i = 0, t = 0; i < much && t < 900; t++) { const a = r() * 6.28, e = Math.sqrt(r()) * R * 0.91, x = Math.cos(a) * e, z = Math.sin(a) * e, q = r(), tree = q < 0.62, w = tree ? 0.42 : 0.22; if (Math.hypot(x - slot.x, z - slot.z) < sr + w * 0.7 || spots.some((s) => Math.hypot(s.x - x, s.z - z) < s.r * 0.95 + w) || onSym(x, z, w * 0.85) || near(x, z, w * 0.8) || stand.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] + w)) continue; if (tree && spots.some((s) => z > s.z && z - s.z < 1.5 && (Math.abs(x - s.x) < s.r * 0.8 || Math.abs(x - s.px) < s.pr + 0.5))) continue; if (behind(x, z, w * 0.7, tree ? 1.3 : 0.8)) continue; i++; stand.push([x, z, w]); add(tree ? kinds[Math.floor(r() * kinds.length)] : q < 0.76 ? "bush" : q < 0.86 ? "rock" : "flowers", x, z, r() * 6.28, 0.82 + r() * 0.42); }
  for (let i = 0; i < 5; i++) { const a = 0.5 + r() * 5.2 + 1.3, e = edge(a) * 1.07; add("rock", Math.cos(a) * e, Math.sin(a) * e, r() * 6, 0.7 + r() * 0.7, -0.02); }
  const y0 = H(slot.x, slot.z), lm = at(slot.x, y0, slot.z, 0, ss), has = parts(c.id) || []; if (has.includes("main")) list.push([geo(c.id), lm]); if (has.includes("glow")) glow.push([geo(c.id, "glow"), lm]);
  const all = new T.Group(), body = new T.Mesh(join(list), W.mat); body.castShadow = body.receiveShadow = true; all.add(body); if (glow.length) all.add(new T.Mesh(join(glow), W.glowing));
  const made = MOVE[c.id]?.(W.mat, W.glowing) || {}, grp = new T.Group(); grp.position.set(slot.x, y0, slot.z); grp.scale.setScalar(ss); (made.parts || []).forEach((p) => grp.add(p)); all.add(grp); (made.sea || []).forEach((p) => all.add(p));
  // white water around the shore
  const foam = (a, b, o2) => { const p = []; for (let i = 0; i < N; i++) { const u = (i / N) * Math.PI * 2, v = ((i + 1) / N) * Math.PI * 2, q = (w, f) => [Math.cos(w) * edge(w) * f, 0, Math.sin(w) * edge(w) * f]; p.push(...q(u, a), ...q(v, b), ...q(u, b), ...q(u, a), ...q(v, a), ...q(v, b)); } const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(p, 3)); return new T.Mesh(g2, new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: o2, depthWrite: false, side: T.DoubleSide })); };
  const shallow = foam(1.04, 1.28, 0.24), f1 = foam(1.078, 1.1, 0.85), f2 = foam(1.145, 1.16, 0.5); shallow.position.y = 0.005; f1.position.y = 0.02; f2.position.y = 0.015; all.add(shallow, f1, f2);
  return { c, R, H, ways: [road, up], edge, spots, slot, y0, all, rise, waves: [f1, f2, shallow], update: made.update, top: y0 + 3.5 * ss, phase: r() * 6 };
}

// the islands read like a page too: the next exam far left, then to the right, the last one near right, the lighthouse after it
function arrange(list, cols) {
  const gap = 8.6, rowsN = Math.ceil((list.length + 1) / cols); let z = 0; const at = [];
  for (let r = 0; r < rowsN; r++) { const row = []; for (let i = 0; i < cols; i++) { const k = r * cols + i; if (k <= list.length) row.push(k); } const big = Math.max(...row.map((k) => list[k]?.R || 2.2)); if (r) z += big + gap; const wide = row.map((k) => (list[k]?.R || 2.2) * 2 + 3.6), sum = wide.reduce((a, b) => a + b, 0); let x = -sum / 2;
    row.forEach((k, i) => { const w = wide[i]; at[k] = [x + w / 2 + (r % 2 ? 1.2 : -0.6), z + (i % 2 ? -1.4 : 0.5)]; x += w; }); z += big; }
  return at;
}
const colsFor = (n, a) => (n < 6 ? (a > 0.8 ? 2 : 1) : a > 1.25 ? 4 : a > 0.72 ? 3 : 2);

function build(list) {
  W = { mat: snowy(lit()), clean: lit(), glowing: new T.MeshBasicMaterial({ color: "#ffd98a" }), list, night: isNight() ? 1 : 0, isl: [], labels: [], cols: 0, t0: performance.now(), hover: null, party: null };
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  W.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); W.r.setClearColor(0, 0); W.r.shadowMap.enabled = true; W.r.shadowMap.type = shadows(); W.r.shadowMap.autoUpdate = false;
  W.canvas = canvas; W.scene = new T.Scene(); W.cam = new T.PerspectiveCamera(26, 1, 1, 400); W.view = null;
  W.hemi = new T.HemisphereLight("#ffffff", "#b6d3bf", 1.9); W.sun = new T.DirectionalLight("#fff1d6", 2.3); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -0.0006; W.sun.shadow.normalBias = 0.05; W.scene.add(W.hemi, W.sun, W.sun.target);
  W.isl = list.map((c, i) => island(c, i * 7 + 3 + c.id.length)); W.isl.forEach((s) => W.scene.add(s.all));
  // houses: for each of the four sizes one drawing for walls, one for roofs, one for windows
  W.house = []; W.isl.forEach((s, i) => s.c.topics.forEach((t, j) => { const p = s.spots[j]; W.house.push({ s: i, j, t, k: t.size - 1, x: p.x, z: p.z, r: p.r, y: s.H(p.x, p.z), turn: (rand(i * 99 + j)() - 0.5) * 0.2, size: 0.97 + rand(i * 31 + j)() * 0.08, up: 0, wall: WALL[(i * 3 + j * 7) % 5] }); }));
  const im = (g, m, n) => { const x = new T.InstancedMesh(g, m, n); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; W.scene.add(x); return x; };
  W.sets = [0, 1, 2, 3].map((k) => { const l = W.house.filter((h) => h.k === k); if (!l.length) return null; l.forEach((h, i) => (h.i = i)); const n = "house" + (k + 1), q = { l, body: im(geo(n, "body"), W.mat, l.length), roof: im(geo(n, "roof"), W.mat, l.length), win: im(geo(n, "win"), new T.MeshBasicMaterial(), l.length), top: meta(n).top }; q.win.castShadow = false; return q; });
  W.flag = im(new Kit().add(cyl(0.34, 0.34, 0.1, 24), "#1f9d5b", [0, 0, 0], [Math.PI / 2, 0, 0]).add(box(0.09, 0.2, 0.06), "#ffffff", [-0.11, -0.05, 0.06], [0, 0, 0.78]).add(box(0.09, 0.38, 0.06), "#ffffff", [0.07, 0.01, 0.06], [0, 0, -0.68]).geometry(), new T.MeshBasicMaterial({ vertexColors: true }), W.house.length); W.flag.castShadow = false;
  W.house.forEach((h, i) => { const q = W.sets[h.k]; q.body.setColorAt(h.i, col.set(h.wall)); q.roof.setColorAt(h.i, col.set(ROOF[list[h.s].id] || "#dd4a3c").offsetHSL(0, 0, ((i * 37) % 7) * 0.012 - 0.03)); });
  // a soft dark spot where a house meets the ground
  { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, "rgba(20,30,20,.55)"); g.addColorStop(1, "rgba(20,30,20,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const p = new T.PlaneGeometry(2, 2); p.rotateX(-Math.PI / 2); W.soft = new T.InstancedMesh(p, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }), W.house.length * 2 + list.length); W.soft.frustumCulled = false; W.scene.add(W.soft); }
  // warm light around the windows after dark
  { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,214,120,1)"); g.addColorStop(0.35, "rgba(255,190,90,.35)"); g.addColorStop(1, "rgba(255,180,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); W.glowMat = new T.PointsMaterial({ map: new T.CanvasTexture(c), size: 3, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }); W.glow = new T.Points(new T.BufferGeometry(), W.glowMat); W.glow.frustumCulled = false; W.scene.add(W.glow); }
  const sea = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: "#0c4a5c", opacity: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; W.sea = sea; W.scene.add(sea);
  const gl = new T.PlaneGeometry(1, 0.07); gl.rotateX(-Math.PI / 2); W.glints = new T.InstancedMesh(gl, new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }), 130); W.glints.frustumCulled = false; W.scene.add(W.glints);
  W.route = new T.InstancedMesh(ball(0.13, 1), new T.MeshLambertMaterial({ color: "#ffffff" }), 260); W.route.frustumCulled = false; W.scene.add(W.route);
  W.ferry = ferry(W.mat, W.glowing); W.scene.add(W.ferry); W.smoke = puffs(6, "#ffffff", 0.17); W.scene.add(W.smoke.mesh);
  const lh = lighthouse(W.mat, W.glowing); W.light = lh.group; W.lamp = lh.lamp; W.scene.add(lh.group);
  // the light of the lighthouse: a cone from the lamp, a round spot on the ground and a real light that falls on the houses
  { const g = new T.ConeGeometry(1, 1, 28, 1, true); g.translate(0, -0.5, 0); g.rotateZ(Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getX(i) < 0.5 ? 1 : 0.22, i * 3, i * 3 + 3); g.setAttribute("color", new T.BufferAttribute(c, 3));
    const m = { color: "#ffdf9a", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }; W.beam = new T.Mesh(g, new T.MeshBasicMaterial({ ...m, vertexColors: true })); W.beam.frustumCulled = false;
    const q = new T.PlaneGeometry(2, 2); q.rotateX(-Math.PI / 2); W.pool = new T.Mesh(q, new T.MeshBasicMaterial({ ...m, map: W.glowMat.map })); W.spot = new T.SpotLight("#ffd48a", 0, 0, 0.2, 0.75, 0); W.aim = null; W.scene.add(W.beam, W.pool, W.spot, W.spot.target); }
  W.gulls = [0, 1, 2, 3].map(() => { const g = new T.Group(), wing = (s) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.14, s * 0.62, 0.05, -0.08], 3)); b.computeVertexNormals(); return new T.Mesh(b, new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide })); }; g.add(wing(1), wing(-1)); W.scene.add(g); return g; });
  W.sparks = new T.InstancedMesh(new T.IcosahedronGeometry(0.09, 0), new T.MeshBasicMaterial({ color: "#ffd65a" }), 26); W.sparks.visible = false; W.sparks.frustumCulled = false; W.scene.add(W.sparks);
  W.box = document.createElement("div"); W.box.className = "lbs"; W.tip = document.createElement("a"); W.tip.className = "tipx"; W.tip.hidden = true;
  W.isl.forEach((s) => { const a = document.createElement("a"); a.className = "lb"; a.href = s.c.href; a.dataset.s = s.c.id; a.innerHTML = `<b></b><small></small>`; a.firstChild.textContent = s.c.name; W.box.append(a); s.el = a; a.onpointerenter = () => hot(s.c.id); a.onpointerleave = () => hot(null); });
  W.box.append(W.tip); listen(); new MutationObserver(() => { if (!W || W.canvas !== canvas) return; W.toNight = isNight() ? 1 : 0; W.warm = 60; if (!W.same.endsWith(blossom()) && W.host?.isConnected) W.again(); else if (W.night === W.toNight) paint(); }).observe(document.documentElement, { attributeFilter: ["data-theme", "data-bg"] });
  W.toNight = W.night; paint(); if (!looping) { looping = true; loop(); }
}

function place(cols) {
  if (W.cols === cols) return; W.cols = cols; const at = arrange(W.isl, cols), n = W.isl.length;
  W.isl.forEach((s, i) => { [s.x, s.z] = at[i]; s.all.position.set(s.x, 0, s.z); }); W.light.position.set(at[n][0], 0, at[n][1]);
  const stops = W.isl.map((s) => V(s.x + 2.2, 0, s.z + s.R + 1.6)), pts = []; stops.forEach((p, i) => { pts.push(p); const q = stops[i + 1]; if (q && Math.floor(i / cols) !== Math.floor((i + 1) / cols)) { const a = W.isl[i], c = W.isl[i + 1], low = Math.max(...W.isl.filter((_, k) => Math.floor(k / cols) === Math.floor(i / cols)).map((s) => s.z + s.R)) + 3.4; pts.push(V(a.x, 0, low), V(c.x - c.R * 0.4, 0, low), V(c.x - c.R - 2, 0, c.z - c.R * 0.3)); } });
  W.stops = stops; W.path = pts.length > 1 ? new T.CatmullRomCurve3(pts, false, "catmullrom", 0.4) : null;
  let k = 0; if (W.path) { const L = W.path.getLength(), m = Math.min(260, Math.floor(L / 1.15)); for (let i = 0; i < m; i++) { const p = W.path.getPointAt(i / m); if (stops.some((s) => s.distanceTo(p) < 2)) continue; D.position.set(p.x, 0.03, p.z); D.scale.set(1, 0.6, 1); D.rotation.set(0, 0, 0); D.updateMatrix(); W.route.setMatrixAt(k++, D.matrix); } } W.route.count = k; W.route.instanceMatrix.needsUpdate = true;
  const xs = W.isl.flatMap((s) => [s.x - s.R, s.x + s.R]), zs = W.isl.flatMap((s) => [s.z - s.R, s.z + s.R]); W.mid = V((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2); W.span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 4;
  const S = W.sun.shadow.camera; S.left = S.bottom = -W.span * 1.15; S.right = S.top = W.span * 1.15; S.near = 1; S.far = 160; S.updateProjectionMatrix(); W.sun.target.position.copy(W.mid); W.sun.position.copy(W.mid).add(V(-26, 52, 24)); W.sun.updateMatrixWorld();
  const g = rand(5); W.gl = Array.from({ length: 130 }, () => [W.mid.x + (g() - 0.5) * W.span * 3.4, W.mid.z + (g() - 0.5) * W.span * 3.2, 0.5 + g() * 1.2, g() * 6.28]).filter(([x, z]) => !W.isl.some((s) => Math.hypot(x - s.x, z - s.z) < s.R * 1.3)); W.glints.count = W.gl.length;
  houses(true);
}
// a finger may also meet the air between the parts of a symbol: this unseen round body around it counts when nothing else is hit
const ZONE = cyl(1, 1, 1, 10);
// the symbols of a class whose file is here. On the map with all islands only the ones that were opened before have them
function symbols(s) {
  // clean: no snow lies on the symbols, white water or a white book cannot be read
  const f = loaded(s.c.id), i = W.isl.indexOf(s); if (!f || s.sym) return; s.sym = true;
  for (const h of W.house) if (h.s === i) { const p = s.spots[h.j], q = make(f, h.t.id, p.pr, W.sets[h.k].top * TALL, W.clean, W.glowing); if (!q) continue; q.y = s.H(p.px, p.pz); q.g.position.set(p.px, q.y, p.pz); q.g.rotation.y = 0.08; { const k = q.g.scale.x, z = new T.Mesh(ZONE, W.glowing); z.visible = false; z.userData.zone = true; z.scale.set(q.r / k, f.head[h.t.id].top + 0.3 / k, q.r / k); z.position.y = (f.head[h.t.id].top - 0.3 / k) / 2; q.g.add(z); } q.g.traverse((o) => (o.userData.house = h)); s.all.add(q.g); h.sym = q; }
  houses(true); W.warm = 20;
}
function setHouse(i, h = W.house[i]) {
  const s = W.isl[h.s], q = W.sets[h.k], z = h.size * (1 + h.up * 0.14); D.position.set(s.x + h.x, h.y + h.up * 0.35, s.z + h.z); D.rotation.set(0, h.turn, 0); D.scale.setScalar(z); D.updateMatrix(); for (const m of [q.body, q.win, q.roof]) m.setMatrixAt(h.i, D.matrix); if (h.sym) h.sym.g.position.y = h.sym.y + h.up * 0.3;
  D.position.x -= h.r * 0.36; D.position.y += q.top * 0.58 * z; D.position.z += h.r * 0.78; D.scale.setScalar(h.t.tone === "y" ? 0.62 + h.r * 0.16 : 0.0001);      // the tick lies on its own roof, above it it covered the symbol of the house behind
  D.updateMatrix(); W.flag.setMatrixAt(i, D.matrix);
}
function houses(all) {
  W.house.forEach((h, i) => { if (all || h.up || h.was) { setHouse(i); h.was = h.up; } }); for (const q of W.sets) if (q) for (const m of [q.body, q.win, q.roof]) { m.instanceMatrix.needsUpdate = true; if (all) m.computeBoundingSphere(); } W.flag.instanceMatrix.needsUpdate = true;
  if (all) { const p = []; D.rotation.set(0, 0, 0); W.house.forEach((h, i) => { const s = W.isl[h.s]; if (h.t.tone === "y" || h.t.tone === "h") p.push(s.x + h.x, h.y + 0.45, s.z + h.z + h.r * 0.8); D.position.set(s.x + h.x, h.y + 0.015, s.z + h.z); D.scale.setScalar(h.r * 1.18); D.updateMatrix(); W.soft.setMatrixAt(i, D.matrix); }); W.isl.forEach((s, i) => { D.position.set(s.x + s.slot.x, s.y0 + 0.012, s.z + s.slot.z); D.scale.setScalar(s.slot.r * 1.05); D.updateMatrix(); W.soft.setMatrixAt(W.house.length + i, D.matrix); }); W.house.forEach((h, i) => { const s = W.isl[h.s], q = h.sym; if (q) D.position.set(s.x + q.g.position.x, q.y + 0.014, s.z + q.g.position.z); D.scale.setScalar(q ? q.r * 1.3 : 0.0001); D.updateMatrix(); W.soft.setMatrixAt(W.house.length + W.isl.length + i, D.matrix); }); W.soft.instanceMatrix.needsUpdate = true; W.glow.geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3)); W.r.shadowMap.needsUpdate = true; }
}
// Kuzgun's backgrounds (html[data-bg]): light and water of the islands follow them. snow lies on everything flat, blossom turns every tree into a cherry tree
const DUSK = { gunbatimi: { sky: "#c3a0dc", low: "#54284c", sun: "#ffab78", dot: "#ffe3d3", shade: "#160827", off: "#43305c", glint: "#ffb98a", h: 0.4, s: 0.55, snow: 0 },
  kar: { sky: "#b4caf2", low: "#3a4668", sun: "#ffc2a4", dot: "#e6eefc", shade: "#0b1730", off: "#3d4c6b", glint: "#cfe0ff", h: 0.5, s: 0.75, snow: 0.92 }, sakura: { sky: "#e2b8d2", low: "#4a2c48", sun: "#ffc4a8", shade: "#1a0c1c", off: "#50344c", glint: "#ffd0c4", blossom: 1 },
  bogaz: { sky: "#8fb0dc", low: "#1e3350", sun: "#ffc488", dot: "#ffe2b0", shade: "#061424", off: "#2c4058", glint: "#ffcf8a", h: 0.6, s: 0.8 }, aurora: { sky: "#a9d6e6", low: "#16384a", sun: "#b6d8ff", dot: "#c8ffe8", shade: "#041018", off: "#28454f", glint: "#9ff5cf", h: 0.62, s: 0.95, snow: 0.8 } };
const scene = () => document.documentElement.dataset.bg || "", blossom = () => !!DUSK[scene()]?.blossom;
function snowy(m) {
  m.onBeforeCompile = (s) => { s.uniforms.snow = m.userData.snow = { value: m.userData.snow?.value || 0 };
    s.vertexShader = "varying float vUp;varying float vHi;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 uN=normal;vec4 uP=vec4(position,1.);\n#ifdef USE_INSTANCING\nuN=mat3(instanceMatrix)*uN;uP=instanceMatrix*uP;\n#endif\nvUp=normalize(mat3(modelMatrix)*uN).y;vHi=(modelMatrix*uP).y;");
    s.fragmentShader = "uniform float snow;varying float vUp;varying float vHi;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nfloat sand=smoothstep(.08,.3,diffuseColor.r-diffuseColor.b)*smoothstep(.5,.75,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,1.),snow*smoothstep(.3,.72,vUp)*smoothstep(.03,.16,vHi)*(1.-.8*sand)*(1.-.62*smoothstep(.34,.6,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))));"); };
  return m;
}
// day and night, and the windows
function paint() {
  const n = W.night, d = isDusk() || (W.dusk && n > 0), L = (W.dusk = d) ? { ...DUSK.gunbatimi, ...DUSK[scene()] } : { sky: "#86a6cc", low: "#1d3440", sun: "#a9c8f0", dot: "#7fa3ad", shade: "#0c4a5c", off: "#22363f", glint: "#ffffff", h: 0.72, s: 1.25 }, mix = (a, b) => col.set(a).lerp(new T.Color(b), n).clone();
  if (!W.mat.userData.snow) W.mat.userData.snow = { value: 0 }; W.mat.userData.snow.value = n * (L.snow || 0); W.hemi.color = mix("#ffffff", L.sky); W.hemi.groundColor = mix("#b6d3bf", L.low); W.hemi.intensity = 1.9 - n * L.h; W.sun.color = mix("#fff1d6", L.sun); W.sun.intensity = 2.3 - n * L.s; W.sea.material.color = mix("#0c4a5c", L.shade); W.sea.material.opacity = 0.2 + n * 0.15; W.glowMat.opacity = n * 0.95; W.beam.material.opacity = n * 0.3; W.pool.material.opacity = n * 0.5; W.spot.intensity = n * 4.2; W.glints.material.opacity = 0.6 - n * (d ? 0.1 : 0.42); W.glints.material.color = mix("#ffffff", L.glint); W.route.material.color = mix("#ffffff", L.dot); W.lamp.material.color = mix("#ffe9a8", "#fff3c8");
  for (const s of W.isl) { s.waves[0].material.opacity = 0.85 - n * 0.58; s.waves[1].material.opacity = 0.55 - n * 0.4; s.waves[2].material.opacity = 0.24 - n * 0.17; } W.gulls.forEach((g) => (g.visible = n < 0.5));
  const off = mix("#7d9ba3", L.off), on = mix("#ffcf4a", "#ffdc7a"), half = mix("#f0b766", "#c98b45"); W.house.forEach((h) => W.sets[h.k].win.setColorAt(h.i, h.t.tone === "y" ? on : h.t.tone === "h" ? half : off)); W.sets.forEach((q) => q && (q.win.instanceColor.needsUpdate = true)); W.glowing.color = mix("#9fc0c9", "#ffd98a");
}

// ---------- camera ----------
const aspect = () => W.w / W.h;
// the camera that shows all these points inside the picture
function fit(points, yaw, pitch, pad = 0.9) {
  const dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), c = new T.PerspectiveCamera(W.cam.fov, aspect(), 1, 500), p = V(), at = V(); points.forEach((q) => at.add(q)); at.multiplyScalar(1 / points.length); let d = 60;
  for (let i = 0; i < 14; i++) { c.position.copy(at).addScaledVector(dir, d); c.lookAt(at); c.updateMatrixWorld(); c.updateProjectionMatrix(); let a = 9, b = -9, e = 9, f = -9; for (const q of points) { p.copy(q).project(c); a = Math.min(a, p.x); b = Math.max(b, p.x); e = Math.min(e, p.y); f = Math.max(f, p.y); }
    const half = Math.tan((c.fov * Math.PI) / 360) * d, rt = V(1, 0, 0).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion); at.addScaledVector(rt, ((a + b) / 2) * half * aspect()); const k = ((e + f) / 2) * half; at.addScaledVector(V(-dir.x, 0, -dir.z).normalize(), k / Math.sin(pitch)); d *= Math.min(1.6, Math.max(0.6, Math.max(b - a, f - e) / 2 / pad)); }
  return { at, d, yaw, pitch };
}
// a house can hold several small topics of the same number
const find = (id) => W.house.find((h) => (h.t.ids || [h.t.id]).includes(id));
const shore = (s, low = 3.4, side = 1.06) => [V(s.x - s.R * side, 0, s.z), V(s.x + s.R * side, 0, s.z), V(s.x, 0, s.z + s.R + low), V(s.x, s.top, s.z - s.R * 0.5), V(s.x - s.R * 0.7, 1, s.z - s.R * 0.7), V(s.x + s.R * 0.7, 1, s.z - s.R * 0.7)];
function goal(o) {
  if (o.house) { const h = find(o.house); if (h) { const s = W.isl[h.s], x = s.x + h.x, z = s.z + h.z, w = h.r + 1.3; return fit([V(x - w, h.y, z), V(x + w, h.y, z), V(x, h.y + W.sets[h.k].top + 0.7, z), V(x, h.y - 0.2, z + 1.5)], 0.32, 0.5, 0.92); } }
  const s = o.focus && W.isl.find((x) => x.c.id === o.focus);
  if (s) return o.near ? fit([...shore(s, 3, 1.25), V(s.x - s.R - 2.5, 0, s.z), V(s.x + s.R + 2.5, 0, s.z)], 0.1, 0.62, 0.98) : fit([...shore(s, 3.6), V(s.x - s.R * 1.25, 0, s.z), V(s.x + s.R * 1.25, 0, s.z)], 0.22, 0.62, 0.95);
  const pts = W.isl.flatMap((x) => shore(x, 5)); return fit(pts, 0.1, aspect() > 1.3 ? 0.74 : 0.86, 0.94);
}
function fly(to, fast) { if (!W.view || fast || calm.matches) { W.view = { ...to, at: to.at.clone() }; W.trip = null; return; } W.trip = { a: { ...W.view, at: W.view.at.clone() }, b: to, t: performance.now(), ms: 1100 }; }
function camera(now) {
  if (W.trip) { const k = Math.min(1, (now - W.trip.t) / W.trip.ms), e = ease(k), { a, b } = W.trip, far = Math.sin(k * Math.PI) * Math.min(18, a.at.distanceTo(b.at) * 0.35); W.view = { at: a.at.clone().lerp(b.at, e), d: a.d + (b.d - a.d) * e + far, yaw: a.yaw + (b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e }; if (k === 1) W.trip = null; }
  const v = W.view, c = W.cam; c.position.set(v.at.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.d, v.at.y + Math.sin(v.pitch) * v.d, v.at.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.d); c.near = Math.max(1, v.d - 70); c.far = v.d + 130; c.lookAt(v.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---------- touch and mouse ----------
const GROUND = new T.Plane(new T.Vector3(0, 1, 0), 0), ray = new T.Raycaster(), ptr = new T.Vector2();
const hit = () => { const l = ray.intersectObjects([...W.sets.flatMap((q) => (q ? [q.body, q.roof] : [])), ...W.house.flatMap((h) => (h.sym ? [h.sym.g] : []))], true), h = l.find((x) => !x.object.userData.zone) || l[0]; return h ? h.object.userData.house || W.sets.find((q) => q && (q.body === h.object || q.roof === h.object)).l[h.instanceId] : null; };
function under(e) {
  const b = W.canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, W.cam);
  if (W.opt.focus && !W.opt.near) { const h = hit(); if (h && W.isl[h.s].c.id === W.opt.focus) return { house: W.house.indexOf(h) }; }
  const h = ray.intersectObjects(W.isl.map((s) => s.all), true)[0]; let o = h?.object; while (o && !W.isl.some((s) => s.all === o)) o = o.parent; const hh = o ? null : hit(), s = o ? W.isl.find((x) => x.all === o) : hh ? W.isl[hh.s] : null; return s ? { isl: s } : {};
}
export function hot(id) { if (!W) return; W.moved = performance.now(); W.hot = id; W.isl.forEach((s) => s.el.classList.toggle("hot", s.c.id === id)); document.querySelectorAll("[data-stop]").forEach((a) => a.classList.toggle("hot", a.dataset.stop === id)); }
export function lift(id) { if (!W) return; const h = id && find(id); W.hover = h ? W.house.indexOf(h) : null; tipFor(); }
function tipFor() { const h = W.hover !== null && W.house[W.hover]; W.tip.hidden = !h || !!W.opt.house; if (h) { W.tip.textContent = `${h.t.no ? h.t.no + " " : ""}${h.t.title}`; W.tip.href = h.t.href; W.tip.dataset.s = W.list[h.s].id; } document.querySelectorAll("a.tp.hot").forEach((a) => a.classList.remove("hot")); if (h) (document.querySelector(`a.tp[data-h="${h.t.id}"]`) || document.querySelector(`a.tp[href="${h.t.href}"]`))?.classList.add("hot"); }
function listen() {
  const c = W.canvas; let d = null;
  c.addEventListener("pointermove", (e) => { if (d) { const x = e.clientX - d.x; if (!d.go && Math.abs(x) > 6) { d.go = 1; c.setPointerCapture(e.pointerId); } if (d.go) W.moved = performance.now(); if (d.go && !W.opt.near && !W.trip) W.view.yaw = d.yaw - x * 0.006; return; } if (e.pointerType !== "mouse") return; W.ask = e; });
  c.addEventListener("pointerdown", (e) => { d = { x: e.clientX, y: e.clientY, yaw: W.view?.yaw || 0 }; });
  const end = (e) => { if (!d) return; const go = d.go, dx = e.clientX - d.x; d = null; if (e.type === "pointercancel") return; if (go) { if (W.opt.near && Math.abs(dx) > 36) step(dx < 0 ? 1 : -1); return; } const u = under(e);
    if (u.house !== undefined) { const h = W.house[u.house]; if (e.pointerType === "mouse" || W.hover === u.house) location.hash = h.t.href; else { W.hover = u.house; tipFor(); } } else if (u.isl && u.isl.c.id !== W.opt.focus) location.hash = u.isl.c.href; else if (u.isl && W.opt.near) location.hash = u.isl.c.href; else { W.hover = null; tipFor(); } };
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end); c.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; /* a finger leaves after every tap, the name must stay for the second tap */ W.ask = null; W.point = null; if (!d) { hot(null); W.hover = null; tipFor(); c.style.cursor = ""; } });
}
// on the phone a swipe goes to the next stop of the route
const own = (id) => { if (id) loadProps(id).then(() => { const s = W?.isl.find((x) => x.c.id === id); if (s) symbols(s); }); };      // the symbols of the island in front
export function step(n) { const i = W.isl.findIndex((s) => s.c.id === W.opt.focus), k = (i + n + W.isl.length) % W.isl.length; W.opt.focus = W.isl[k].c.id; fly(goal(W.opt)); own(W.opt.focus); W.opt.onStop?.(W.opt.focus); }

// ---------- every frame ----------
const focused = () => { try { return parent.document.hasFocus(); } catch { return document.hasFocus(); } };
function loop() {
  requestAnimationFrame(loop); if (!W.host?.isConnected || document.hidden || (window.__off && !(W.warm > 0)) || !W.seen || !W.gl || !W.gulls || !W.ferry || !W.spot || !W.stops) return; const now = performance.now(), busy = W.trip || W.party || W.ask || W.warm > 0 || W.hover !== W.wasHover || now - (W.moved || 0) < 900; if (W.ask) W.moved = now; if (focused()) W.seenAt = now; if (W.warm > 0) W.warm--;
  if (!busy && now - (W.seenAt || 0) > 2500) return; if (now - (W.last || 0) < (busy ? 15 : 31)) return;      // cool computer: 60 pictures a second only while something moves, 30 at rest, none when another window is used
  if (busy) speed(now); else W.n = W.sum = 0; const dt = Math.min(0.1, (now - (W.last || now)) / 1000); W.last = now; const t = calm.matches ? 3 : (now - W.t0) / 1000; W.wasHover = W.hover;
  if (Math.abs(W.night - W.toNight) > 0.001) { W.night += Math.sign(W.toNight - W.night) * Math.min(Math.abs(W.toNight - W.night), calm.matches ? 1 : dt * 2); paint(); W.warm = 4; }
  if (W.ask && W.view) { const u = under(W.ask); W.ask = null; W.point = ray.ray.intersectPlane(GROUND, V()); W.canvas.style.cursor = u.house !== undefined || u.isl ? "pointer" : "grab"; const h = u.house ?? null; if (h !== W.hover) { W.hover = h; tipFor(); } const id = u.isl?.c.id || null; if (id !== (W.hot || null)) hot(id); }
  let mv = false; W.house.forEach((h, i) => { const to = i === W.hover ? 1 : 0; if (h.up !== to && W.party?.i !== i) { h.up += (to - h.up) * Math.min(1, dt * 14); if (Math.abs(h.up - to) < 0.01) h.up = to; mv = true; } });
  if (W.party) { const k = (now - W.party.t) / 1000, h = W.house[W.party.i], s = W.isl[h.s]; h.up = k < 0 ? 0 : k < 1.5 ? Math.abs(Math.sin(k * 6.3)) * Math.exp(-k * 2) * 2.4 : 0; mv = true; W.sparks.visible = k > 0 && k < 1.6; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.max(0, k), v = 1.3 + (i % 5) * 0.35; D.position.set(s.x + h.x + Math.cos(a) * q * v, h.y + W.sets[h.k].top - 0.2 + q * (3 + (i % 4) * 0.5) - q * q * 3.2, s.z + h.z + Math.sin(a) * q * v); D.scale.setScalar(Math.max(0.001, 1.3 - q)); D.rotation.set(q * 5, i, 0); D.updateMatrix(); W.sparks.setMatrixAt(i, D.matrix); } W.sparks.instanceMatrix.needsUpdate = true; if (k > 0 && W.party.tone !== undefined) { h.t.tone = W.party.tone; W.party.tone = undefined; paint(); houses(true); } if (k > 1.8) { W.party = null; h.up = 0; } }
  if (mv) houses(); for (const h of W.house) if (h.sym) live(h.sym, h.t.tone === "y", dt);
  for (const s of W.isl) { s.update?.(t + s.phase, s.R); const w = 1 + Math.sin(t * 1.1 + s.phase) * 0.008; s.waves[0].scale.set(w, 1, w); const q = 1 + ((t * 0.12 + s.phase) % 1) * 0.06; s.waves[1].scale.set(q, 1, q); const to = W.hot === s.c.id ? 1 : 0; s.h = (s.h || 0) + (to - (s.h || 0)) * Math.min(1, dt * 10); }
  W.gl.forEach(([x, z, l, p], i) => { const a = Math.max(0, Math.sin(t * 0.7 + p)); D.position.set(x + Math.sin(t * 0.2 + p) * 0.5, 0.01, z); D.rotation.set(0, 0, 0); D.scale.set(l * a + 0.001, 1, 1); D.updateMatrix(); W.glints.setMatrixAt(i, D.matrix); }); W.glints.instanceMatrix.needsUpdate = true;
  W.gulls.forEach((g, i) => { const a = t * (0.16 + i * 0.02) + i * 1.7, r = W.span * (0.35 + i * 0.13); g.position.set(W.mid.x + Math.cos(a) * r, 6.5 + i * 0.7 + Math.sin(t + i) * 0.3, W.mid.z + Math.sin(a) * r * 0.8); g.rotation.y = -a; const f = Math.sin(t * 7 + i * 2) * 0.45 * (Math.sin(t * 0.8 + i) > 0 ? 1 : 0.15); g.children[0].rotation.z = f; g.children[1].rotation.z = -f; });
  // the ferry comes in and waits at the next exam
  { const s = W.isl[W.opt.stop || 0], e = ease(Math.min(1, (now - W.sail) / 4200)), p = W.stops[W.opt.stop || 0]; if (calm.matches) W.sail = 0; const x = p.x + (W.opt.near ? 1.9 : 2.1) + (1 - e) * 15, z = p.z + 0.15 + (1 - e) * 5; if (W.sailed !== e >= 1) { W.sailed = e >= 1; W.ferry.children[0].castShadow = W.sailed; W.r.shadowMap.needsUpdate = true; }      // the shadows are drawn once, on the way in it would stay behind without a ship
    W.ferry.position.set(x, 0.02 + Math.sin(t * 1.4) * 0.03, z); W.ferry.rotation.set(Math.sin(t * 1.1) * 0.025, Math.PI - (1 - e) * 0.34, Math.sin(t * 0.9) * 0.015); W.smoke.update(t, [x + 0.25, 1.95, z], [0.9, -0.2], 1.3); void s; }
  beam(t, dt);
  camera(now); W.r.render(W.scene, W.cam); tags();
}
// the lighthouse looks where you look: a house, the mouse, the class under the mouse in the list, on the phone the stop. Otherwise it turns slowly
const X1 = V(1, 0, 0), DIR = V(), TO = V();
function beam(t, dt) {
  const L = W.light.position, h = W.hover !== null && W.house[W.hover], s = W.isl.find((x) => x.c.id === (W.hot || (W.opt.near && W.opt.focus))); let r = 2.4;
  if (h) { const i = W.isl[h.s]; TO.set(i.x + h.x, h.y + 0.4, i.z + h.z); r = 1.7; } else if (W.point && Math.hypot(W.point.x - L.x, W.point.z - L.z) < 90) TO.copy(W.point).setY(s ? 0.6 : 0); else if (s) { TO.set(s.x, 0.6, s.z); r = s.R * 0.85; } else TO.set(L.x + Math.cos(t * 0.35) * 12, 0, L.z + Math.sin(t * 0.35) * 12);
  if (!W.aim) { W.aim = TO.clone(); W.ar = r; } const k = calm.matches ? 1 : Math.min(1, dt * 7); W.aim.lerp(TO, k); W.ar += (r - W.ar) * k;
  W.beam.position.set(L.x, 3.9, L.z); DIR.copy(W.aim).sub(W.beam.position); const len = Math.max(1, DIR.length()); DIR.divideScalar(len); W.beam.quaternion.setFromUnitVectors(X1, DIR); W.beam.scale.set(len, W.ar, W.ar);
  W.pool.position.set(W.aim.x, W.aim.y + 0.12, W.aim.z); W.pool.scale.setScalar(W.ar * 1.9); W.spot.position.copy(W.beam.position); W.spot.target.position.copy(W.aim); W.spot.angle = Math.min(1.2, Math.atan(W.ar / len) * 1.5); W.spot.target.updateMatrixWorld();
}
const P = V();
function tags() {
  const show = !W.opt.house && (!W.opt.focus || W.opt.near); W.isl.forEach((s) => { const e = s.el; if (!show || (W.opt.near && s.c.id !== W.opt.focus)) { e.hidden = true; return; } if (W.opt.near) { e.hidden = false; e.style.transform = "translate(12px,12px)"; return; } P.set(s.x - 1.6, 0, s.z + s.R + 3.7).project(W.cam); let x = ((P.x + 1) / 2) * W.w; const y = ((1 - P.y) / 2) * W.h, half = (s.half ||= e.offsetWidth / 2) + 8; if (x > half - 48 && x < W.w - half + 48) x = Math.min(W.w - half, Math.max(half, x)); e.hidden = P.z > 1 || x < -60 || x > W.w + 60 || y < -20 || y > W.h + 20; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
  if (!W.tip.hidden) { const h = W.house[W.hover], s = W.isl[h.s]; P.set(s.x + h.x, h.y + W.sets[h.k].top + (h.t.tone === "y" ? 1 : 0.5), s.z + h.z).project(W.cam); const half = W.tip.offsetWidth / 2 + 8, x = Math.min(W.w - half, Math.max(half, ((P.x + 1) / 2) * W.w)), y = Math.max(44, ((1 - P.y) / 2) * W.h); W.tip.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
}
// slow devices get fewer pixels instead of fewer pictures
function speed(now) { const d = now - (W.last || now); if (d <= 0 || d > 250) { W.n = W.sum = 0; return; } W.n = (W.n || 0) + 1; W.sum = (W.sum || 0) + d; if (W.n < 45) return; const ms = W.sum / W.n; W.n = W.sum = 0; if (ms > 21 && (W.q || 1) > 0.55) { W.q = (W.q || 1) * 0.82; W.w = 0; if (measure()) W.warm = 2; } }
function measure() { const w = W.host.clientWidth, h = W.host.clientHeight; if (!w || !h || (w === W.w && h === W.h)) return false; W.w = w; W.h = h; W.r.setPixelRatio(Math.max(0.9, Math.min(devicePixelRatio || 1, w < 600 ? 2 : 1.5) * (W.q || 1))); W.r.setSize(w, h); W.cam.aspect = w / h; if (!W.opt.focus) place(colsFor(W.isl.length, w / h)); else if (!W.cols) place(colsFor(W.isl.length, 1)); return true; }

// puts the town into a page. o: focus (a class), house (a topic), near (phone, one stop at a time), stop (where the ferry waits), party (topic that just got its light)
// eleven names on a phone need short ones
const SHORT = { tde: "Edebiyat", din: "Din", dte: "Design", lm: "Leader", calc: "Calc" };
export function mount(host, list, o = {}) {
  // the islands changed (an exam is over, or the other classes arrived later): build the town again, so no light goes to a wrong house
  const same = list.map((c) => c.id + ":" + c.topics.map((t) => t.id + t.size).join()).join("|") + blossom(); if (W && W.same !== same) { W.canvas.remove(); W.box.remove(); W.r.dispose(); W.r.forceContextLoss(); W = null; }
  if (!W) { build(list); W.same = same; } else list.forEach((c, i) => { W.list[i].sub = c.sub; c.topics.forEach((t, j) => (W.isl[i].c.topics[j].tone = t.tone)); });
  W.again = () => mount(host, list, o); W.opt = o; W.hover = null; W.hot = null; W.tip.hidden = true; W.isl.forEach((s, i) => { s.el.firstChild.textContent = (o.short && SHORT[s.c.id]) || s.c.name; s.el.lastChild.textContent = o.short ? "" : list[i].sub || ""; s.el.classList.remove("hot"); }); host.append(W.canvas, W.box); const first = !W.host; W.host = host; W.seen = true; W.w = 0; if (o.party) { const h = find(o.party); if (h) { const now = h.t.tone; h.t.tone = o.from ?? ""; W.party = { i: W.house.indexOf(h), t: performance.now() + (calm.matches ? 0 : 1000), tone: now }; } }
  if (first) W.sail = performance.now() + 300; measure(); paint(); houses(true); fly(goal(o), first); W.warm = 20; W.last = 0;
  W.isl.forEach(symbols); own(o.focus);
  const ro = new ResizeObserver(() => { if (W.host === host && measure()) { fly(goal(W.opt), true); W.warm = 10; } }); ro.observe(host); const io = new IntersectionObserver((l) => { if (W.host === host) W.seen = l[0].isIntersecting; }); io.observe(host);
  return () => { ro.disconnect(); io.disconnect(); };
}
export const peek = () => W; // for the tests
