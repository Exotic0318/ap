// Turns text, formulas, graphs and tables into HTML.
import { renderGraph } from "./graph.js";
import { extra } from "./content.js";
import { ART } from "./art.js";
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const plain = (s) => esc(s).replace(/&lt;(\/?)b&gt;/g, "<$1b>");      // <b> is the only tag allowed
const tidy = (body) => body.replace(/\\lim(?!\\limits)(?=\s*_)/g, "\\lim\\limits");
export function math(src, display = true) {
  try { return window.katex.renderToString(display ? src : tidy(src), { throwOnError: false, output: "html", displayMode: display }); }
  catch { return esc(src); }
}
export const mathLines = (m) => (m ? [].concat(m).map((x) => `<div class="mx">${math(x)}</div>`).join("") : "");
// $...$ is math only in Calc. In Macro a $ is a dollar.
export function text(s, calc) {
  if (s == null) return "";
  if (Array.isArray(s)) return s.map((x) => text(x, calc)).join("<br>");
  if (!calc) return plain(s);
  let out = "", at = 0; const re = /(\$\$[^$]+\$\$|\$[^$]+\$)/g; let m;
  while ((m = re.exec(s))) {
    out += plain(s.slice(at, m.index)); at = m.index + m[0].length;
    const two = m[0].startsWith("$$"), body = m[0].slice(two ? 2 : 1, two ? -2 : -1), big = two || body.includes("\\begin{cases}") || body.includes("\\begin{array}");
    if (big) { out += `<div class="mx">${math(body)}</div>`; at += (s.slice(at).match(/^[.,]?\s*/) || [""])[0].length; continue; }
    const dot = (s.slice(at).match(/^[.,;:!?)]+/) || [""])[0]; at += dot.length;
    out += body.length > 30 ? math(body, false) + dot : `<span class="nw">${math(body, false)}${dot}</span>`;
  }
  return out + plain(s.slice(at));
}
export const paras = (s, calc) => [].concat(s).map((x) => (calc && /^\$\$/.test(x) ? text(x, calc) : `<p>${text(x, calc)}</p>`)).join("");
export const lines = (l, calc) => (l || []).map((s) => (typeof s === "string" ? `<p>${text(s, calc)}</p>` : (s.text ? `<p>${text(s.text, calc)}</p>` : "") + mathLines(s.math))).join("");

// ---------- AD-AS graph, AD is always coral and SRAS is always blue ----------
const C = "var(--sunt)", I = "var(--ink)", M = "var(--mut)", DA = "var(--ad)", SR = "var(--sr)";
const ln = (x1, y1, x2, y2, c, w = 2.6, d = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ""}/>`;
const tx = (x, y, t, a = "start", c = I) => `<text x="${x}" y="${y}" text-anchor="${a}" style="fill:${c}">${esc(t)}</text>`;
const axes = `<path d="M52 14V200H345" fill="none" stroke="${M}" stroke-width="2"/>`;
const X0 = (s) => Math.max(54, 95 + s);
const dn = (s, n, c = DA) => ln(X0(s), 50 + 0.8 * (X0(s) - 95 - s), 245 + s, 170, c) + tx(248 + s, 179, n, "start", c);
const up = (s, n, c = SR) => ln(X0(s), 170 - 0.8 * (X0(s) - 95 - s), 245 + s, 50, c) + tx(248 + s, 48, n, "start", c);
const box = (s, alt, vb = "0 0 360 232") => `<svg viewBox="${vb}" role="img" aria-label="${esc(alt)}">${s}</svg>`;
export function adas(o) {
  const ends = tx(6, 18, "PL", "start", M) + tx(345, 230, "Real GDP", "end", M);
  if (o.tg) return box(`${axes}${tx(58, 18, "T and G", "start", M)}${ln(60, 110, 320, 110, I)}${ln(75, 175, 305, 45, SR)}${tx(324, 114, "G")}${tx(309, 46, "T", "start", SR)}${[[110, "GDP1"], [190, "GDP2"], [270, "GDP3"]].map(([x, n]) => ln(x, 110 - (x - 190) * 0.565, x, 200, M, 1.3, "3 3") + tx(x, 216, n, "middle")).join("")}${tx(345, 231, "Real GDP", "end", M)}`, "Tax revenue rises with real GDP and government spending is flat");
  if (o.quad) {
    const u = o.quad > 0, k = u ? 60 : -60, pt = (x, y, n, dx, an) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${C}"/><text x="${x + dx}" y="${y + 5}" text-anchor="${an}" style="fill:${C};font-weight:700;font-size:16px">${n}</text>`;
    return box(`${axes}${ends}${ln(170, 22, 170, 200, I)}${tx(170, 14, "LRAS", "middle")}${tx(170, 216, "YF", "middle")}${dn(0, "AD1")}${dn(k, "AD2")}${up(0, "SRAS1")}${up(-k, "SRAS2")}${pt(170, 110, "W", 12, "start")}${pt(170, u ? 62 : 158, "Z", 12, "start")}${u ? pt(200, 86, "X", 12, "start") + pt(140, 86, "Y", -12, "end") : pt(140, 134, "X", -12, "end") + pt(200, 134, "Y", 12, "start")}`, "Graph with two AD curves, two SRAS curves, LRAS and the points W, X, Y and Z");
  }
  const a = o.a2 || 0, b = o.b2 || 0, mv = a || b, lx = 170 + (o.l || 0) / 2, l2 = o.l2 ? 170 + o.l2 / 2 : 0, ex = 170 + (a + b) / 2, ey = 110 + 0.4 * (b - a), near = (x, y) => Math.abs(x - y) < 1, old = (on, s) => (on ? `<g opacity=".7">${s}</g>` : s);
  const close = mv && Math.abs(ey - 110) > 1 && Math.abs(ey - 110) < 16;      // a small shift needs its labels pushed apart
  const lr = (x, n, an) => ln(x, 22, x, 200, I) + tx(an === "end" ? x + 8 : an === "start" ? x - 8 : x, 14, n, an);
  let s = axes + ends + ln(52, 110, 170, 110, M, 1.3, "3 3") + tx(47, close ? (ey < 110 ? 121 : 106) : 114, o.pl1 || "PL1", "end");
  if (!near(170, lx)) s += ln(170, 110, 170, 200, M, 1.3, "3 3") + tx(close ? 164 : 170, 216, o.y1 || "Y1", close ? "end" : "middle");
  if (mv) s += ln(52, ey, ex, ey, C, 1.3, "3 3") + tx(47, ey + (near(ey, 110) ? 18 : close ? (ey < 110 ? 1 : 10) : 4), "PL2", "end", C) + (!near(ex, lx) && !near(ex, l2) ? ln(ex, ey, ex, 200, C, 1.3, "3 3") + (near(ex, 170) ? "" : tx(ex, 216, "Y2", "middle", C)) : "");
  if (l2) s += old(1, lr(lx, "LRAS1", l2 > lx ? "end" : "start") + tx(lx, 216, "YF1", "middle")) + lr(l2, "LRAS2", l2 > lx ? "start" : "end") + tx(l2, 216, "YF2", "middle"); else s += lr(lx, "LRAS", "middle") + tx(close ? lx + 3 : lx, 216, o.yf || "YF", close ? "start" : "middle");
  s += old(a, dn(0, a ? "AD1" : "AD")) + old(b, up(0, b ? "SRAS1" : "SRAS")); if (a) s += dn(a, "AD2"); if (b) s += up(b, "SRAS2");
  const ar = (y, k) => { const f = 220 + (k > 0 ? 9 : -9), t = 220 + k + (k > 0 ? -9 : 9), h = k > 0 ? -6 : 6; return `<path d="M${f} ${y}H${t}M${t + h} ${y - 5}L${t} ${y}L${t + h} ${y + 5}" fill="none" stroke="${C}" stroke-width="2"/>`; };
  if (a) s += ar(150, a); if (b) s += ar(70, b);
  s += `<circle cx="170" cy="110" r="4.5" fill="${I}"/>` + (o.p1 ? tx(170, 96, o.p1, "middle") : "");
  if (mv) s += `<circle cx="${ex}" cy="${ey}" r="5.5" fill="${C}"/>${o.p2 ? tx(ex, ey - 13, o.p2, "middle", C) : ""}`;
  return box(s, "Graph of aggregate demand and aggregate supply");
}

// ---------- simple line graph and bar graph ----------
const TONE = { a: DA, b: SR, c: C };
const show = (v) => String(+(+v).toFixed(2)).replace("-", "−");
function step(max) { for (const s of [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]) if (max / s <= 6) return s; return max / 5; }
export function plot(p) {
  const L = 48, R = 334, T = 28, B = 200, X = (v) => L + (v / p.xmax) * (R - L), Y = (v) => B - (v / p.ymax) * (B - T);
  let s = `<path d="M${L} ${T - 4}V${B}H${R + 6}" fill="none" stroke="${M}" stroke-width="2"/>`;
  if (p.ticks) { const a = step(p.xmax), b = step(p.ymax);
    for (let v = a; v <= p.xmax + 1e-9; v += a) s += ln(X(v), T, X(v), B, "var(--line)", 0.7) + tx(X(v), 215, show(v), "middle", M);
    for (let v = b; v <= p.ymax + 1e-9; v += b) s += ln(L, Y(v), R, Y(v), "var(--line)", 0.7) + tx(L - 5, Y(v) + 4, show(v), "end", M); }
  for (const d of p.dash || []) s += ln(X(d[0][0]), Y(d[0][1]), X(d[1][0]), Y(d[1][1]), M, 1.3, "3 3");
  // every label tries a few places and takes the one that covers the least
  const curves = (p.lines || []).map((l) => { const q = l.pts.map(([x, y]) => [X(x), Y(y)]), out = []; for (let i = 0; i < q.length - 1; i++) for (let k = 0; k <= 12; k++) out.push([q[i][0] + ((q[i + 1][0] - q[i][0]) * k) / 12, q[i][1] + ((q[i + 1][1] - q[i][1]) * k) / 12]); return out; }).flat();
  const taken = (p.points || []).map((d) => [X(d.x) - 6, Y(d.y) - 6, X(d.x) + 6, Y(d.y) + 6]);
  const label = (x, y, t, c, spots) => { const w = String(t).length * 7.6; let best = null;
    spots.forEach(([dx, dy, an], n) => { const x0 = x + dx - (an === "end" ? w : an === "middle" ? w / 2 : 0), r = [x0, y + dy - 11, x0 + w, y + dy + 2]; let bad = n * 0.4;
      if (r[0] < L + 2 || r[2] > 360 || r[1] < 12 || r[3] > B - 1) bad += 60; for (const z of taken) if (r[0] < z[2] && r[2] > z[0] && r[1] < z[3] && r[3] > z[1]) bad += 50; for (const [a, e] of curves) if (a > r[0] - 1 && a < r[2] + 1 && e > r[1] && e < r[3] + 1) bad += 3; if (!best || bad < best.bad) best = { bad, r, s: tx(x + dx, y + dy, t, an, c) }; });
    taken.push(best.r); return best.s; };
  let names = "";
  for (const l of p.lines || []) { const c = TONE[l.tone] || I, q = l.pts.map(([x, y]) => [X(x), Y(y)]); let d = `M${q[0]}`;
    if (l.curve) for (let i = 0; i < q.length - 1; i++) { const a = q[i - 1] || q[i], b = q[i], e = q[i + 1], f = q[i + 2] || e; d += `C${b[0] + (e[0] - a[0]) / 6},${b[1] + (e[1] - a[1]) / 6} ${e[0] - (f[0] - b[0]) / 6},${e[1] - (f[1] - b[1]) / 6} ${e[0]},${e[1]}`; } else d += q.slice(1).map((z) => `L${z}`).join("");
    s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
    if (l.label) { const e = q[q.length - 1]; names += label(e[0], e[1], l.label, c, [[6, 0, "start"], [6, -8, "start"], [6, 14, "start"], [4, -10, "end"], [4, 20, "end"], [-10, -14, "end"], [4, 34, "end"], [8, -22, "start"]]); } }
  for (const d of p.points || []) s += `<circle cx="${X(d.x)}" cy="${Y(d.y)}" r="4.8" fill="${C}"/>`;
  for (const d of p.points || []) if (d.label) names += label(X(d.x), Y(d.y), d.label, C, [[8, -7, "start"], [-8, -7, "end"], [0, -11, "middle"], [8, 17, "start"], [-8, 17, "end"], [0, 21, "middle"], [11, 5, "start"], [-11, 5, "end"]]);
  s += names;
  return box(s + tx(6, 11, p.y, "start", M) + tx(R + 16, 231, p.x, "end", M), p.alt || "Graph", "0 0 360 236");
}
export function bars(b) {
  const L = 44, R = 350, T = 30, B = 190, n = b.groups.length, k = b.series.length, g = (R - L) / n, w = Math.min(38, (g * 0.72) / k), Y = (v) => B - (v / b.ymax) * (B - T), col = [SR, C, DA];
  let s = `<path d="M${L} ${T - 4}V${B}H${R}" fill="none" stroke="${M}" stroke-width="2"/>`; const a = step(b.ymax);
  for (let v = 0; v <= b.ymax + 1e-9; v += a) s += (v ? ln(L, Y(v), R, Y(v), "var(--line)", 0.7) : "") + tx(L - 5, Y(v) + 4, show(v), "end", M);
  b.groups.forEach((name, i) => { const c = L + g * (i + 0.5); b.series.forEach((z, j) => { const x = c - (w * k) / 2 + j * w, v = z.values[i]; s += `<rect x="${x + 1}" y="${Y(v)}" width="${w - 2}" height="${B - Y(v)}" fill="${col[j]}"/>` + tx(x + w / 2, Y(v) - 4, show(v), "middle"); });
    const words = String(name).split(" "), rows = [""]; words.forEach((q) => { if ((rows[rows.length - 1] + " " + q).length * 7 > g && rows[rows.length - 1]) rows.push(q); else rows[rows.length - 1] = (rows[rows.length - 1] + " " + q).trim(); }); rows.slice(0, 3).forEach((r, q) => (s += tx(c, 206 + q * 14, r, "middle"))); });
  const key = k > 1 ? `<div class="key">${b.series.map((z, j) => `<span><i style="background:${col[j]}"></i>${esc(z.name)}</span>`).join("")}</div>` : "";
  return box(s + tx(4, 11, b.y, "start", M), b.alt || "Bar graph", "0 0 360 240") + key;
}
export const table = (t) => `<div class="tw"><table><tr>${t[0].map((c) => `<th>${plain(c)}</th>`).join("")}</tr>${t.slice(1).map((r) => `<tr>${r.map((c) => `<td${/^[-−]?\S{1,6}-?$/.test(String(c)) ? ' class="nw"' : ""}>${plain(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
export function fig(f) {
  if (!f) return "";
  if (f.table) return table(f.table);
  if (f.art) return `<div class="g art">${ART[f.art]()}</div>`;
  if (f.oldfig) return `<div class="g old">${extra.figures[f.oldfig] || ""}</div>`;
  return `<div class="g">${f.adas ? adas(f.adas) : f.oldgraph ? adas(f.oldgraph) : f.plot ? plot(f.plot) : f.bars ? bars(f.bars) : ""}</div>`;
}
// Calc graphs are drawn into the page after the HTML is in place.
const later = [];
export const graph = (g, small) => { if (!g) return ""; later.push([g, small]); return `<div class="cg" data-g="${later.length - 1}"></div>`; };
// A formula that is still too wide for the screen is drawn smaller, never cut off.
export function fit(root) { root.querySelectorAll(".mx,.o>span,.stem").forEach((el) => { el.querySelectorAll(".katex").forEach((k) => { k.style.fontSize = ""; }); const over = el.scrollWidth / el.clientWidth; if (over > 1.004 && el.clientWidth) el.querySelectorAll(".katex").forEach((k) => { if (k.scrollWidth > el.clientWidth || el.classList.contains("mx") || k.getBoundingClientRect().right > el.getBoundingClientRect().right) k.style.fontSize = Math.max(0.56, 1.08 / over * 0.98) + "em"; }); }); }
export function drawGraphs(root) { fit(root); root.querySelectorAll("[data-g]").forEach((el) => { const [g, small] = later[+el.dataset.g]; el.removeAttribute("data-g"); renderGraph(el, g, { small }); }); if (!document.querySelector("[data-g]")) later.length = 0; }
