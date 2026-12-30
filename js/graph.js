// graph.js — draws the graph that goes with a question (like the graphs on the AP exam).
// A question (or a choice) can carry a "graph" object; this turns it into a plain SVG.
//
//   graph: {
//     x: [-4, 4], y: [-3, 3],          // window
//     xstep: 1, ystep: 1,              // grid / tick spacing (default 1)
//     label: "y=f'(x)",                // TeX shown above the graph (optional)
//     curves: [
//       { fn: "x^2-1", from: -2, to: 2 },   // a formula in x (same syntax as typed answers)
//       { pts: [[-4,1],[-2,3],[0,0]] },     // straight segments through points
//       { smooth: [[-3,0],[-1,2],[1,-2]] }, // a smooth curve through points
//       { arc: { cx: 2, cy: 0, r: 2, half: "upper" } } // a semicircle
//     ],
//     dots: [{ x: 1, y: 2, open: true }],  // open = hole, otherwise a filled dot
//     vlines: [{ x: 2 }],                  // dashed vertical line (an asymptote)
//     marks: [{ x: 3, y: 0, text: "a" }]   // a small plain text label
//     areas: [{ fn: "x^2", from: 0, to: 2, base: "0", tone: "up" }],   // a shaded area
//   A curve or a mark can carry tone: "up" (teal), "down" (rose) or "soft" (thin dashed gray, e.g. a tangent line),
//   so a lesson can color the part of a graph its words are about.
//   }
//
// Everything is drawn in "math units" then mapped to pixels by sx()/sy(). Colors come from CSS,
// so the graph follows light and dark mode.

import { parseExpr, evalAt } from "./mathinput.js";

const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};

export function renderGraph(host, g, { small = false } = {}) {
  const [x0, x1] = g.x, [y0, y1] = g.y;
  const xs = g.xstep || 1, ys = g.ystep || 1;
  // size: keep one unit square on both axes when possible
  const unit = small ? 22 : 34;
  const W = Math.min(small ? 260 : 560, Math.max(small ? 180 : 280, (x1 - x0) * unit)) + 2 * 18;
  // stretch: the two axes get their own scale, for graphs that would be very tall
  const H = g.stretch ? Math.round(W * .72) : Math.round((W - 36) * (y1 - y0) / (x1 - x0)) + 2 * 18;
  const pad = 18;
  const sx = (x) => pad + (x - x0) / (x1 - x0) * (W - 2 * pad);
  const sy = (y) => H - pad - (y - y0) / (y1 - y0) * (H - 2 * pad);

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "qgraph-svg", role: "img", "aria-label": g.label ? `Graph of ${g.label}` : "Graph" });
  svg.style.maxWidth = `${W}px`;

  // grid
  const grid = el("g", { class: "g-grid" });
  for (let x = Math.ceil(x0 / xs) * xs; x <= x1 + 1e-9; x += xs) grid.appendChild(el("line", { x1: sx(x), y1: sy(y0), x2: sx(x), y2: sy(y1) }));
  for (let y = Math.ceil(y0 / ys) * ys; y <= y1 + 1e-9; y += ys) grid.appendChild(el("line", { x1: sx(x0), y1: sy(y), x2: sx(x1), y2: sy(y) }));
  svg.appendChild(grid);

  // axes with tick numbers
  const axes = el("g", { class: "g-axis" });
  if (y0 <= 0 && y1 >= 0) axes.appendChild(el("line", { x1: sx(x0), y1: sy(0), x2: sx(x1), y2: sy(0) }));
  if (x0 <= 0 && x1 >= 0) axes.appendChild(el("line", { x1: sx(0), y1: sy(y0), x2: sx(0), y2: sy(y1) }));
  svg.appendChild(axes);
  const nums = el("g", { class: "g-num" });
  const ax = y0 <= 0 && y1 >= 0 ? 0 : y0, ay = x0 <= 0 && x1 >= 0 ? 0 : x0;
  for (let x = Math.ceil(x0 / xs) * xs; x <= x1 + 1e-9; x += xs) {
    if (Math.abs(x) < 1e-9 || Math.abs(x - x0) < 1e-9 || Math.abs(x - x1) < 1e-9) continue;
    const t = el("text", { x: sx(x), y: sy(ax) + 13, "text-anchor": "middle" }); t.textContent = fmt(x); nums.appendChild(t);
  }
  for (let y = Math.ceil(y0 / ys) * ys; y <= y1 + 1e-9; y += ys) {
    if (Math.abs(y) < 1e-9 || Math.abs(y - y0) < 1e-9 || Math.abs(y - y1) < 1e-9) continue;
    const t = el("text", { x: sx(ay) - 5, y: sy(y) + 4, "text-anchor": "end" }); t.textContent = fmt(y); nums.appendChild(t);
  }

  // asymptotes
  for (const v of g.vlines || []) svg.appendChild(el("line", { class: "g-asym", x1: sx(v.x), y1: sy(y0), x2: sx(v.x), y2: sy(y1) }));

  // curves, clipped to the window
  const clipId = `gc${Math.random().toString(36).slice(2, 8)}`;
  const defs = el("defs"), clip = el("clipPath", { id: clipId });
  clip.appendChild(el("rect", { x: pad, y: pad, width: W - 2 * pad, height: H - 2 * pad }));
  defs.appendChild(clip); svg.appendChild(defs);
  const ink = el("g", { class: "g-curve", "clip-path": `url(#${clipId})` });
  // a shaded area between a formula and the x axis, or between two formulas
  for (const a of g.areas || []) {
    const n = 80, q = []; let f, b; try { f = parseExpr(a.fn); b = parseExpr(a.base || "0"); } catch { continue; }
    const at = (e, x) => { try { return evalAt(e, { x }); } catch { return 0; } };
    for (let i = 0; i <= n; i++) { const x = a.from + (a.to - a.from) * i / n; q.push([x, at(f, x)]); }
    for (let i = n; i >= 0; i--) { const x = a.from + (a.to - a.from) * i / n; q.push([x, at(b, x)]); }
    ink.appendChild(el("path", { class: `g-area ${a.tone || ""}`, style: "stroke:none", d: q.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("") + "z" }));
  }
  for (const c of g.curves || []) {
    const d = curvePath(c, x0, x1, y0, y1, sx, sy);
    if (d) ink.appendChild(el("path", c.tone ? { d, class: c.tone } : { d }));
  }
  svg.appendChild(ink);
  svg.appendChild(nums);   // numbers above the curves, with a halo, so a line never hides a tick number

  // dots on top
  for (const p of g.dots || []) {
    svg.appendChild(el("circle", { class: p.open ? "g-dot open" : "g-dot", cx: sx(p.x), cy: sy(p.y), r: 4 }));
  }
  for (const m of g.marks || []) {
    const t = el("text", { class: m.tone ? `g-mark ${m.tone}` : "g-mark", x: sx(m.x) + 6, y: sy(m.y) - 6 }); t.textContent = m.text; svg.appendChild(t);
  }

  const fig = document.createElement("figure"); fig.className = small ? "qgraph small" : "qgraph";
  if (g.label && window.katex) {
    const cap = document.createElement("figcaption");
    try { window.katex.render(g.label, cap, { throwOnError: false }); } catch { cap.textContent = g.label; }
    fig.appendChild(cap);
  }
  fig.appendChild(svg);
  host.appendChild(fig);
  return fig;
}

const fmt = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(+v.toFixed(2))).replace("-", "−");

function curvePath(c, x0, x1, y0, y1, sx, sy) {
  if (c.pts) return c.pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");
  if (c.smooth) return smoothPath(c.smooth.map(([x, y]) => [sx(x), sy(y)]));
  if (c.arc) {
    const { cx, cy, r, half = "upper" } = c.arc, sign = half === "upper" ? 1 : -1;
    const pts = [];
    for (let i = 0; i <= 60; i++) { const t = Math.PI * i / 60; pts.push([cx - r * Math.cos(t), cy + sign * r * Math.sin(t)]); }
    return pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");
  }
  if (c.fn) {
    let node; try { node = parseExpr(c.fn); } catch { return ""; }
    const a = c.from ?? x0, b = c.to ?? x1, n = 240;
    let d = "", pen = false;
    const span = y1 - y0;
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n;
      let y; try { y = evalAt(node, { x }); } catch { y = NaN; }
      // lift the pen at gaps and where the curve shoots off (vertical asymptotes)
      if (!isFinite(y) || y > y1 + 2 * span || y < y0 - 2 * span) { pen = false; continue; }
      d += `${pen ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`; pen = true;
    }
    return d;
  }
  return "";
}

// Monotone-ish smooth curve through points (Catmull-Rom turned into cubic Béziers).
function smoothPath(p) {
  if (p.length < 2) return "";
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  return d;
}
