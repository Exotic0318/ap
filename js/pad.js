// The drawing pad under a question. Pencil, finger, mouse or the Mac trackpad.
// Every question keeps its own drawing until the page closes. Points are saved as parts of the pad's width, so a turn of the iPad keeps them.
// Trackpad mode needs the small APPad app (ap-hub/mac). It sends finger positions to ws://127.0.0.1:47812 as 0..1 numbers.
import { icon } from "./icons.js";
import { toast } from "./ui.js";

const PORT = 47812, isMac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const drawings = new Map();
let key = "", tool = "pen", penSeen = false, stroke = null, tp = null, tpStroke = null, aim = null, aimPt = null, who = 0;

const box = document.createElement("section"); box.className = "pad"; box.setAttribute("aria-label", "Drawing pad");
box.innerHTML = `<div class="padbar"><button class="ib on" data-tool="pen" aria-pressed="true" aria-label="Pen" title="Pen">${icon("pencil")}</button><button class="ib" data-tool="eraser" aria-pressed="false" aria-label="Eraser" title="Eraser">${icon("eraser")}</button>${isMac ? `<button class="ib wide" data-act="tp" aria-pressed="false">${icon("touchpad")}<span>Trackpad</span></button>` : ""}<i></i><button class="ib" data-act="undo" aria-label="Undo" title="Undo">${icon("undo")}</button><button class="ib" data-act="clear" aria-label="Clear" title="Clear">${icon("trash")}</button></div><div class="paper"><canvas></canvas><div class="tpm"></div><p class="tpn" role="status" hidden>Esc to stop</p></div>`;
const paper = box.querySelector(".paper"), cv = box.querySelector("canvas"), x = cv.getContext("2d"), mark = box.querySelector(".tpm");
const mine = () => { if (!drawings.has(key)) drawings.set(key, []); return drawings.get(key); };
let W = 0, H = 0;

function fit() {
  const w = paper.clientWidth, h = paper.clientHeight, d = devicePixelRatio || 1; if (!w || !h) return;
  W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); x.setTransform(d, 0, 0, d, 0, 0); redraw();
}
function ink(s, from = 1) {
  x.strokeStyle = x.fillStyle = getComputedStyle(cv).getPropertyValue("--pen").trim(); x.lineCap = x.lineJoin = "round";
  if (s.length === 1) { x.beginPath(); x.arc(s[0].x * W, s[0].y * W, 1.6, 0, 7); x.fill(); }
  for (let i = from; i < s.length; i++) { const a = s[i - 1], b = s[i]; x.lineWidth = 1.2 + 2.4 * b.p; x.beginPath(); x.moveTo(a.x * W, a.y * W); x.lineTo(b.x * W, b.y * W); x.stroke(); }
}
function redraw() { x.clearRect(0, 0, W, H); for (const s of mine()) if (!s.cleared) ink(s); }
const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / W, y: (e.clientY - r.top) / W, p: e.pointerType === "pen" ? e.pressure || 0.5 : 0.5 }; };
// The eraser takes the whole line it touches.
function rub(p, r = 12) { const l = mine(), n = l.length; for (let i = n - 1; i >= 0; i--) if (!l[i].cleared && l[i].some((q) => Math.hypot(q.x - p.x, q.y - p.y) * W < r)) l.splice(i, 1); if (l.length !== n) redraw(); }

cv.addEventListener("pointerdown", (e) => {
  if (e.button) return; if (e.pointerType === "pen") penSeen = true;
  if (stroke || (penSeen && e.pointerType === "touch")) return;      // the hand that rests on the screen
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* it still draws */ }
  who = e.pointerId; const p = at(e); if (tool === "eraser") { stroke = "rub"; rub(p); } else { stroke = [p]; mine().push(stroke); ink(stroke); }
});
cv.addEventListener("pointermove", (e) => {
  if (!stroke || who !== e.pointerId) return;
  const l = e.getCoalescedEvents?.() || []; for (const v of l.length ? l : [e]) { const p = at(v); if (stroke === "rub") rub(p); else { stroke.push(p); ink(stroke, stroke.length - 1); } }
});
for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, (e) => { if (e.pointerId === who) stroke = null; });
// Safari on iPad reads two quick pencil lines as a double tap and drops the second one, unless this is stopped.
for (const n of ["touchstart", "touchmove", "touchend"]) cv.addEventListener(n, (e) => e.cancelable && e.preventDefault(), { passive: false });

function undo() { const l = mine(), top = l[l.length - 1]; if (top?.wipe) { l.pop(); l.forEach((s) => { if (s.cleared === top) delete s.cleared; }); } else l.pop(); redraw(); }
box.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tool) { tool = b.dataset.tool; box.querySelectorAll("[data-tool]").forEach((t) => { t.classList.toggle("on", t === b); t.setAttribute("aria-pressed", t === b); }); }
  if (b.dataset.act === "undo") undo();
  if (b.dataset.act === "clear") { const l = mine(); if (l.some((s) => !s.cleared && !s.wipe)) { const w = []; w.wipe = true; l.forEach((s) => (s.cleared ||= w)); l.push(w); redraw(); } }
  if (b.dataset.act === "tp") tp ? stopTrackpad() : startTrackpad();
});

// ---------- trackpad ----------
// While you draw, taps on the trackpad must not click things on the page.
const shield = document.createElement("div"); shield.className = "shield"; for (const n of ["pointerdown", "click", "wheel", "contextmenu"]) shield.addEventListener(n, (e) => e.preventDefault(), { passive: false });
// Chrome asks once if this site may talk to apps on this Mac. The first try waits for that answer.
const allowed = async () => { for (const name of ["loopback-network", "local-network-access"]) try { return (await navigator.permissions.query({ name })).state; } catch { /* an older browser */ } return "granted"; };
const link = (ms = 1500) => new Promise((ok) => { let w; try { w = new WebSocket("ws://127.0.0.1:" + PORT); } catch { return ok(null); } const t = setTimeout(() => { w.close(); ok(null); }, ms); w.onopen = () => { clearTimeout(t); ok(w); }; w.onerror = () => { clearTimeout(t); ok(null); }; });
function look(state) {
  const b = box.querySelector("[data-act=tp]"); b.classList.toggle("on", !!state); b.setAttribute("aria-pressed", !!state); b.disabled = state === "wait";
  box.classList.toggle("tpad", state === "on"); state === "on" ? document.body.append(shield) : shield.remove(); box.querySelector(".tpn").hidden = state !== "on"; mark.className = "tpm"; fit();
}
async function startTrackpad() {
  const me = (tp = { ws: null }); look("wait");
  const ask = await allowed(); if (ask === "prompt") toast("Choose Allow, so the trackpad app can connect");
  let ws = ask === "denied" ? null : await link(ask === "prompt" ? 60000 : 1500);
  if (tp === me && (await allowed()) === "denied") { tp = null; look(""); return toast("Allow local network access in the site settings, then try again"); }
  if (!ws && tp === me) { const a = document.createElement("a"); a.href = "appad://start"; a.click(); for (let i = 0; i < 12 && !ws && tp === me; i++) { await wait(600); ws = await link(); } }
  if (tp !== me) return ws?.close();
  if (!ws) { tp = null; look(""); return toast("The trackpad app is not on this Mac"); }
  me.ws = ws; ws.onmessage = (e) => { try { finger(JSON.parse(e.data)); } catch { /* not for us */ } }; ws.onclose = () => tp === me && stopTrackpad();
  ws.send("start"); look("on"); box.scrollIntoView({ block: "nearest" });
}
export function stopTrackpad() { if (!tp) return false; const w = tp.ws; tp = null; tpStroke = null; clearTimeout(aim); aim = null; if (w) { w.onclose = null; w.close(); } look(""); return true; }
// You cannot see the trackpad, so every touch first shows a ring that closes. You can still move while it closes. Then the line starts.
function finger(m) {
  const p = { x: m.x, y: (m.y * H) / W, p: 0.5 }, show = (k) => { mark.className = "tpm " + k; mark.style.transform = `translate(${p.x * W}px,${p.y * W}px)`; };
  if (m.t === "move" && aim) { aimPt = p; mark.style.transform = `translate(${p.x * W}px,${p.y * W}px)`; return; }
  if (m.t === "down") { tpStroke = null; aimPt = p; show("aim"); clearTimeout(aim); aim = setTimeout(() => { aim = null; mark.className = "tpm dot"; if (tool === "eraser") { tpStroke = "rub"; rub(aimPt); } else { tpStroke = [aimPt]; mine().push(tpStroke); ink(tpStroke); } }, 260); }
  else if (m.t === "move" && tpStroke) { show(tpStroke === "rub" ? "rub" : "dot"); if (tpStroke === "rub") rub(p); else { tpStroke.push(p); ink(tpStroke, tpStroke.length - 1); } }
  else if (m.t === "erase") { clearTimeout(aim); aim = null; tpStroke = null; show("rub"); rub(p, 22); }
  else if (m.t === "up" || m.t === "cancel") { clearTimeout(aim); aim = null; if (m.t === "cancel") { const l = mine(), i = l.indexOf(tpStroke); if (i >= 0) { l.splice(i, 1); redraw(); } } tpStroke = null; mark.className = "tpm"; }
  else if (m.t === "undo") undo();
  else if (m.t === "stopped") stopTrackpad();
}
new ResizeObserver(fit).observe(paper);
// The page is drawn again for every question. The pad moves along, and trackpad mode stays on.
export function mountPad(host, k) { if (k !== key) { key = k; stroke = tpStroke = null; clearTimeout(aim); aim = null; } host.append(box); fit(); }
export function unmountPad() { box.remove(); stopTrackpad(); }
export const padGone = () => setTimeout(() => { if (!box.isConnected) stopTrackpad(); }, 0);
