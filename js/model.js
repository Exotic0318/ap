// A small 3D model inside a lesson: drag to turn it, move the slider or press a choice and see what changes.
// One file for each model in js/models, loaded only when it comes near the screen. Contract in docs/MODELS.md.
import { T, calm, isNight, isDusk, canGL, shadows } from "./kit.js";
import { onLeave } from "./ui.js";
import { text, esc } from "./draw.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), vec = (p) => (p.isVector3 ? p : V(...p));

// puts an empty place for the model behind the right block of a lesson. spec: {m: file, at: words in the heading of the block}
export function place(root, spec, lang) {
  if (!spec || !root || !canGL()) return;
  const all = [...root.querySelectorAll(":scope > .bl")], low = (x) => x.toLocaleLowerCase(lang === "tr" ? "tr" : "en"), b = all.find((e) => low(e.querySelector("h2,h3")?.textContent || "").includes(low(spec.at || "\0"))) || all[0];
  const f = document.createElement("section"); f.className = "mdl"; f.dataset.m = spec.m; b ? b.after(f) : root.prepend(f); let stop = null, gone = false;
  const eye = new IntersectionObserver(async (l) => { if (!l.some((e) => e.isIntersecting)) return; eye.disconnect(); try { const m = (await import(`./models/${spec.m}.js`)).default; if (!gone) stop = run(f, m); } catch (e) { console.error(e); f.remove(); } }, { rootMargin: "300px" });
  eye.observe(f); onLeave(() => { gone = true; eye.disconnect(); stop?.(); });
}

function run(f, m) {
  const v = Object.fromEntries((m.controls || []).map((c) => [c.id, c.value]));
  f.innerHTML = `<div class="mv"><canvas role="img" aria-label="${esc(m.alt)}"></canvas><div class="ml" aria-hidden="true"></div></div><div class="mc"><h2>${text(m.title)}</h2><p class="ms" role="status"></p>${(m.controls || []).map((c) => c.options ? `<div class="mp" role="group" aria-label="${esc(c.label)}">${c.options.map(([k, n]) => `<button type="button" data-c="${c.id}" data-v="${esc(k)}">${esc(n)}</button>`).join("")}</div>` : `<label class="mr"><span>${esc(c.label)}<b data-o="${c.id}"></b></span><input type="range" data-c="${c.id}" min="${c.min}" max="${c.max}" step="${c.step || "any"}" value="${c.value}"></label>`).join("")}</div>`;
  const box = f.querySelector(".mv"), canvas = f.querySelector("canvas"), tags = f.querySelector(".ml"), say = f.querySelector(".ms"), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 200);
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); r.shadowMap.enabled = true; r.shadowMap.type = shadows();
  const hemi = new T.HemisphereLight("#ffffff", "#b9c9a8", 1.9), sun = new T.DirectionalLight("#fff3da", 2.3), R = m.view.size || 6; sun.position.set(-R * 0.8, R * 1.7, R); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.1, far: R * 5 }); scene.add(hemi, sun, sun.target);
  const live = m.build({ T, scene, night: isNight(), calm: calm.matches }), at = vec(m.view.at || [0, 1, 0]); sun.target.position.copy(at);
  const view = { yaw: m.view.yaw ?? 0.5, pitch: m.view.pitch ?? 0.35 }, home = view.yaw, els = (live.labels || []).map((l) => { const e = document.createElement("span"); e.textContent = typeof l.text === "string" ? l.text : ""; if (l.cls) e.className = l.cls; tags.append(e); return e; });
  const tell = () => { const s = live.say(v); if (say.dataset.s !== s) { say.dataset.s = s; say.innerHTML = text(s); } for (const c of m.controls || []) { if (c.options) f.querySelectorAll(`[data-c="${c.id}"]`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v[c.id]))); else { const o = f.querySelector(`[data-o="${c.id}"]`), x = c.show ? c.show(v[c.id]) : ""; o.textContent = x; const r = f.querySelector(`input[data-c="${c.id}"]`); r.style.setProperty("--v", ((v[c.id] - c.min) / (c.max - c.min)) * 100 + "%"); if (x) r.setAttribute("aria-valuetext", x); } } };
  const wake = () => { warm = Math.max(warm, 90); if (!id) id = requestAnimationFrame(tick); };
  f.oninput = (e) => { const c = e.target.dataset.c; if (c) { v[c] = +e.target.value; tell(); wake(); } };
  f.onclick = (e) => { const b = e.target.closest("button[data-c]"); if (b) { v[b.dataset.c] = b.dataset.v; tell(); wake(); } };
  let w = 0, h = 0, id = 0, last = 0, t = 0, seen = true, warm = 60, d = null, done = false;
  const size = () => { w = box.clientWidth; h = box.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.setSize(w, h, false); cam.aspect = w / h; wake(); };
  canvas.onpointerdown = (e) => { d = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch }; }; canvas.onpointermove = (e) => { if (!d) return; const x = e.clientX - d.x; if (!d.go && Math.abs(x) > 6) { d.go = 1; canvas.setPointerCapture(e.pointerId); } if (!d.go) return; const lim = m.view.turn ?? Math.PI; view.yaw = Math.max(home - lim, Math.min(home + lim, d.yaw - x * 0.009)); if (e.pointerType === "mouse") view.pitch = Math.max(0.05, Math.min(1.2, d.pitch + (e.clientY - d.y) * 0.006)); wake(); }; canvas.onpointerup = canvas.onpointercancel = () => (d = null);
  const P = V();
  function tick(now) {
    id = 0; if (done) return; if (now - last < (warm > 0 ? 15 : 31)) { id = requestAnimationFrame(tick); return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt; if (warm > 0) warm--;
    live.update?.(t, dt, v);
    // the whole model fits in both directions, on a phone as well
    const fov = (cam.fov * Math.PI) / 180, need = Math.max(m.view.h || R, (m.view.w || R * 1.4) / cam.aspect), dist = need / 2 / Math.tan(fov / 2) + R * 0.35;
    cam.position.set(at.x + Math.sin(view.yaw) * Math.cos(view.pitch) * dist, at.y + Math.sin(view.pitch) * dist, at.z + Math.cos(view.yaw) * Math.cos(view.pitch) * dist); cam.far = dist + R * 6; cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.render(scene, cam);
    (live.labels || []).forEach((l, i) => { const e = els[i], on = !l.show || l.show(v); e.hidden = !on; if (!on) return; if (typeof l.text === "function") { const s = l.text(v); if (e.textContent !== s) e.textContent = s; } P.copy(vec(typeof l.at === "function" ? l.at(v) : l.at)).project(cam); const half = e.offsetWidth / 2 + 4, x = Math.max(half, Math.min(w - half, ((P.x + 1) / 2) * w)); e.style.transform = `translate(${x.toFixed(1)}px,${(((1 - P.y) / 2) * h).toFixed(1)}px) translate(-50%,-50%)`; });
    if (seen && !document.hidden && (!calm.matches || warm > 0)) id = requestAnimationFrame(tick);
  }
  const ro = new ResizeObserver(size), io = new IntersectionObserver((l) => { seen = l[0].isIntersecting; if (seen) wake(); }), vis = () => { if (!document.hidden) wake(); }; ro.observe(box); io.observe(box); document.addEventListener("visibilitychange", vis); tell(); size();
  // the moon button changes the colours of the light
  const paint = () => { const n = isNight(); hemi.intensity = n ? 1.35 : 1.9; sun.intensity = n ? 1.7 : 2.3; sun.color.set(n ? (isDusk() ? "#ffdcc2" : "#cfe0ff") : "#fff3da"); wake(); }, mo = new MutationObserver(paint); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); paint();
  return () => { done = true; cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); mo.disconnect(); document.removeEventListener("visibilitychange", vis); scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((x) => x.dispose()); }); r.dispose(); r.forceContextLoss(); };
}
