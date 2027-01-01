// The 3D harbor town: one island for every class, one house for every topic. It is the menu and the map of what you know.
// The picture is made once and moves from page to page, only the camera flies. The water is the page itself.
import { T, Kit, box, cyl, cone, ball, prism, lit, glowing, puffs, rand, ease, calm, isNight, isDusk } from "./kit.js";
import { LAND, ROOF, ferry, lighthouse } from "./landmarks.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = new T.Object3D(), col = new T.Color();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WALL = ["#fff7ea", "#fdebd3", "#f6f3ea", "#fbe3cf", "#eef1ea"];
let looping = false, W = null;                                       // the one world of this page

function island(c, seed) {
  const r = rand(seed), n = c.topics.length, slot = { x: 0, z: 0, r: 2.15 }; let R = 3.4, spots = [];
  for (; R < 12; R += 0.15) { spots = []; slot.z = -R * 0.5; let j = 0; for (let z = R * 0.72; z > -R * 0.8; z -= 1.62, j++) for (let x = -R + (j % 2 ? 0.75 : 0); x <= R; x += 1.5) if ((x / (R * 0.84)) ** 2 + (z / (R * 0.8)) ** 2 < 1 && Math.hypot(x - slot.x, (z - slot.z) * 1.1) > slot.r) spots.push([x, z]); if (spots.length >= n) break; }
  while (spots.length > n) { let k = 0; spots.forEach((s, i) => { if (Math.hypot(...s) > Math.hypot(...spots[k])) k = i; }); spots.splice(k, 1); }
  const rise = R * 0.36, H = (x, z) => 0.5 + rise * smooth(-0.75, 0.7, -z / R) - 0.25 * smooth(0.5, 1, Math.abs(x) / R), edge = (a) => R * (1 + 0.05 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 5 + seed * 2));
  const N = 44, ring = (f, y, free) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, e = edge(a) * f, x = Math.cos(a) * e, z = Math.sin(a) * e; return [x, free ? H(x, z) + y : y, z]; });
  const rows = [[ring(1.16, -0.5), "#dcc79a"], [ring(1.09, 0.06), "#efdcae"], [ring(1, 0.16), "#efdcae"], [ring(0.965, -0.12, 1), "#c9a67c"], [ring(0.94, 0, 1), "#8fbf6b"], [ring(0.7, 0.02, 1), "#97c873"], [ring(0.45, 0.02, 1), "#9fce79"], [ring(0.2, 0.02, 1), "#97c873"]];
  const pos = [], cl = [], tri = (a, b, d, c2) => { pos.push(...a, ...b, ...d); col.set(c2).offsetHSL(0, 0, (r() - 0.5) * 0.035); for (let i = 0; i < 3; i++) cl.push(col.r, col.g, col.b); };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) { const [a] = rows[k], [b, c2] = rows[k + 1], j = (i + 1) % N; tri(a[i], b[i], a[j], c2); tri(b[i], b[j], a[j], c2); }
  const last = rows[rows.length - 1][0]; for (let i = 0; i < N; i++) tri(last[i], [0, H(0, 0) + 0.02, 0], last[(i + 1) % N], "#9fce79");
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cl, 3));
  const k = new Kit().raw(g), y0 = H(slot.x, slot.z);
  // the pier, trees and a few rocks
  k.add(box(1.1, 0.12, 2.1), "#b5835a", [0, 0.3, R * 1.02 + 0.7]); for (const z of [0.1, 1.5]) for (const x of [-0.48, 0.48]) k.add(cyl(0.08, 0.08, 0.9, 6), "#7d563a", [x, 0.05, R * 1.02 + z]);
  for (let i = 0, t = 0; i < 9 + n * 0.5 && t < 400; t++) { const a = r() * 6.28, e = Math.sqrt(r()) * R * 0.9, x = Math.cos(a) * e, z = Math.sin(a) * e; if (Math.hypot(x - slot.x, z - slot.z) < slot.r + 0.1 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 0.82) || (Math.abs(x) < 0.7 && z > R * 0.7)) continue; i++; const y = H(x, z), s = 0.75 + r() * 0.5, q = r();
    if (q < 0.45) k.add(cone(0.24, 1.35, 6), q < 0.2 ? "#3f7f56" : "#4c8f5d", [x, y + 0.78 * s, z], [0, r() * 3, 0], s).add(cyl(0.05, 0.05, 0.3, 4), "#8a6242", [x, y + 0.1, z]);
    else k.add(cyl(0.06, 0.08, 0.5, 5), "#8a6242", [x, y + 0.2, z]).add(ball(0.4, 1), q > 0.86 ? "#f2a3a6" : q > 0.65 ? "#6fae5d" : "#5d9f58", [x, y + 0.66 * s, z], [r(), r() * 3, 0], [s, s * 0.9, s]); }
  const land = new Kit(), made = (LAND[c.id] || (() => ({})))(land, R), grp = new T.Group(); grp.position.set(slot.x, y0 - 0.12, slot.z); if (land.parts.length) grp.add(land.mesh(W.mat)); (made.parts || []).forEach((p) => grp.add(p));
  const all = new T.Group(); all.add(k.mesh(W.mat), grp); (made.sea || []).forEach((p) => all.add(p));
  // white water around the shore
  const foam = (a, b, o) => { const p = []; for (let i = 0; i < N; i++) { const u = (i / N) * Math.PI * 2, v = ((i + 1) / N) * Math.PI * 2, q = (w, f) => [Math.cos(w) * edge(w) * f, 0, Math.sin(w) * edge(w) * f]; p.push(...q(u, a), ...q(v, b), ...q(u, b), ...q(u, a), ...q(v, a), ...q(v, b)); } const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(p, 3)); const m = new T.Mesh(g2, new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide })); return m; };
  const shallow = foam(0.9, 1.42, 0.24), f1 = foam(1.08, 1.145, 0.85), f2 = foam(1.2, 1.225, 0.55); shallow.position.y = 0.005; f1.position.y = 0.02; f2.position.y = 0.015; all.add(shallow, f1, f2);
  return { c, R, H, spots, all, rise, waves: [f1, f2, shallow], update: made.update, top: y0 + 3, phase: r() * 6 };
}

// the order of the exams is a route over the water, the next one lies in front
function arrange(list, cols) {
  const gap = 7.9, rowsN = Math.ceil((list.length + 1) / cols); let z = 0; const at = [];
  for (let r = 0; r < rowsN; r++) { const row = []; for (let i = 0; i < cols; i++) { const k = r * cols + i; if (k <= list.length) row.push(k); } if (!row.length) continue; const big = Math.max(...row.map((k) => list[k]?.R || 2.2)); if (r) z -= big + gap; const flip = r % 2, wide = row.map((k) => (list[k]?.R || 2.2) * 2 + 3.6), sum = wide.reduce((a, b) => a + b, 0); let x = -sum / 2;
    row.forEach((k, i) => { const w = wide[i], cx = x + w / 2; x += w; at[k] = [(flip ? -1 : 1) * cx + (r % 2 ? 1.2 : -0.6), z + (i % 2 ? -1.4 : 0.5)]; }); z -= big; }
  return at;
}
const colsFor = (n, a) => (n < 6 ? (a > 0.8 ? 2 : 1) : a > 1.45 ? 4 : a > 0.72 ? 3 : 2);

function build(list) {
  W = { mat: lit(), list, night: isNight() ? 1 : 0, isl: [], labels: [], cols: 0, t0: performance.now(), hover: null, party: null };
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  W.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); W.r.setClearColor(0, 0); W.r.shadowMap.enabled = true; W.r.shadowMap.type = T.PCFShadowMap; W.r.shadowMap.autoUpdate = false;
  W.canvas = canvas; W.scene = new T.Scene(); W.cam = new T.PerspectiveCamera(26, 1, 1, 400); W.view = null;
  W.hemi = new T.HemisphereLight("#ffffff", "#b6d3bf", 1.9); W.sun = new T.DirectionalLight("#fff1d6", 2.3); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -0.0006; W.sun.shadow.normalBias = 0.05; W.scene.add(W.hemi, W.sun, W.sun.target);
  W.isl = list.map((c, i) => island(c, i * 7 + 3 + c.id.length)); W.isl.forEach((s) => W.scene.add(s.all));
  // houses: one drawing for walls, one for roofs, one for windows
  const N = list.reduce((a, c) => a + c.topics.length, 0), body = new Kit().add(box(0.9, 0.9, 0.76), "#ffffff", [0, 0.2, 0]).add(box(0.2, 0.34, 0.03), "#9a6a48", [0, 0.17, 0.385]).add(box(0.14, 0.4, 0.14), "#e9d9c6", [0.26, 0.98, -0.12]).geometry(), win = new Kit(); for (const x of [-0.28, 0.28]) win.add(box(0.2, 0.22, 0.03), "#ffffff", [x, 0.37, 0.385]); win.add(box(0.03, 0.22, 0.22), "#ffffff", [0.455, 0.36, 0]).add(box(0.03, 0.22, 0.22), "#ffffff", [-0.455, 0.36, 0]);
  const im = (g, m) => { const x = new T.InstancedMesh(g, m, N); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; W.scene.add(x); return x; };
  W.body = im(body, W.mat); W.roof = im(prism(1.1, 0.5, 0.98), new T.MeshLambertMaterial()); W.win = im(win.geometry(), new T.MeshBasicMaterial()); W.win.castShadow = false; W.roof.geometry.computeVertexNormals();
  W.flag = im(new Kit().add(cyl(0.34, 0.34, 0.1, 20), "#1f9d5b", [0, 1.62, 0], [Math.PI / 2, 0, 0]).add(box(0.09, 0.2, 0.06), "#ffffff", [-0.11, 1.57, 0.06], [0, 0, 0.78]).add(box(0.09, 0.38, 0.06), "#ffffff", [0.07, 1.63, 0.06], [0, 0, -0.68]).geometry(), new T.MeshBasicMaterial({ vertexColors: true })); W.flag.castShadow = false;
  W.house = []; W.isl.forEach((s, i) => s.c.topics.forEach((t, j) => W.house.push({ s: i, t, x: s.spots[j][0], z: s.spots[j][1], y: s.H(...s.spots[j]), turn: (rand(i * 99 + j)() - 0.5) * 0.3, size: 0.95 + rand(i * 31 + j)() * 0.16, up: 0, wall: WALL[(i * 3 + j * 7) % 5] })));
  W.house.forEach((h, i) => { W.body.setColorAt(i, col.set(h.wall)); W.roof.setColorAt(i, col.set(ROOF[list[h.s].id] || "#dd4a3c").offsetHSL(0, 0, ((i * 37) % 7) * 0.012 - 0.03)); });
  // warm light around the windows after dark
  { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,214,120,1)"); g.addColorStop(0.35, "rgba(255,190,90,.35)"); g.addColorStop(1, "rgba(255,180,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); W.glowMat = new T.PointsMaterial({ map: new T.CanvasTexture(c), size: 3, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }); W.glow = new T.Points(new T.BufferGeometry(), W.glowMat); W.glow.frustumCulled = false; W.scene.add(W.glow); }
  const sea = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: "#0c4a5c", opacity: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; W.sea = sea; W.scene.add(sea);
  const gl = new T.PlaneGeometry(1, 0.07); gl.rotateX(-Math.PI / 2); W.glints = new T.InstancedMesh(gl, new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }), 130); W.glints.frustumCulled = false; W.scene.add(W.glints);
  W.route = new T.InstancedMesh(ball(0.13, 1), new T.MeshLambertMaterial({ color: "#ffffff" }), 260); W.route.frustumCulled = false; W.scene.add(W.route);
  W.ferry = ferry(); W.scene.add(W.ferry); W.smoke = puffs(6, "#ffffff", 0.17); W.scene.add(W.smoke.mesh);
  const lh = lighthouse(); W.light = lh.group; W.lamp = lh.lamp; W.scene.add(lh.group);
  // the light of the lighthouse: a cone from the lamp, a round spot on the ground and a real light that falls on the houses
  { const g = new T.ConeGeometry(1, 1, 28, 1, true); g.translate(0, -0.5, 0); g.rotateZ(Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getX(i) < 0.5 ? 1 : 0.22, i * 3, i * 3 + 3); g.setAttribute("color", new T.BufferAttribute(c, 3));
    const m = { color: "#ffdf9a", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }; W.beam = new T.Mesh(g, new T.MeshBasicMaterial({ ...m, vertexColors: true })); W.beam.frustumCulled = false;
    const q = new T.PlaneGeometry(2, 2); q.rotateX(-Math.PI / 2); W.pool = new T.Mesh(q, new T.MeshBasicMaterial({ ...m, map: W.glowMat.map })); W.spot = new T.SpotLight("#ffd48a", 0, 0, 0.2, 0.75, 0); W.aim = null; W.scene.add(W.beam, W.pool, W.spot, W.spot.target); }
  W.gulls = [0, 1, 2, 3].map(() => { const g = new T.Group(), wing = (s) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.14, s * 0.62, 0.05, -0.08], 3)); b.computeVertexNormals(); return new T.Mesh(b, new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide })); }; g.add(wing(1), wing(-1)); W.scene.add(g); return g; });
  W.sparks = new T.InstancedMesh(new T.IcosahedronGeometry(0.09, 0), new T.MeshBasicMaterial({ color: "#ffd65a" }), 26); W.sparks.visible = false; W.sparks.frustumCulled = false; W.scene.add(W.sparks);
  W.box = document.createElement("div"); W.box.className = "lbs"; W.tip = document.createElement("a"); W.tip.className = "tipx"; W.tip.hidden = true;
  W.isl.forEach((s) => { const a = document.createElement("a"); a.className = "lb"; a.href = s.c.href; a.dataset.s = s.c.id; a.innerHTML = `<b></b><small></small>`; a.firstChild.textContent = s.c.name; W.box.append(a); s.el = a; a.onpointerenter = () => hot(s.c.id); a.onpointerleave = () => hot(null); });
  W.box.append(W.tip); listen(); new MutationObserver(() => { if (W) { W.toNight = isNight() ? 1 : 0; W.warm = 60; } }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  W.toNight = W.night; paint(); if (!looping) { looping = true; loop(); }
}

function place(cols) {
  if (W.cols === cols) return; W.cols = cols; const at = arrange(W.isl, cols), n = W.isl.length;
  W.isl.forEach((s, i) => { [s.x, s.z] = at[i]; s.all.position.set(s.x, 0, s.z); }); W.light.position.set(at[n][0], 0, at[n][1]);
  const stops = W.isl.map((s) => V(s.x + 2.2, 0, s.z + s.R + 1.6)), pts = []; stops.forEach((p, i) => { pts.push(p); const q = stops[i + 1]; if (q && Math.floor(i / cols) !== Math.floor((i + 1) / cols)) { const a = W.isl[i], side = a.x > 0 ? 1 : -1; pts.push(V(a.x + side * (a.R + 1.9), 0, a.z + 0.5)); } });
  W.stops = stops; W.path = pts.length > 1 ? new T.CatmullRomCurve3(pts, false, "catmullrom", 0.4) : null;
  let k = 0; if (W.path) { const L = W.path.getLength(), m = Math.min(260, Math.floor(L / 1.15)); for (let i = 0; i < m; i++) { const p = W.path.getPointAt(i / m); if (stops.some((s) => s.distanceTo(p) < 2)) continue; D.position.set(p.x, 0.03, p.z); D.scale.set(1, 0.6, 1); D.rotation.set(0, 0, 0); D.updateMatrix(); W.route.setMatrixAt(k++, D.matrix); } } W.route.count = k; W.route.instanceMatrix.needsUpdate = true;
  const xs = W.isl.flatMap((s) => [s.x - s.R, s.x + s.R]), zs = W.isl.flatMap((s) => [s.z - s.R, s.z + s.R]); W.mid = V((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2); W.span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 4;
  const S = W.sun.shadow.camera; S.left = S.bottom = -W.span * 1.15; S.right = S.top = W.span * 1.15; S.near = 1; S.far = 160; S.updateProjectionMatrix(); W.sun.target.position.copy(W.mid); W.sun.position.copy(W.mid).add(V(-26, 52, 24)); W.sun.updateMatrixWorld();
  const g = rand(5); W.gl = Array.from({ length: 130 }, () => [W.mid.x + (g() - 0.5) * W.span * 3.4, W.mid.z + (g() - 0.5) * W.span * 3.2, 0.5 + g() * 1.2, g() * 6.28]).filter(([x, z]) => !W.isl.some((s) => Math.hypot(x - s.x, z - s.z) < s.R * 1.3)); W.glints.count = W.gl.length;
  houses(true);
}
function setHouse(i, h = W.house[i]) {
  const s = W.isl[h.s]; D.position.set(s.x + h.x, h.y + h.up * 0.35, s.z + h.z); D.rotation.set(0, h.turn, 0); D.scale.setScalar(h.size * (1 + h.up * 0.22)); D.updateMatrix(); W.body.setMatrixAt(i, D.matrix); W.win.setMatrixAt(i, D.matrix);
  D.translateY(0.65 * D.scale.x); D.updateMatrix(); W.roof.setMatrixAt(i, D.matrix); D.translateY(-0.65 * D.scale.x); if (h.t.tone !== "y") D.scale.setScalar(0.0001); D.updateMatrix(); W.flag.setMatrixAt(i, D.matrix);
}
function houses(all) { W.house.forEach((h, i) => { if (all || h.up || h.was) { setHouse(i); h.was = h.up; } }); for (const m of [W.body, W.win, W.roof, W.flag]) { m.instanceMatrix.needsUpdate = true; if (all) m.computeBoundingSphere(); } if (all) { const p = []; W.house.forEach((h) => { if (h.t.tone === "y" || h.t.tone === "h") { const s = W.isl[h.s]; p.push(s.x + h.x, h.y + 0.4, s.z + h.z + 0.55); } }); W.glow.geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3)); W.r.shadowMap.needsUpdate = true; } }
// day and night, and the windows
function paint() {
  const n = W.night, d = isDusk() || (W.dusk && n > 0), L = (W.dusk = d) ? { sky: "#c3a0dc", low: "#54284c", sun: "#ffab78", dot: "#ffe3d3", shade: "#160827", off: "#43305c", glint: "#ffb98a", h: 0.62, s: 0.55 } : { sky: "#86a6cc", low: "#1d3440", sun: "#a9c8f0", dot: "#7fa3ad", shade: "#0c4a5c", off: "#22363f", glint: "#ffffff", h: 0.72, s: 1.25 }, mix = (a, b) => col.set(a).lerp(new T.Color(b), n).clone();
  W.hemi.color = mix("#ffffff", L.sky); W.hemi.groundColor = mix("#b6d3bf", L.low); W.hemi.intensity = 1.9 - n * L.h; W.sun.color = mix("#fff1d6", L.sun); W.sun.intensity = 2.3 - n * L.s; W.sea.material.color = mix("#0c4a5c", L.shade); W.sea.material.opacity = 0.2 + n * 0.15; W.glowMat.opacity = n * 0.95; W.beam.material.opacity = n * 0.3; W.pool.material.opacity = n * 0.5; W.spot.intensity = n * 4.2; W.glints.material.opacity = 0.6 - n * (d ? 0.1 : 0.42); W.glints.material.color = mix("#ffffff", L.glint); W.route.material.color = mix("#ffffff", L.dot); W.lamp.material.color = mix("#ffe9a8", "#fff3c8");
  for (const s of W.isl) { s.waves[0].material.opacity = 0.85 - n * 0.58; s.waves[1].material.opacity = 0.55 - n * 0.4; s.waves[2].material.opacity = 0.24 - n * 0.17; } W.gulls.forEach((g) => (g.visible = n < 0.5));
  const off = mix("#7d9ba3", L.off), on = mix("#ffcf4a", "#ffdc7a"), half = mix("#f0b766", "#c98b45"); W.house.forEach((h, i) => W.win.setColorAt(i, h.t.tone === "y" ? on : h.t.tone === "h" ? half : off)); W.win.instanceColor.needsUpdate = true;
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
const shore = (s, low = 3.4, side = 1.06) => [V(s.x - s.R * side, 0, s.z), V(s.x + s.R * side, 0, s.z), V(s.x, 0, s.z + s.R + low), V(s.x, s.top, s.z - s.R * 0.5), V(s.x - s.R * 0.7, 1, s.z - s.R * 0.7), V(s.x + s.R * 0.7, 1, s.z - s.R * 0.7)];
function goal(o) {
  if (o.house) { const i = W.house.findIndex((h) => h.t.id === o.house), h = W.house[i]; if (h) { const s = W.isl[h.s], x = s.x + h.x, z = s.z + h.z; return fit([V(x - 2.1, h.y, z), V(x + 2.1, h.y, z), V(x, h.y + 2.2, z), V(x, h.y - 0.2, z + 1.4)], 0.32, 0.5, 0.92); } }
  const s = o.focus && W.isl.find((x) => x.c.id === o.focus);
  if (s) return o.near ? fit([...shore(s, 3, 1.25), V(s.x - s.R - 2.5, 0, s.z), V(s.x + s.R + 2.5, 0, s.z)], 0.1, 0.62, 0.98) : fit([...shore(s, 3.6), V(s.x - s.R * 1.25, 0, s.z), V(s.x + s.R * 1.25, 0, s.z)], 0.22, 0.62, 0.95);
  const pts = W.isl.flatMap((x) => shore(x, 5)); return fit(pts, 0.1, aspect() > 1.3 ? 0.74 : 0.86, 0.96);
}
function fly(to, fast) { if (!W.view || fast || calm.matches) { W.view = { ...to, at: to.at.clone() }; W.trip = null; return; } W.trip = { a: { ...W.view, at: W.view.at.clone() }, b: to, t: performance.now(), ms: 1100 }; }
function camera(now) {
  if (W.trip) { const k = Math.min(1, (now - W.trip.t) / W.trip.ms), e = ease(k), { a, b } = W.trip, far = Math.sin(k * Math.PI) * Math.min(18, a.at.distanceTo(b.at) * 0.35); W.view = { at: a.at.clone().lerp(b.at, e), d: a.d + (b.d - a.d) * e + far, yaw: a.yaw + (b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e }; if (k === 1) W.trip = null; }
  const v = W.view, c = W.cam; c.position.set(v.at.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.d, v.at.y + Math.sin(v.pitch) * v.d, v.at.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.d); c.near = Math.max(1, v.d - 70); c.far = v.d + 130; c.lookAt(v.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---------- touch and mouse ----------
const GROUND = new T.Plane(new T.Vector3(0, 1, 0), 0), ray = new T.Raycaster(), ptr = new T.Vector2();
function under(e) {
  const b = W.canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, W.cam);
  if (W.opt.focus && !W.opt.near) { const h = ray.intersectObjects([W.body, W.roof])[0]; if (h && W.isl[W.house[h.instanceId].s].c.id === W.opt.focus) return { house: h.instanceId }; }
  const h = ray.intersectObjects(W.isl.map((s) => s.all), true)[0]; let o = h?.object; while (o && !W.isl.some((s) => s.all === o)) o = o.parent; const hh = ray.intersectObject(W.body)[0]; const s = o ? W.isl.find((x) => x.all === o) : hh ? W.isl[W.house[hh.instanceId].s] : null; return s ? { isl: s } : {};
}
export function hot(id) { if (!W) return; W.hot = id; W.isl.forEach((s) => s.el.classList.toggle("hot", s.c.id === id)); document.querySelectorAll("[data-stop]").forEach((a) => a.classList.toggle("hot", a.dataset.stop === id)); }
export function lift(id) { if (!W) return; const i = id ? W.house.findIndex((h) => h.t.id === id) : -1; W.hover = i < 0 ? null : i; tipFor(); }
function tipFor() { const h = W.hover !== null && W.house[W.hover]; W.tip.hidden = !h || !!W.opt.house; if (h) { W.tip.textContent = h.t.title; W.tip.href = h.t.href; W.tip.dataset.s = W.list[h.s].id; } document.querySelectorAll("a.tp.hot").forEach((a) => a.classList.remove("hot")); if (h) document.querySelector(`a.tp[href="${h.t.href}"]`)?.classList.add("hot"); }
function listen() {
  const c = W.canvas; let d = null;
  c.addEventListener("pointermove", (e) => { if (d) { const x = e.clientX - d.x; if (!d.go && Math.abs(x) > 6) { d.go = 1; c.setPointerCapture(e.pointerId); } if (d.go && !W.opt.near && !W.trip) W.view.yaw = d.yaw - x * 0.006; return; } if (e.pointerType !== "mouse") return; W.ask = e; });
  c.addEventListener("pointerdown", (e) => { d = { x: e.clientX, y: e.clientY, yaw: W.view?.yaw || 0 }; });
  const end = (e) => { if (!d) return; const go = d.go, dx = e.clientX - d.x; d = null; if (e.type === "pointercancel") return; if (go) { if (W.opt.near && Math.abs(dx) > 36) step(dx < 0 ? 1 : -1); return; } const u = under(e);
    if (u.house !== undefined) { const h = W.house[u.house]; if (e.pointerType === "mouse" || W.hover === u.house) location.hash = h.t.href; else { W.hover = u.house; tipFor(); } } else if (u.isl && u.isl.c.id !== W.opt.focus) location.hash = u.isl.c.href; else if (u.isl && W.opt.near) location.hash = u.isl.c.href; else { W.hover = null; tipFor(); } };
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end); c.addEventListener("pointerleave", () => { W.ask = null; W.point = null; if (!d) { hot(null); W.hover = null; tipFor(); c.style.cursor = ""; } });
}
// on the phone a swipe goes to the next stop of the route
export function step(n) { const i = W.isl.findIndex((s) => s.c.id === W.opt.focus), k = (i + n + W.isl.length) % W.isl.length; W.opt.focus = W.isl[k].c.id; fly(goal(W.opt)); W.opt.onStop?.(W.opt.focus); }

// ---------- every frame ----------
function loop() {
  requestAnimationFrame(loop); if (!W.host?.isConnected || document.hidden || !W.seen || !W.gl || !W.gulls || !W.ferry || !W.spot || !W.stops) return; const now = performance.now(), busy = W.trip || W.party || W.ask || W.warm > 0 || W.hover !== W.wasHover; if (W.warm > 0) W.warm--;
  if (!busy && now - (W.last || 0) < 30) return; const dt = Math.min(0.1, (now - (W.last || now)) / 1000); W.last = now; const t = calm.matches ? 3 : (now - W.t0) / 1000; W.wasHover = W.hover;
  if (Math.abs(W.night - W.toNight) > 0.001) { W.night += Math.sign(W.toNight - W.night) * Math.min(Math.abs(W.toNight - W.night), calm.matches ? 1 : dt * 2); paint(); W.warm = 4; }
  if (W.ask && W.view) { const u = under(W.ask); W.ask = null; W.point = ray.ray.intersectPlane(GROUND, V()); W.canvas.style.cursor = u.house !== undefined || u.isl ? "pointer" : "grab"; const h = u.house ?? null; if (h !== W.hover) { W.hover = h; tipFor(); } const id = u.isl?.c.id || null; if (id !== (W.hot || null)) hot(id); }
  let mv = false; W.house.forEach((h, i) => { const to = i === W.hover ? 1 : 0; if (h.up !== to && W.party?.i !== i) { h.up += (to - h.up) * Math.min(1, dt * 14); if (Math.abs(h.up - to) < 0.01) h.up = to; mv = true; } });
  if (W.party) { const k = (now - W.party.t) / 1000, h = W.house[W.party.i], s = W.isl[h.s]; h.up = k < 0 ? 0 : k < 1.5 ? Math.abs(Math.sin(k * 6.3)) * Math.exp(-k * 2) * 2.4 : 0; mv = true; W.sparks.visible = k > 0 && k < 1.6; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.max(0, k), v = 1.3 + (i % 5) * 0.35; D.position.set(s.x + h.x + Math.cos(a) * q * v, h.y + 1.3 + q * (3 + (i % 4) * 0.5) - q * q * 3.2, s.z + h.z + Math.sin(a) * q * v); D.scale.setScalar(Math.max(0.001, 1.3 - q)); D.rotation.set(q * 5, i, 0); D.updateMatrix(); W.sparks.setMatrixAt(i, D.matrix); } W.sparks.instanceMatrix.needsUpdate = true; if (k > 0 && W.party.tone !== undefined) { h.t.tone = W.party.tone; W.party.tone = undefined; paint(); houses(true); } if (k > 1.8) { W.party = null; h.up = 0; } }
  if (mv) houses();
  for (const s of W.isl) { s.update?.(t + s.phase); const w = 1 + Math.sin(t * 1.1 + s.phase) * 0.008; s.waves[0].scale.set(w, 1, w); const q = 1 + ((t * 0.12 + s.phase) % 1) * 0.06; s.waves[1].scale.set(q, 1, q); const to = W.hot === s.c.id ? 1 : 0; s.h = (s.h || 0) + (to - (s.h || 0)) * Math.min(1, dt * 10); }
  W.gl.forEach(([x, z, l, p], i) => { const a = Math.max(0, Math.sin(t * 0.7 + p)); D.position.set(x + Math.sin(t * 0.2 + p) * 0.5, 0.01, z); D.rotation.set(0, 0, 0); D.scale.set(l * a + 0.001, 1, 1); D.updateMatrix(); W.glints.setMatrixAt(i, D.matrix); }); W.glints.instanceMatrix.needsUpdate = true;
  W.gulls.forEach((g, i) => { const a = t * (0.16 + i * 0.02) + i * 1.7, r = W.span * (0.35 + i * 0.13); g.position.set(W.mid.x + Math.cos(a) * r, 6.5 + i * 0.7 + Math.sin(t + i) * 0.3, W.mid.z + Math.sin(a) * r * 0.8); g.rotation.y = -a; const f = Math.sin(t * 7 + i * 2) * 0.45 * (Math.sin(t * 0.8 + i) > 0 ? 1 : 0.15); g.children[0].rotation.z = f; g.children[1].rotation.z = -f; });
  // the ferry comes in and waits at the next exam
  { const s = W.isl[W.opt.stop || 0], e = ease(Math.min(1, (now - W.sail) / 4200)), p = W.stops[W.opt.stop || 0]; if (calm.matches) W.sail = 0; const x = p.x + (W.opt.near ? 1.9 : 2.1) + (1 - e) * 15, z = p.z + 0.15 + (1 - e) * 5; W.ferry.position.set(x, 0.02 + Math.sin(t * 1.4) * 0.03, z); W.ferry.rotation.set(Math.sin(t * 1.1) * 0.025, Math.PI - (1 - e) * 0.34, Math.sin(t * 0.9) * 0.015); W.smoke.update(t, [x + 0.25, 1.95, z], [0.9, -0.2], 1.3); void s; }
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
  const show = !W.opt.house && (!W.opt.focus || W.opt.near); W.isl.forEach((s) => { const e = s.el; if (!show || (W.opt.near && s.c.id !== W.opt.focus)) { e.hidden = true; return; } if (W.opt.near) { e.hidden = false; e.style.transform = "translate(12px,12px)"; return; } P.set(s.x - 1.6, 0, s.z + s.R + 3.7).project(W.cam); const x = ((P.x + 1) / 2) * W.w, y = ((1 - P.y) / 2) * W.h; e.hidden = P.z > 1 || x < -60 || x > W.w + 60 || y < -20 || y > W.h + 20; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
  if (!W.tip.hidden) { const h = W.house[W.hover], s = W.isl[h.s]; P.set(s.x + h.x, h.y + 1.75, s.z + h.z).project(W.cam); const half = W.tip.offsetWidth / 2 + 8, x = Math.min(W.w - half, Math.max(half, ((P.x + 1) / 2) * W.w)), y = Math.max(44, ((1 - P.y) / 2) * W.h); W.tip.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
}
function measure() { const w = W.host.clientWidth, h = W.host.clientHeight; if (!w || !h || (w === W.w && h === W.h)) return false; W.w = w; W.h = h; W.r.setPixelRatio(Math.min(devicePixelRatio || 1, w < 600 ? 2 : 1.75)); W.r.setSize(w, h); W.cam.aspect = w / h; if (!W.opt.focus) place(colsFor(W.isl.length, w / h)); else if (!W.cols) place(colsFor(W.isl.length, 1)); return true; }

// puts the town into a page. o: focus (a class), house (a topic), near (phone, one stop at a time), stop (where the ferry waits), party (topic that just got its light)
export function mount(host, list, o = {}) {
  // the islands changed (an exam is over, or the other classes arrived later): build the town again, so no light goes to a wrong house
  const same = list.map((c) => c.id + ":" + c.topics.map((t) => t.id).join()).join("|"); if (W && W.same !== same) { W.canvas.remove(); W.box.remove(); W.r.dispose(); W.r.forceContextLoss(); W = null; }
  if (!W) { build(list); W.same = same; } else list.forEach((c, i) => { W.list[i].sub = c.sub; c.topics.forEach((t, j) => (W.isl[i].c.topics[j].tone = t.tone)); });
  W.opt = o; W.hover = null; W.hot = null; W.tip.hidden = true; W.isl.forEach((s, i) => { s.el.lastChild.textContent = list[i].sub || ""; s.el.classList.remove("hot"); }); host.append(W.canvas, W.box); const first = !W.host; W.host = host; W.seen = true; W.w = 0; if (o.party) { const h = W.house.find((x) => x.t.id === o.party); if (h) { const now = h.t.tone; h.t.tone = o.from ?? ""; W.party = { i: W.house.indexOf(h), t: performance.now() + (calm.matches ? 0 : 1000), tone: now }; } }
  if (first) W.sail = performance.now() + 300; measure(); paint(); houses(true); fly(goal(o), first); W.warm = 20; W.last = 0;
  const ro = new ResizeObserver(() => { if (W.host === host && measure()) { fly(goal(W.opt), true); W.warm = 10; } }); ro.observe(host); const io = new IntersectionObserver((l) => { if (W.host === host) W.seen = l[0].isIntersecting; }); io.observe(host);
  return () => { ro.disconnect(); io.disconnect(); };
}
