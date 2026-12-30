// The calculator. Calc has a second side that draws functions and finds zeros, slopes and areas, like the one in the exam app.
import { parseExpr, evalAt } from "./mathinput.js";
import { icon } from "./icons.js";
import { esc } from "./draw.js";

const kept = { line: "", past: [], ans: 0, side: "sum", f: "", g: "", at: "", a: "", b: "", view: null, pos: null };
let box = null;
const touch = matchMedia("(pointer:coarse)");
// ten digits are enough, and 0.1 + 0.2 must be 0.3
export const show = (v) => { if (Number.isNaN(v)) return "Not defined"; if (!Number.isFinite(v)) return "Not defined"; if (Math.abs(v) < 1e-13) return "0"; const s = Number(v.toPrecision(10)), a = Math.abs(s); if (a >= 1e12 || a < 1e-6) { const [m, e] = s.toExponential().split("e"); return `${Number(Number(m).toPrecision(8))} × 10^${+e}`.replace("-", "−"); } return String(s).replace("-", "−"); };
const close = (s) => { let n = 0; for (const c of s) n += c === "(" ? 1 : c === ")" ? -1 : 0; return s + ")".repeat(Math.max(0, n)); };
const clean = (s) => close(String(s).toLowerCase().replace(/,(?=\d{3}\b)/g, "").replace(/−/g, "-").replace(/(\d+(?:\.\d+)?|\))\s*%/g, (_, v) => (v === ")" ? ")*0.01" : `(${v}/100)`)).replace(/\$/g, ""));
export function solve(s, ans = 0) { const t = clean(s).replace(/ans/g, `(${Number(ans).toFixed(12)})`); return evalAt(parseExpr(t), {}); }
const fn = (s) => { if (!s.trim()) return null; try { const n = parseExpr(clean(s).replace(/^(y|[fg]\(x\))=/, "")); evalAt(n, { x: 1.234 }); return (x) => { const v = evalAt(n, { x }); return Number.isFinite(v) ? v : NaN; }; } catch { return undefined; } };
export const slope = (f, x) => { const h = 1e-4 * Math.max(1, Math.abs(x)), d = (k) => (f(x + k) - f(x - k)) / (2 * k), l = (f(x) - f(x - h)) / h, r = (f(x + h) - f(x)) / h; return !Number.isFinite(f(x)) || Math.abs(l - r) > 0.02 * Math.max(1, Math.abs(l), Math.abs(r)) ? NaN : (4 * d(h / 2) - d(h)) / 3; };
export const area = (f, a, b) => { const rule = (n) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; }; const v = rule(4000), w = rule(2000); return Math.abs(v - w) > 1e-3 * Math.max(1, Math.abs(v)) ? NaN : v; };
export function zeros(f, x0, x1) {
  const out = [], n = 1200, h = (x1 - x0) / n, add = (r) => { if (Math.abs(r) < 1e-9) r = 0; if (!out.some((o) => Math.abs(o - r) < h * 0.6)) out.push(r); };
  // the grid is moved a little, so a zero does not sit exactly on it
  const X = (i) => x0 + (i - 0.382) * h, big = (v) => Number.isFinite(v);
  for (let i = 0; i <= n + 1; i++) {
    let a = X(i), b = X(i + 1), p = f(a), q = f(b); if (!big(p) || !big(q)) continue;
    if (p === 0) { add(a); continue; }
    if (p * q < 0) { const s0 = Math.max(Math.abs(p), Math.abs(q)); for (let k = 0; k < 70; k++) { const m = (a + b) / 2, v = f(m); if (v === 0) { a = b = m; break; } if (v * p < 0) b = m; else { a = m; p = v; } } if (Math.abs(f((a + b) / 2)) <= s0) add((a + b) / 2); }   // a jump over a hole grows, a real zero shrinks
    else { const c = X(i + 2), r = f(c); if (big(r) && Math.abs(q) < Math.abs(p) && Math.abs(q) <= Math.abs(r)) { let l = a, u = c; for (let k = 0; k < 80; k++) { const m1 = l + (u - l) / 3, m2 = u - (u - l) / 3; Math.abs(f(m1)) < Math.abs(f(m2)) ? (u = m2) : (l = m1); } const m = (l + u) / 2; if (Math.abs(f(m)) < 1e-10 * Math.max(1, Math.abs(p))) add(m); } }
  }
  return out.sort((a, b) => a - b).filter((r) => r >= x0 && r <= x1);
}

const BASIC = [["7", "8", "9", "÷", "⌫"], ["4", "5", "6", "×", "C"], ["1", "2", "3", "−", "("], ["0", ".", "%", "+", ")"]];
const MORE = [["sin", "cos", "tan", "ln", "log"], ["√", "^", "x²", "π", "e"]];
const PUT = { sin: "sin(", cos: "cos(", tan: "tan(", ln: "ln(", log: "log(", "√": "√(", "x²": "^2" };

export const calcOpen = () => !!box?.isConnected;
export function closeCalc() { if (!calcOpen()) return false; box.remove(); return true; }
export function openCalc(full, host = document.body, onClose = () => {}) {
  box?.remove(); box = document.createElement("section"); box.className = "calcu"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Calculator");
  if (!full) kept.side = "sum";
  box.innerHTML = `<header>${full ? `<div class="tabs"><button data-side="sum">Numbers</button><button data-side="graph">Graph</button></div>` : `<b>Calculator</b>`}<button class="ib" data-x aria-label="Close the calculator">${icon("x")}</button></header><div class="cb"></div>`;
  host.append(box); if (kept.pos) place(kept.pos);
  box.querySelector("[data-x]").onclick = () => { closeCalc(); onClose(); };
  box.querySelectorAll("[data-side]").forEach((b) => (b.onclick = () => { kept.side = b.dataset.side; draw(); }));
  drag(box.querySelector("header"));
  const draw = () => { box.querySelectorAll("[data-side]").forEach((b) => (b.dataset.side === kept.side ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); (kept.side === "graph" ? graphSide : sumSide)(box.querySelector(".cb"), full); if (kept.pos) place(kept.pos); };
  draw();
}
function place([l, t]) { if (innerWidth < 900) return; l = Math.max(8, Math.min(l, innerWidth - box.offsetWidth - 8)); t = Math.max(8, Math.min(t, innerHeight - box.offsetHeight - 8)); kept.pos = [l, t]; box.style.cssText = `left:${l}px;top:${t}px;right:auto;bottom:auto`; }
addEventListener("resize", () => { if (!calcOpen()) return; if (innerWidth < 900) box.style.cssText = ""; else if (kept.pos) place(kept.pos); });
function drag(h) { h.onpointerdown = (e) => { if (e.target.closest("button") || innerWidth < 900) return; const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; h.setPointerCapture(e.pointerId); h.onpointermove = (m) => place([m.clientX - dx, m.clientY - dy]); h.onpointerup = h.onpointercancel = () => (h.onpointermove = null); }; }

function sumSide(b, full) {
  const keys = [...(full ? MORE : []), ...BASIC];
  b.innerHTML = `<div class="past" aria-live="polite"></div><input class="cl" aria-label="Type a calculation" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="0"${touch.matches ? ' inputmode="none"' : ""}><div class="keys">${keys.flat().map((k) => `<button data-k="${k}"${/^[\d.]$/.test(k) ? "" : ' class="fn"'}${k === "⌫" ? ' aria-label="Delete"' : k === "C" ? ' aria-label="Clear"' : ""}>${k}</button>`).join("")}<button data-k="ans" class="fn two">Last answer</button><button data-k="=" class="eq">=</button></div>`;
  const i = b.querySelector(".cl"), past = b.querySelector(".past");
  const paint = () => { past.innerHTML = kept.past.slice(-6).map(([q, a], k) => `<button data-p="${k}"><span>${esc(q)}</span><b>${esc(a)}</b></button>`).join(""); past.scrollTop = 1e6; past.querySelectorAll("button").forEach((z) => (z.onclick = () => put(kept.past.slice(-6)[+z.dataset.p][2]))); };
  const put = (t) => { const s = i.selectionStart ?? i.value.length, e = i.selectionEnd ?? s; i.value = i.value.slice(0, s) + t + i.value.slice(e); i.focus({ preventScroll: true }); i.setSelectionRange(s + t.length, s + t.length); kept.line = i.value; i.classList.remove("bad"); };
  const run = () => { const q = i.value.trim(); if (!q) return; try { const v = solve(q, kept.ans), a = show(v); if (Number.isFinite(v)) kept.ans = v; kept.past.push([q, a, Number.isFinite(v) ? String(Number(v.toPrecision(12))) : ""]); i.value = kept.line = ""; paint(); } catch { i.classList.add("bad"); } };
  i.value = kept.line; i.oninput = () => { kept.line = i.value; i.classList.remove("bad"); };
  i.onkeydown = (e) => { if (e.key === "Enter" || e.key === "=") { e.preventDefault(); run(); } else if (e.key === "ArrowUp" && !i.value && kept.past.length) { e.preventDefault(); put(kept.past[kept.past.length - 1][0]); } else if (/^[+*/^]$/.test(e.key) && !i.value && kept.past.length) { e.preventDefault(); put("ans" + e.key); } };
  b.querySelector(".keys").onclick = (e) => { const k = e.target.closest("button")?.dataset.k; if (!k) return;
    if (k === "=") run(); else if (k === "C") { i.value ? (i.value = "") : (kept.past = []); kept.line = ""; i.classList.remove("bad"); paint(); }
    else if (k === "⌫") { const s = i.selectionStart ?? i.value.length, t = i.selectionEnd ?? s; const f = s === t ? Math.max(0, s - (i.value.slice(0, s).match(/(sin\(|cos\(|tan\(|ln\(|log\(|√\(|ans|.)$/)?.[0].length || 0)) : s; i.value = i.value.slice(0, f) + i.value.slice(t); i.focus({ preventScroll: true }); i.setSelectionRange(f, f); kept.line = i.value; }
    else put(!i.value && kept.past.length && /^[+×÷^%]|x²$/.test(k) ? "ans" + (PUT[k] || k) : PUT[k] || k); };
  paint(); if (!touch.matches) i.focus({ preventScroll: true });
}

function graphSide(b) {
  const fld = (k, l, ph = "") => `<label><span>${l}</span><input data-f="${k}" value="${esc(kept[k])}" placeholder="${ph}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`;
  b.innerHTML = `<div class="gf">${fld("f", "f(x) =", "x^2 − 3")}${fld("g", "g(x) =")}</div><div class="plot"><canvas role="img" aria-label="Graph"></canvas><div class="zm"><button class="ib" data-z="0.5" aria-label="Zoom in">+</button><button class="ib" data-z="2" aria-label="Zoom out">−</button><button class="ib" data-z="0" aria-label="Start view">${icon("rotate-ccw")}</button></div></div>
    <div class="gr" aria-live="polite"></div><div class="gf at">${fld("at", "x =", "2")}<output data-o="at"></output></div><div class="gf at ab">${fld("a", "from", "0")}${fld("b", "to", "1")}<output data-o="ab"></output></div>`;
  const cv = b.querySelector("canvas"), c = cv.getContext("2d"), plot = b.querySelector(".plot"); let W = 0, H = 0, f = null, g = null, later = 0;
  const V = () => (kept.view ||= { x: 0, y: 0, s: 10 });               // the middle, and half the width
  const val = (s) => { try { return s.trim() ? solve(s, kept.ans) : NaN; } catch { return NaN; } };
  const paint = () => {
    W = plot.clientWidth; H = plot.clientHeight; if (!W) return; const d = devicePixelRatio || 1; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const v = V(), k = W / (2 * v.s), X = (x) => W / 2 + (x - v.x) * k, Y = (y) => H / 2 - (y - v.y) * k, x0 = v.x - v.s, x1 = v.x + v.s, y0 = v.y - H / 2 / k, y1 = v.y + H / 2 / k;
    const raw = (2 * v.s) / 6, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((m) => m * p).find((m) => m >= raw), lab = (n) => String(Number(n.toPrecision(6))).replace("-", "−");
    c.clearRect(0, 0, W, H); c.lineWidth = 1; c.font = "500 13px 'DM Sans',Outfit,sans-serif"; const Z = getComputedStyle(cv), tk = (n) => Z.getPropertyValue(n).trim(); c.strokeStyle = tk("--pan2"); c.beginPath();
    for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) { c.moveTo(X(x), 0); c.lineTo(X(x), H); } for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) { c.moveTo(0, Y(y)); c.lineTo(W, Y(y)); } c.stroke();
    c.strokeStyle = tk("--line"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(W, Y(0)); c.moveTo(X(0), 0); c.lineTo(X(0), H); c.stroke();
    const [ia, ib] = [val(kept.a), val(kept.b)]; if (f && Number.isFinite(ia) && Number.isFinite(ib) && ia !== ib) { c.fillStyle = tk("--sr") + "33"; c.beginPath(); c.moveTo(X(ia), Y(0)); for (let i = 0; i <= 200; i++) { const x = ia + ((ib - ia) * i) / 200, y = f(x); c.lineTo(X(x), Y(Number.isFinite(y) ? y : 0)); } c.lineTo(X(ib), Y(0)); c.fill(); }
    for (const [h, col] of [[g, tk("--ad")], [f, tk("--sr")]]) { if (!h) continue; c.strokeStyle = col; c.lineWidth = 2.5; c.lineJoin = "round"; c.beginPath(); let on = false, last = 0; for (let i = 0; i <= W * 2; i++) { const y = h(x0 + ((x1 - x0) * i) / (W * 2)), q = Y(y); if (!Number.isFinite(y) || Math.abs(q) > 9 * H) { on = false; continue; } if (on && Math.abs(q - last) > H * 1.2) on = false; on ? c.lineTo(i / 2, q) : c.moveTo(i / 2, q); on = true; last = q; } c.stroke(); }
    c.fillStyle = tk("--ink"); for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) if (Math.abs(x) > st / 9 && X(x) > 12 && X(x) < W - 24) c.fillText(lab(x), X(x) + 4, Math.max(14, Math.min(H - 6, Y(0) + 15))); for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) if (Math.abs(y) > st / 9 && Y(y) > 16 && Y(y) < H - 8) c.fillText(lab(y), Math.max(4, Math.min(W - 40, X(0) + 5)), Y(y) - 4);
    const dot = (x, y, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(x), Y(y), 4.5, 0, 7); c.fill(); }, t = val(kept.at); if (f && Number.isFinite(t) && Number.isFinite(f(t))) dot(t, f(t), tk("--sunt"));
    clearTimeout(later); later = setTimeout(() => facts(x0, x1), 120);
  };
  const facts = (x0, x1) => {
    if (!cv.isConnected) return; const S = (l) => (l.length > 12 ? "Too many to list. Zoom in." : l.map((z) => show(Number(z.toFixed(8)))).join(", ") || "None here"), row = (n, t) => `<p><span>${n}</span><b>${t}</b></p>`;
    const d = f && g ? (x) => f(x) - g(x) : null; b.querySelector(".gr").innerHTML = (f ? row("f(x) = 0 at x =", S(zeros(f, x0, x1))) : "") + (d ? row("f meets g at x =", S(zeros(d, x0, x1))) : "");
    const t = val(kept.at), p = val(kept.a), q = val(kept.b);
    b.querySelector("[data-o=at]").innerHTML = f && Number.isFinite(t) ? `<span>f = <b>${show(f(t))}</b></span><span>slope = <b>${show(Number(slope(f, t).toFixed(6)))}</b></span>` : `<span class="m">value and slope of f</span>`;
    b.querySelector("[data-o=ab]").innerHTML = f && Number.isFinite(p) && Number.isFinite(q) ? `<span>integral = <b>${show(Number(area(f, p, q).toFixed(8)))}</b></span>` : `<span class="m">integral of f</span>`;
  };
  const read = () => { for (const k of ["f", "g"]) { const h = fn(kept[k]), e = b.querySelector(`[data-f=${k}]`); e.classList.toggle("bad", h === undefined && document.activeElement !== e); if (k === "f") f = h || null; else g = h || null; } paint(); };
  b.querySelectorAll("[data-f]").forEach((e) => { e.oninput = () => { kept[e.dataset.f] = e.value; read(); }; e.onblur = read; });
  b.querySelectorAll("[data-z]").forEach((z) => (z.onclick = () => { const m = +z.dataset.z; m ? (V().s = Math.min(1e4, Math.max(0.01, V().s * m))) : (kept.view = null); paint(); }));
  const pts = new Map(); cv.onpointerdown = (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { const o = pts.get(e.pointerId); if (!o) return; const v = V(), k = (2 * v.s) / W, other = [...pts].find(([i]) => i !== e.pointerId)?.[1]; if (other) { const r = Math.hypot(o[0] - other[0], o[1] - other[1]), n = Math.hypot(e.clientX - other[0], e.clientY - other[1]); if (n > 10) v.s = Math.min(1e4, Math.max(0.01, (v.s * r) / n)); } else { v.x -= (e.clientX - o[0]) * k; v.y += (e.clientY - o[1]) * k; } pts.set(e.pointerId, [e.clientX, e.clientY]); paint(); };
  cv.onpointerup = cv.onpointercancel = (e) => pts.delete(e.pointerId);
  cv.addEventListener("wheel", (e) => { e.preventDefault(); const v = V(), r = cv.getBoundingClientRect(), m = Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.008), k = (2 * v.s) / W, px = e.clientX - r.left - W / 2, py = H / 2 - (e.clientY - r.top), s = Math.min(1e4, Math.max(0.01, v.s * m)), q = s / v.s; v.x += px * k * (1 - q); v.y += py * k * (1 - q); v.s = s; paint(); }, { passive: false });
  new ResizeObserver(paint).observe(plot); read();
}
