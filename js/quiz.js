// Practice (answer, see why, next) and mock (answer everything, then see the result) use the same screen.
import { add, set, kv, last, events } from "./store.js";
import { houseOf, partsOf, extra, items, topics, NAMES, lessonsOf } from "./content.js";
import { shuffle, longSet, skills, joined } from "./stats.js";
import { fit, text, paras, lines, fig, graph, drawGraphs, esc } from "./draw.js";
import { page, app, $, $$, on, go, onLeave, mins } from "./ui.js";
import { stage, tone } from "./town.js";
import { icon } from "./icons.js";
import { checkAnswer, mountInput } from "./mathinput.js";
import { mountPad, unmountPad, padGone } from "./pad.js";
import { openCalc, closeCalc, calcOpen } from "./calculator.js";

const LT = "ABCDE", MIST = ["Did not know it", "Mixed up two ideas", "Read too fast", "Calculation slip"];
const calcQ = (q) => q.topic.startsWith("calc");
const subj = (q) => q.topic.split("-")[0];
let run = null, slot = "run", t0 = 0, open = false;

export function startRun(list, { mode = "topic", title = "Practice", back = "#/", minutes = 0, test = "" } = {}) {
  if (!list.length) return;
  slot = mode === "mock" ? "mock" : "run";
  run = { id: Date.now().toString(36), mode, title, back, test, i: 0, left: minutes * 60, total: minutes * 60, done: false,
    qs: list.map((q) => ({ id: q.id, ord: q.choices ? (calcQ(q) || q.keep ? q.choices.map((_, i) => i) : shuffle(q.choices.map((_, i) => i))) : null, pick: null, ok: null, secs: 0, flag: 0, steps: q.steps ? {} : null })) };
  save(); go("#/" + slot + "/go");
}
// null: words, or something the checker could not read. Then you compare it with the solution yourself.
const typedHit = (v, want) => { const r = checkAnswer(v, want); return r.ok || (r.unread || want.text ? null : false); };
const save = () => set(slot, run);
// a saved round is only good while all its questions still exist
export const saved = (s) => { const r = kv[s]; return r && !r.done && r.qs.every((x) => items.has(x.id)) ? r : null; };
// when the questions of a saved round are gone, the round is dropped
export function resume(s) { const r = kv[s]; if (!r || !r.qs.every((x) => items.has(x.id))) { set(s, null); return go(s === "mock" ? "#/mock" : "#/"); } run = r; slot = s; run.done && !run.look ? result() : draw(); }
export const stop = (s) => set(s, null);

const answered = (a) => a.ok !== null || (run.mode === "mock" && a.pick !== null);
// The pad starts open for Calc on a big screen. After that it stays the way you left it, for each class.
// The pad starts closed on every question. A question you opened it on keeps it open when you come back.
const padOpen = new Set();
let full = null, pend = null;       // pend: saves a finished written question when you leave it
export function quitCalc() { const c = closeCalc(); if (c) $("#ca")?.setAttribute("aria-pressed", "false"); return c; }
function tools(s, k) {
  const host = $("#padh"), pad = (yes) => { yes ? mountPad(host, k) : unmountPad(); $("#pa").setAttribute("aria-pressed", yes); };
  if (s === "psych") { closeCalc(); return; }
  const calc = () => { full = s === "calc"; openCalc(full, document.body, () => $("#ca")?.setAttribute("aria-pressed", "false")); $("#ca").setAttribute("aria-pressed", "true"); };
  if (calcOpen()) full !== (s === "calc") ? calc() : $("#ca").setAttribute("aria-pressed", "true");
  on("#ca", () => { quitCalc() || calc(); });
  if (padOpen.has(k)) pad(true);
  on("#pa", () => { const yes = !padOpen.has(k); yes ? padOpen.add(k) : padOpen.delete(k); pad(yes); if (yes) host.scrollIntoView({ block: "nearest" }); });
}
const clock = () => { const n = Date.now(), s = Math.min(300, (n - t0) / 1000); t0 = n; const a = run.qs[run.i]; if (a && a.ok === null && !run.done) a.secs += s; };

function draw() {
  const a = run.qs[run.i], q = items.get(a.id), c = calcQ(q), mock = run.mode === "mock" && !run.done, shown = a.ok !== null || run.done, frq = q.type === "frq";
  const mine = run, at = slot; open = false; pend = null; t0 = Date.now();       // back and forward can go straight from a practice round to a mock
  const n = run.qs.length, doneN = run.qs.filter(answered).length;
  const left = `<div class="qs"><div class="qc"><div class="tag" data-s="${subj(q)}">${NAMES[subj(q)]} <span>${esc(topics.get(q.topic).title)}</span></div>
    ${q.title ? `<h2>${esc(q.title)}</h2>` : ""}<div class="stem">${paras(q.stem, c)}</div>${fig(q.fig)}${graph(q.graph)}${c ? `<p class="m s">${q.calc ? "Calculator question" : "No calculator on the exam"}</p>` : ""}${shown && q.after ? fig(q.after) : ""}</div><div id="padh"></div></div>`;
  page(`<header class="top"><button class="ib" id="x" aria-label="Close">${icon("x")}</button><div class="pr" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${doneN}"><i style="width:${(doneN / n) * 100}%"></i></div>
    <button class="ib wide" id="grid" aria-label="Question ${run.i + 1} of ${n}, all questions">${icon("layout-grid")}<b>${run.i + 1}/${n}</b></button>${mock ? `<b id="time" class="time">${mins(run.left)}</b>` : ""}${q.hint && !mock && !frq ? `<button class="ib tl" id="hi" aria-label="Hint" title="Hint"${shown || a.hint ? " disabled" : ""}>${icon("lightbulb")}</button>` : ""}${subj(q) === "psych" ? "" : `<button class="ib tl" id="ca" aria-pressed="false" aria-label="Calculator" title="Calculator">${icon("calculator")}</button><button class="ib tl" id="pa" aria-pressed="false" aria-label="Drawing pad" title="Draw">${icon("pencil")}</button>`}</header>
    <main class="qa two">${left}<div class="as">${frq ? "" : opts(q, a, mock)}</div></main><footer class="ft" id="ft"></footer>`, { kind: "quiz" });
  frq ? steps(q, a) : foot(q, a, mock);
  const tip = (b) => { const d = document.createElement("p"); d.className = "tip"; d.innerHTML = text(q.hint, c); $(".qs").append(d); b.disabled = true; };
  if (a.hint && !shown && $("#hi")) tip($("#hi"));
  on("#hi", (b) => { a.hint = 1; save(); tip(b); });
  tools(subj(q), run.id + run.i);
  on("#x", () => { if (run.done) return result(); clock(); save(); go(run.back); });
  on("#grid", grid);
  onLeave(() => { padGone(); setTimeout(() => { if (!document.body.className.includes("quiz")) closeCalc(); }, 0); removeEventListener("keydown", keys); clearInterval(tick); if (run === mine) clock(); if (kv[at] === mine) set(at, mine); });
  addEventListener("keydown", keys);
  let tick = 0; if (mock) tick = setInterval(() => { if (document.hidden) return; run.left--; const el = $("#time"); if (el) el.textContent = mins(Math.max(0, run.left)); if (run.left % 5 === 0) save(); if (run.left <= 0) { clearInterval(tick); finishMock(); } }, 1000);
}

// Every choice has a small x on its right: it crosses the choice out, a second tap brings it back. a.out holds the crossed ones.
// A tap on the picked choice takes the pick back. okul.js uses the same two functions.
const SAY = (tr) => (tr ? ["şıkkını ele", "şıkkını geri getir"] : ["Cross out", "Bring back"]);
export const row = (btn, k, lt, a, shown, tr) => { if (shown) return btn; const off = a.out?.includes(k), w = SAY(tr)[off ? 1 : 0], say = tr ? `${lt} ${w}` : `${w} ${lt}`; return `<div class="ow${off ? " off" : ""}">${btn}<button class="xo" data-x="${k}" data-l="${lt}" aria-pressed="${!!off}" aria-label="${say}" title="${say}">${icon(off ? "rotate-ccw" : "x")}</button></div>`; };
export function picks(root, a, changed, tr) {
  const paint = () => { root.querySelectorAll(".ow").forEach((w) => { const o = w.querySelector(".o"), x = w.querySelector(".xo"), k = +o.dataset.k, off = !!a.out?.includes(k), t = SAY(tr)[off ? 1 : 0], say = tr ? `${x.dataset.l} ${t}` : `${t} ${x.dataset.l}`;
    o.classList.toggle("pick", k === a.pick); o.setAttribute("aria-pressed", k === a.pick); w.classList.toggle("off", off); x.setAttribute("aria-pressed", off); x.setAttribute("aria-label", say); x.title = say; x.innerHTML = icon(off ? "rotate-ccw" : "x"); }); };
  paint();
  root.querySelectorAll(".ow .o").forEach((b) => (b.onclick = () => { if (a.ok !== null) return; const k = +b.dataset.k; if (a.out?.includes(k)) a.out = a.out.filter((z) => z !== k); a.pick = a.pick === k ? null : k; paint(); changed(); }));
  root.querySelectorAll(".ow .xo").forEach((b) => (b.onclick = () => { if (a.ok !== null) return; const k = +b.dataset.x, l = a.out || []; a.out = l.includes(k) ? l.filter((z) => z !== k) : [...l, k]; if (a.pick === k) a.pick = null; paint(); changed(); }));
}
function opts(q, a, mock) {
  const c = calcQ(q), shown = a.ok !== null || run.done;
  return a.ord.map((k, i) => { const o = q.choices[k], cls = shown ? (o.ok ? "ok" : a.pick === k ? "no" : "") : a.pick === k ? "pick" : "";
    const why = shown && o.why && (o.ok || a.pick === k || open);
    return row(`<button class="o ch ${cls}" data-k="${k}"${shown ? " disabled" : ""}><b>${shown && o.ok ? icon("check") : shown && a.pick === k ? icon("x") : LT[i]}</b><span>${text(o.text, c)}${graph(o.graph, true)}${why ? `<em>${text(o.why, c)}</em>` : ""}</span></button>`, k, LT[i], a, shown); }).join("")
    + (shown && !mock ? `<div class="aft">${a.ok || a.pick === null ? "" : `<div class="mis" role="group" aria-label="What went wrong"><span class="m s">What went wrong?</span>${MIST.map((m, i) => `<button class="chip${a.mis === i ? " on" : ""}" data-m="${i}">${m}</button>`).join("")}</div>`}
      <div class="lk">${q.choices.filter((o) => o.why).length > 2 && !open ? `<button class="tb" id="all">${icon("eye")}Every reason</button>` : ""}${q.solution && calcQ(q) ? `<button class="tb" id="sol">${icon("pen-line")}Full solution</button>` : ""}${lessonsOf(q.topic).length ? `<button class="tb" id="les">${icon("book-open")}Lesson</button>` : ""}</div><div id="solb"></div></div>` : "");
}
const arrow = (id, d, off) => `<button class="ib ar" id="${id}" aria-label="${d < 0 ? "Previous question" : "Next question"}"${off ? " disabled" : ""}>${icon(d < 0 ? "arrow-left" : "arrow-right")}</button>`;
export const ends = (mid, lastQ, done, first = !run.i, fin = "Finish") => `${arrow("pv", -1, first)}<div class="mid">${mid}</div>${lastQ ? `<button class="ch b2 fin${done ? " on" : ""}" id="nx">${fin}</button>` : arrow("nx", 1).replace('class="ib ar"', `class="ib ar${done ? " on" : ""}"`)}`;
function foot(q, a, mock) {
  const shown = a.ok !== null || run.done, lastQ = run.i === run.qs.length - 1, ft = $("#ft"); if (!ft) return;
  ft.className = "ft" + (shown && !run.done ? (a.ok ? " ok" : " no") : "");
  if (mock) ft.innerHTML = ends(`<button class="ib wide${a.flag ? " on" : ""}" id="fl" aria-pressed="${!!a.flag}">${icon("flag")}<span>Flag</span></button>`, lastQ, a.pick !== null);
  else if (shown) ft.innerHTML = ends(`<b class="st" role="status">${a.ok ? "Right" : a.pick === null ? "Not answered" : "Not this one"}</b>`, lastQ, true);
  else ft.innerHTML = ends(`<button class="go ch" id="su"${a.pick === null ? " disabled" : ""}>Check</button>`, lastQ, false);
  on("#pv", () => move(-1)); on("#nx", next); on("#su", check);
  on("#fl", () => { a.flag = a.flag ? 0 : 1; save(); foot(q, a, mock); });
  bind(q, a, mock);
}
function bind(q, a, mock) {
  picks(app, a, () => { save(); $$("#su").forEach((z) => (z.disabled = a.pick === null)); if (mock) $("#nx")?.classList.toggle("on", a.pick !== null); });
  on(".chip", (b) => { a.mis = +b.dataset.m; save(); add({ kind: "mistake", ref: a.ev, item: q.id, mistake: a.mis }); $$(".chip").forEach((z) => z.classList.toggle("on", z === b)); });
  on("#all", () => { open = true; redo(q, a, mock); });
  on("#sol", (b) => { $("#solb").innerHTML = `<div class="sol">${lines(q.solution, true)}</div>`; fit(app); b.remove(); });
  on("#les", () => { clock(); save(); sessionStorage.setItem("lessonBack", "#/" + slot + "/go"); go("#/lesson/" + lessonsOf(q.topic)[0].id); });
}
function redo(q, a, mock) { $(".as").innerHTML = opts(q, a, mock); drawGraphs(app); foot(q, a, mock); if (a.ok !== null && $("#hi")) $("#hi").disabled = true; }
function log(q, a, extra) { return add({ item: q.id, skill: q.topic, subject: subj(q), answer: a.pick, ok: !!a.ok, seconds: Math.round(a.secs), mode: run.mode, run: run.id, ...(a.hint ? { hint: 1 } : {}), ...extra }).id; }
function check() {
  const a = run.qs[run.i], q = items.get(a.id); if (a.pick === null || a.ok !== null) return;
  clock(); a.ok = !!q.choices[a.pick].ok; a.ev = log(q, a); save();
  if (q.after) return draw();
  redo(q, a, false); $(".pr i").style.width = (run.qs.filter(answered).length / run.qs.length) * 100 + "%";
  $$(".o.ok,.o.no").forEach((b) => b.classList.add("now"));
}
function move(d) { pend?.(); const i = run.i + d; if (i < 0 || i >= run.qs.length) return; clock(); run.i = i; save(); draw(); }
function next() {
  if (run.i < run.qs.length - 1) return move(1);
  if (run.done) return result();
  // some are still empty: show which ones, finishing anyway is fine
  clock(); if (run.mode === "mock" || run.qs.some((a) => a.ok === null)) return grid();
  close1();
}
function close1() { run.done = true; run.i = 0; save(); result(); }
function keys(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  const a = run.qs[run.i], i = "abcde".indexOf(e.key.toLowerCase());
  if (e.key === "ArrowLeft") return move(-1);
  if (e.key === "ArrowRight") return move(1);
  if (i >= 0 && a.ord && i < a.ord.length && a.ok === null) { $$(e.shiftKey ? ".xo" : ".o", app)[i].click(); $$(".o", app)[i].focus({ preventScroll: true }); return; }
  if (e.key === "Enter" && !(e.target.tagName === "BUTTON" && !e.target.classList.contains("pick"))) { e.preventDefault(); const b = a.ok === null && !run.done && run.mode !== "mock" ? $("#su") || $("#ck") || $("#nx") : $("#nx"); if (b && !b.disabled) b.click(); }
}

// ---------- mock ----------
function grid() {
  pend?.(); clock(); const mock = run.mode === "mock" && !run.done, none = run.qs.filter((a) => (mock ? a.pick === null : a.ok === null)).length, d = document.createElement("dialog"); d.className = "sheet";
  d.innerHTML = `<h2>${none ? `${none} not answered` : "All answered"}</h2><div class="nums">${run.qs.map((a, i) => `<button data-i="${i}" class="${mock ? (a.pick !== null ? "d" : "") : a.ok === null ? "" : a.ok ? "r" : "w"}${i === run.i ? " on" : ""}${a.flag ? " f" : ""}" aria-label="Question ${i + 1}${mock ? (a.pick !== null ? ", answered" : "") : a.ok === null ? "" : a.ok ? ", right" : ", wrong"}${a.flag ? ", flagged" : ""}">${i + 1}</button>`).join("")}</div><div class="row"><button class="ch b2" id="bk">Go back</button>${run.done ? "" : `<button class="go ch" id="fin">${mock ? "Finish the exam" : "Finish"}</button>`}</div>`;
  document.body.append(d); d.showModal(); d.onclose = () => d.remove();
  d.onclick = (e) => { const b = e.target.closest("button"); if (!b) return e.target === d && d.close(); d.close(); if (b.id === "fin") mock ? finishMock() : close1(); else if (b.dataset.i) { run.i = +b.dataset.i; save(); draw(); } };
}
function finishMock() {
  if (run.done) return; clock(); let right = 0;
  for (const a of run.qs) { const q = items.get(a.id); if (a.pick === null) continue; a.ok = !!q.choices[a.pick].ok; if (a.ok) right++; a.ev = log(q, a); }   // empty ones are not saved as wrong
  run.done = true; run.i = 0; add({ kind: "mock", run: run.id, title: run.title, test: run.test, right, of: run.qs.length, seconds: run.total - Math.max(0, run.left) }); save(); result();
}
function result() {
  if (run.look) { run.look = 0; save(); }
  const n = run.qs.length, right = run.qs.filter((a) => a.ok).length, by = {}, mock = run.mode === "mock";
  run.qs.forEach((a) => { const t = items.get(a.id).topic; by[t] = by[t] || [0, 0]; by[t][1]++; if (a.ok) by[t][0]++; });
  const sub = mock && topics.get(items.get(run.qs[0].id).topic).subject, lg = mock && !/^all/.test(run.test) && extra.sheet[sub];
  const best = mock ? Math.max(...events.filter((e) => e.kind === "mock" && e.test === run.test).map((e) => e.right / e.of)) : 0;
  page(`<main class="pg res"><section class="big"><div class="stage" aria-hidden="true"></div><h1>${right} of ${n}</h1><p>${mock ? `${mins(run.total - Math.max(0, run.left))} used. Best ${Math.round(best * 100)}%.` : right === n ? "Every one right." : `${n - right} to see again.`}</p>
    <div class="row">${lg ? `<button class="go ch" id="lg">${esc(lg.longName)}</button><a class="ch b2" href="${run.back}">Done</a>` : `<a class="go ch" href="${run.back}">Done</a>`}${right < n ? `<button class="ch b2" id="again">${n - right > 1 ? `Repeat these ${n - right}` : "Repeat it"}</button>` : ""}</div>
    <div class="bars">${Object.entries(by).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t, [r, k]]) => `<a href="#/topic/${t}"><span>${esc(topics.get(t).title)}</span><i class="meter"><i style="width:${(r / k) * 100}%"></i></i><b>${r}/${k}</b></a>`).join("")}</div></section>
    <section class="rev">${run.qs.map((a, i) => { const q = items.get(a.id); return `<button class="ch rv ${a.ok ? "ok" : a.pick === null && !q.steps ? "" : "no"}" data-i="${i}"><b>${i + 1}</b><span>${text([].concat(q.stem)[0], calcQ(q))}</span></button>`; }).join("")}</section></main>`, { kind: "res" });
  // one topic: the camera flies to its house, the light goes on when the topic is strong now
  const ts = Object.keys(by), ss = [...new Set(ts.map((t) => topics.get(t).subject))], hs = [...new Set(ts.map(houseOf))], strong = hs.length === 1 && right / n >= 0.7 && tone(joined(partsOf(hs[0]))) === "y";
  stage($(".stage"), hs.length === 1 ? { house: ts[0], ...(strong && !run.seen ? { party: ts[0], from: "h" } : {}) } : { focus: ss.length === 1 ? ss[0] : "" }); if (!run.seen) { run.seen = 1; save(); }
  on("#lg", () => startRun(longSet(sub), { title: lg.longName, back: "#/mock" }));
  on("#again", () => startRun(run.qs.filter((a) => !a.ok).map((a) => items.get(a.id)), { mode: "topic", title: "Again", back: run.back }));
  on(".rv", (b) => { run.i = +b.dataset.i; run.look = 1; save(); draw(); });
}

// ---------- written questions, one part at a time ----------
const toNum = (s) => { let x = String(s).replace(/[−–]/g, "-").replace(/[$,%\s]/g, ""); const f = x.match(/^(-?[\d.]+)\/([\d.]+)$/); return f ? f[1] / f[2] : parseFloat(x); };
function steps(q, a) {
  const c = calcQ(q), only = run.mode === "today" ? 1 : q.steps.length, host = $(".as"), at = Object.keys(a.steps).length;
  host.innerHTML = q.steps.slice(0, Math.min(only, at + 1)).map((s, i) => { const d = a.steps[i]; return `<section class="part"><h3>${esc(s.label || `Part ${LT[i] ? LT[i].toLowerCase() : i + 1}`)}</h3><div class="stem">${paras(typeof s.prompt === "string" ? s.prompt.replace(/^Part [A-F]\. /, "") : s.prompt, c)}</div>${d ? "" : `<div class="in"></div>`}
    ${d ? `${d.typed ? `<p class="m">Your answer <b class="${d.hit === false ? "nt" : d.hit ? "yt" : ""}">${esc(d.typed)}</b></p>` : ""}<div class="sol">${lines(s.solution, c)}${s.fig ? fig(s.fig) : ""}</div><div class="pts">${s.points.map((p, k) => `<label><input type="checkbox" data-s="${i}" data-p="${k}"${d.pts[k] ? " checked" : ""}><span>${text(p, c)}</span></label>`).join("")}</div>` : ""}</section>`; }).join("");
  drawGraphs(app);
  const s = q.steps[at], more = at < only, ft = $("#ft"), lastQ = run.i === run.qs.length - 1;
  const got = () => { let g = 0, of = 0; Object.values(a.steps).forEach((d) => d.pts.forEach((p) => { of++; if (p) g++; })); return [g, of]; };
  if (more) {
    const box = $$(".in", app).pop(), typed = s.num !== undefined || (s.expected && !(s.expected.text && [].concat(s.expected.text).every((w) => w.length > 40))); let read = () => "";
    if (typed && c) { const m = mountInput({ root: box, placeholder: "Your answer" }); read = () => m.input.value; }
    else if (typed) { box.innerHTML = `<label class="num"><input inputmode="decimal" autocomplete="off" aria-label="Your answer"><span>${esc(s.unit || "")}</span></label>`; read = () => $("input", box).value; }
    else box.innerHTML = `<p class="m">${subj(q) === "psych" ? "Write it on paper first." : "Write it first, on paper or on the pad."}</p>`;
    ft.innerHTML = ends(`<button class="go ch" id="ck">${typed ? "Check" : "Show the answer"}</button>`, lastQ, false); on("#nx", next);
    const go1 = () => { const v = read().trim(); let hit = null; if (v) hit = s.num !== undefined ? Math.abs(toNum(v) - s.num) <= 0.06 : typedHit(v, s.expected);   // words can be right in many ways, compare them yourself
      a.steps[at] = { typed: v, hit, pts: s.points.map(() => (hit === true ? 1 : 0)) }; clock(); save(); steps(q, a); $$(".part", app)[at].scrollIntoView({ block: "start" }); };
    on("#ck", go1); $$("input", box).forEach((i) => (i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); go1(); } }));
  } else {
    ft.innerHTML = ends(`<b class="st" id="pt">${got().join(" of ")} points</b>`, lastQ, true);
    const close = () => { if (a.ok === null) { const [g, of] = got(); a.ok = g / of >= 0.7; a.ev = log(q, a, { got: g, of, answer: null }); save(); } };
    pend = close; on("#nx", () => { close(); next(); });
  }
  on("#pv", () => move(-1));
  $$(".pts input", app).forEach((x) => { x.disabled = a.ok !== null; x.onchange = () => { a.steps[x.dataset.s].pts[x.dataset.p] = x.checked ? 1 : 0; save(); const p = $("#pt"); if (p) p.textContent = got().join(" of ") + " points"; }; });
}
export { last };
