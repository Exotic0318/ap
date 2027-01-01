// Learn, lessons, cards, formulas, the graph lab, mock setup and history.
import { kv, set, events, add, backup, merge } from "./store.js";
import { core, extra, topics, items, byTopic, lessons, NAMES, ext, ofSubject, reached, lessonsOf } from "./content.js";
import { skills, recent, freshest, shuffle, wrongIds, streak, day, daysTo, hardMix, nextTest, longSet, plan as planDays } from "./stats.js";
import { text, paras, lines, fig, graph, mathLines, adas, esc, table } from "./draw.js";
import { page, on, onLeave, $, $$, app, go, mins, toast, dateText } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { importOld } from "./import.js";
import { icon } from "./icons.js";
import { tone } from "./home.js";
import { finder, wireFinder } from "./finder.js";
import { street } from "./scene.js";

const pct = (s) => (recent(s) === null ? "" : Math.round(recent(s) * 100) + "%");
const doneLesson = (id) => events.some((e) => e.kind === "lesson" && e.lesson === id);

// ten questions of one topic, the ones you have not seen or saw long ago come first
const practice = (t, back) => startRun(freshest((byTopic.get(t.id) || []).filter((q) => q.type === "mcq")).slice(0, 10), { title: t.title, back });

const long = (sub, back) => startRun(longSet(sub), { title: extra.sheet[sub].longName, back });
export function learn(sub = kv.learn || "calc") {
  if (!NAMES[sub]) sub = "calc"; if (kv.learn !== sub) set("learn", sub);
  const S = skills(), l = ofSubject(sub), units = [...new Set(l.map((t) => t.unit))], bad = wrongIds(sub).length;
  const more = { calc: `<a class="ch b2" href="#/formulas">${icon("sigma")}Formulas</a>`, macro: `<a class="ch b2" href="#/read/macro">${icon("book-open")}Read it all</a><a class="ch b2" href="#/lab">${icon("flask-conical")}Graph lab</a><button class="ch b2" id="ev">${icon("move")}Which curve moves</button>`, psych: "" }[sub], sh = extra.sheet[sub];
  const cards = deck(sub).length;
  const uname = (u) => (sub === "calc" ? core.units[u] : sub === "macro" ? ["", "Basic economic concepts", "Indicators and the business cycle", "National income and price"][u] : ["Research methods", "", "Cognition", "Development and learning"][u]);
  const on1 = l.filter(reached), lit = on1.filter((t) => tone(S.get(t.id)) === "y").length, test = nextTest(sub), first = (t) => on1.find((x) => (!test || !t || test.ids.includes(x.id)) && tone(S.get(x.id)) !== "y"), nx = first(true) || first(false) || on1[0];
  const lamp = (t) => { const k = tone(S.get(t.id)); return `<i class="lamp ${k}" role="img" aria-label="${{ y: "Strong", h: "Learning", x: "Weak" }[k] || "Not started"}"></i>`; };
  page(`<main class="pg learn" data-s="${sub}">${ext.tabs ? ext.tabs("ap") : ""}<div class="lt"><div class="tabs" role="group" aria-label="Class">${Object.entries(NAMES).map(([k, n]) => `<a href="#/learn/${k}" data-s="${k}"${k === sub ? ' aria-current="true"' : ""}>${n}</a>`).join("")}</div>${finder(sub)}</div>
    <div class="street"><canvas aria-hidden="true"></canvas><p><b>${lit} of ${on1.length}</b> houses lit</p></div>
    <div class="lg"><aside><button class="go ch nx" id="now"><span>Start now</span>${esc(nx.title)}</button>
      <div class="tools"><button class="ch b2" id="hard">${icon("flame")}Hard mix, every unit so far</button>${bad ? `<button class="ch b2 bad" id="wr">${icon("rotate-ccw")}My mistakes, ${bad}</button>` : ""}${sh ? `<a class="ch b2" href="#/sheet/${sub}">${icon("star")}${esc(sh.name)}</a><button class="ch b2" id="lq">${icon("pencil")}${esc(sh.longName)}</button>` : ""}${cards ? `<a class="ch b2" href="#/cards/${sub}">${icon("layers")}Term cards</a>` : ""}${more}</div></aside>
    <div class="us">${units.map((u) => { const ts = l.filter((t) => t.unit === u); return `<section class="unit"><h2>${u ? `Unit ${u}. ` : ""}${esc(uname(u))}</h2><div class="list">${ts.map((t) => `<a class="tp${reached(t) ? "" : " off"}" href="#/topic/${t.id}">${lamp(t)}<b>${esc(t.no)}</b><span>${esc(t.title)}</span><em>${pct(S.get(t.id))}</em></a>`).join("")}</div></section>`; }).join("")}</div></div></main>`, { menu: "Learn" });
  onLeave(street($(".street canvas"), on1.map((t) => tone(S.get(t.id)))));
  wireFinder(sub); on("#lq", () => long(sub, "#/learn/" + sub));
  on("#now", () => practice(nx, "#/learn/" + sub));
  on("#hard", () => startRun(hardMix(sub), { title: "Hard mix", back: "#/learn/" + sub }));
  on("#wr", () => startRun(wrongIds(sub).slice(0, 20).map((i) => items.get(i)), { mode: "mistakes", title: "My mistakes", back: "#/learn/" + sub }));
  on("#ev", () => startRun(freshest((byTopic.get("macro-3.3") || []).filter((q) => q.id.startsWith("me"))).slice(0, 10), { title: "Which curve moves", back: "#/learn/macro" }));
}
const pic = (p) => (p.graph ? `<div class="g">${graph(p.graph)}</div>` : fig(p));
export function topic(id) {
  const t = topics.get(id); if (!t) return go("#/learn");
  const all = byTopic.get(id) || [], of = (k) => all.filter((q) => q.type === k), s = skills().get(id), les = lessonsOf(id), back = "#/topic/" + id;
  const sets = [["mcq", "Practice", 10], ["puzzle", "Quick puzzles", 10], ["frq", t.subject === "psych" ? "Article question" : "Written questions", 1]].filter(([k]) => of(k).length);
  const pics = les.flatMap((l) => l.blocks.map((b, i) => ({ l: l.id, i, b })).filter((x) => x.b.pic)).slice(0, 4);
  page(`<main class="pg tpc" data-s="${t.subject}"><div><a class="tb" href="#/learn/${t.subject}">${icon("arrow-left")}${NAMES[t.subject]}</a><h1>${esc(t.title)}</h1><p class="m">${t.subject === "calc" ? "Class note " : ""}${esc(t.no)}${s ? `. ${s.right} of ${s.n} right so far` : ""}</p>
    <div class="pick1">${of("mcq").length ? `<button class="go ch" data-k="mcq" data-c="10">Start<span>${Math.min(10, of("mcq").length)} questions</span></button>` : ""}
    ${les.map((l) => `<a class="ch set" href="#/lesson/${l.id}">${icon("book-open")}<b>${les.length > 1 ? esc(l.title || t.title) : "Read the lesson"}</b>${doneLesson(l.id) ? icon("check") : icon("chevron-right")}</a>`).join("")}
    <div class="more1">${sets.filter(([k]) => k !== "mcq").map(([k, n, c]) => `<button class="ch b2" data-k="${k}" data-c="${c}">${n}<em>${of(k).length}</em></button>`).join("")}${of("mcq").some((q) => q.level === 3) ? `<button class="ch b2" data-k="hard" data-c="10">Only hard ones<em>${of("mcq").filter((q) => q.level === 3).length}</em></button>` : ""}</div></div></div>${pics.length ? `<div class="peek n${pics.length}">${pics.map((x) => `<a href="#/lesson/${x.l}" data-at="${x.i}">${pic(x.b.pic)}<b>${text(x.b.term || x.b.h || "", t.subject === "calc")}</b></a>`).join("")}</div>` : ""}</main>`, { menu: "Learn" });
  on("[data-at]", (b) => sessionStorage.setItem("lessonAt", b.dataset.at));
  on("[data-k]", (b) => { const k = b.dataset.k, l = k === "hard" ? of("mcq").filter((q) => q.level === 3) : of(k); startRun(freshest(l).slice(0, +b.dataset.c), { title: t.title, back }); });
}

// ---------- lesson ----------
// "<b>One</b>: text. <b>Two</b>: text." reads better with every part on its own line
const parted = (d, c) => { if (typeof d !== "string") return `<p>${text(d, c)}</p>`; const cut = d.split(/(?=<b>[^<]{3,40}<\/b>(?: \([^)]*\))?:)/); if (cut.length < 3) return `<p>${text(d, c)}</p>`;
  const lead = cut[0].startsWith("<b>") ? "" : cut.shift(); let tail = ""; const last = cut.pop(), m = last.match(/^(.*?:.*?\.)( [A-Z][^]*)$/); if (m && cut.length > 1) { cut.push(m[1]); tail = m[2].trim(); } else cut.push(last);
  return (lead.trim() ? `<p>${text(lead.trim(), c)}</p>` : "") + `<div class="sub">${cut.map((x) => `<p>${text(x.trim(), c)}</p>`).join("")}</div>` + (tail ? `<p>${text(tail, c)}</p>` : ""); };
const block = (b, i, c) => { let h = b.h ? `<h2>${text(b.h, c)}</h2>` : "";
  if (b.p) h += c ? paras(b.p, c) : [].concat(b.p).map((x) => parted(x, c)).join(""); if (b.list && b.list.length) h += `<ul>${b.list.map((x) => `<li>${text(x, c)}</li>`).join("")}</ul>`;
  if (b.term) h += `<h3>${text(b.term, c)}${b.tr ? ` <em lang="tr">${esc(b.tr)}</em>` : ""}</h3>${parted(b.def, c)}`;
  if (b.rule) h += `<h3>${text(b.rule, c)}</h3>${mathLines(b.math)}${b.note ? `<p>${text(b.note, c)}</p>` : ""}`; else if (b.math) h += mathLines(b.math);
  if (b.note && !b.rule) h += `<p class="m">${text(b.note, c)}</p>`; if (b.quote) h += [].concat(b.quote).map((x) => `<p class="quote">${text(x, c)}</p>`).join("");
  if (b.watch) h += `<h3>${icon("lightbulb")}Watch out</h3><p>${text(b.watch, c)}</p>`;
  const im = b.pic ? `<figure class="pic">${pic(b.pic)}${b.pic.say ? `<figcaption>${text(b.pic.say, c)}</figcaption>` : ""}</figure>` : "";
  h += fig(b.fig || (b.oldfig && { oldfig: b.oldfig })) + graph(b.graph);
  if (b.steps) h += `<ol>${b.steps.map((x) => `<li>${lines([x], c).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ol>`;
  if (b.q || b.options) h += `<h3>${text(b.q, c)}</h3><div class="ck" data-i="${i}">${b.options.map((o, k) => `<button class="o ch" data-k="${k}"><b>${"ABCDE"[k]}</b><span>${text(o, c)}</span></button>`).join("")}</div>`;
  return `<section data-b="${i}" class="bl${im ? " has" : ""}${b.watch ? " watch" : ""}${b.term ? " term" : ""}${b.options ? " chk" : ""}">${im ? `<div class="wd">${h}</div>${im}` : h}</section>`; };
const checks = (find, c) => on(".ck .o", (b) => { const w = b.closest(".ck"), x = find(w.dataset.i), k = +b.dataset.k; if (w.dataset.d) return; w.dataset.d = 1;
    $$(".o", w).forEach((z, j) => { z.disabled = true; if (j === x.right) z.classList.add("ok"); else if (j === k) z.classList.add("no"); });
    const why = x.whys ? (k === x.right ? x.whys[k] : x.whys[k] + " " + x.whys[x.right]) : x.why; if (why) w.insertAdjacentHTML("beforeend", `<p class="why">${text(why, c)}</p>`); });
export function lesson(id) {
  const l = lessons.find((x) => x.id === id); if (!l) return go("#/learn");
  const t = topics.get(l.topic), c = t.subject === "calc", from = sessionStorage.getItem("lessonBack"); sessionStorage.removeItem("lessonBack");
  page(`<main class="pg les" data-s="${t.subject}"><a class="tb" id="bk" href="${from || "#/topic/" + t.id}">${icon("arrow-left")}${from ? "Back to the question" : `${NAMES[t.subject]} ${esc(t.no)}`}</a><h1>${esc(l.title || t.title)}</h1>${from ? "" : `<button class="go ch dn">Practice this</button>`}<div class="flow">${l.blocks.map((b, i) => block(b, i, c)).join("")}</div>
    <div class="row end"><button class="go ch dn" id="dn">${from ? "Back to the question" : "Practice this"}</button></div></main>`, { menu: "Learn" });
  const spot = sessionStorage.getItem("lessonAt"); sessionStorage.removeItem("lessonAt");
  if (spot) { const el = $(`[data-b="${spot}"]`); if (el) { el.classList.add("here"); el.scrollIntoView({ block: "center" }); } }
  checks((i) => l.blocks[+i], c);
  on(".dn", () => { if (!doneLesson(id)) add({ kind: "lesson", lesson: id, skill: t.id, subject: t.subject }); from ? go(from) : practice(t, "#/topic/" + t.id); });
}

// ---------- every lesson of a class on one page ----------
export function read(sub) {
  if (!NAMES[sub]) return go("#/learn");
  const c = sub === "calc", l = ofSubject(sub).filter((t) => reached(t) && lessonsOf(t.id).length), all = [];
  const one = (b) => block(b, all.push(b) - 1, c);
  page(`<main class="pg les read" data-s="${sub}"><a class="tb" href="#/learn/${sub}">${icon("arrow-left")}${NAMES[sub]}</a><h1>Read it all</h1>
    <div class="row jump">${l.map((t) => `<button class="ch b2" data-t="${t.id}" aria-label="${esc(t.no + " " + t.title)}"${kv["read-" + sub] === t.id ? ' aria-current="true"' : ""}>${esc(t.no)}</button>`).join("")}</div>
    ${l.map((t) => `<section class="unit" id="r-${t.id}"><h2>${esc(t.no)} ${esc(t.title)}</h2>${lessonsOf(t.id).map((x) => `<div class="flow">${x.blocks.map(one).join("")}</div>`).join("")}<button class="tb up">${icon("arrow-up")}All topics</button></section>`).join("")}</main>`, { menu: "Learn" });
  on("[data-t]", (b) => document.getElementById("r-" + b.dataset.t).scrollIntoView()); on(".up", () => scrollTo(0, 0)); checks((i) => all[+i], c);
  // the topic you read last is marked in the list
  const eye = new IntersectionObserver((l) => l.forEach((e) => { if (!e.isIntersecting || scrollY < 200) return; const id = e.target.id.slice(2); set("read-" + sub, id); $$("[data-t]").forEach((b) => (b.dataset.t === id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); }), { rootMargin: "-40% 0px -59% 0px" });
  $$(".read .unit").forEach((e) => eye.observe(e)); onLeave(() => eye.disconnect());
}

// ---------- term cards ----------
const deck = (s) => [...lessons.filter((l) => topics.get(l.topic)?.subject === s).flatMap((l) => l.blocks.filter((b) => b.term).map((b) => ({ ...b, topic: l.topic }))), ...(s === "macro" ? extra.words.map(([term, tr]) => ({ term, tr })) : [])].filter((x, i, l) => l.findIndex((y) => y.term.toLowerCase() === x.term.toLowerCase()) === i);
export function cards(sub) {
  const all = deck(sub), c = sub === "calc", key = "cards-" + sub; if (!all.length) return go("#/learn");
  let st = kv[key] || { i: 0, know: {} }, only = false, shown = false;
  const draw = () => { let l = only ? all.filter((x) => !st.know[x.term]) : all; if (!l.length) { only = false; l = all; } const i = Math.min(st.i, l.length - 1), x = l[i];
    page(`<main class="pg cardp" data-s="${sub}"><div class="row sp"><a class="tb" href="#/learn/${sub}">${icon("arrow-left")}${NAMES[sub]}</a><button class="tb" id="on" aria-pressed="${only}">${only ? "All cards" : "Only the ones I do not know"}</button></div>
      <button class="ch card" id="cd" aria-label="Turn the card"><small>${i + 1} of ${l.length}</small><h1>${text(x.term, c)}</h1><div${shown ? "" : " hidden"}>${x.tr ? `<p class="tr" lang="tr">${esc(x.tr)}</p>` : ""}${x.def ? `<p>${text(x.def, c)}</p>` : ""}</div>${shown && x.pic ? `<div class="cp">${pic(x.pic)}</div>` : ""}</button>
      <div class="row mid">${shown ? `<button class="ch b2" id="no">Again</button><button class="go ch" id="ok">I know it</button>` : `<button class="ib" id="pv" aria-label="Previous"${i ? "" : " disabled"}>${icon("arrow-left")}</button><button class="go ch" id="sh">Show</button>`}</div></main>`, { menu: "Learn" });
    const mv = (d) => { st.i = (i + d + l.length) % l.length; shown = false; set(key, st); draw(); };
    on("#cd,#sh", () => { shown = !shown; draw(); }); on("#ok", () => { st.know[x.term] = 1; only ? (st.i = i % Math.max(1, l.length - 1), shown = false, set(key, st), draw()) : mv(1); }); on("#no", () => { delete st.know[x.term]; mv(1); }); on("#pv", () => mv(-1)); on("#on", () => { only = !only; st.i = 0; shown = false; draw(); }); };
  draw();
}
export function formulas() {
  page(`<main class="pg" data-s="calc"><a class="tb" href="#/learn/calc">${icon("arrow-left")}Calc AB</a><h1>Formulas</h1>${extra.formulas.map((u) => `<details class="fo"${u.unit === 5 ? " open" : ""}><summary><b>Unit ${u.unit}</b>${esc(u.title)}</summary><div class="flow">${u.groups.map((g) => `<section class="bl"><h3>${esc(g.title)}</h3>${g.items.map((x) => `<div class="fi"><b>${text(x.name, 1)}</b>${mathLines(x.tex)}${x.note ? `<p class="m s">${text(x.note, 1)}</p>` : ""}</div>`).join("")}</section>`).join("")}${u.traps?.length ? `<section class="bl watch"><h3>${icon("lightbulb")}Watch out</h3><ul>${u.traps.map((x) => `<li>${text(x, 1)}</li>`).join("")}</ul></section>` : ""}</div></details>`).join("")}</main>`, { menu: "Learn" });
}
// everything for one exam on one page, from content/sheet.json
export function sheet(sub) {
  const s = extra.sheet[sub]; if (!s) return learn(sub);
  page(`<main class="pg exs" data-s="${sub}"><a class="tb" href="#/learn/${sub}">${icon("arrow-left")}${esc(s.back)}</a><h1>${esc(s.title)}</h1><p class="lead">${esc(s.range)}</p><button class="go ch" id="fq">${esc(s.longName)}</button>
    ${s.lists.map(([h, groups]) => `<h2>${esc(h)}</h2>${groups.map(([u, rows]) => `<h3>${esc(u)}</h3><dl>${rows.map(([a, b, c]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd><dd class="m">${esc(c)}</dd></div>`).join("")}</dl>`).join("")}`).join("")}
    <h2>Do not mix up</h2><ul>${s.mix.map((x) => `<li>${text(x)}</li>`).join("")}</ul>
    <h2>${esc(s.gh)}</h2>${s.graphs.map(([u, l]) => `<h3>${esc(u)}</h3><div class="gg">${l.map((x) => `<figure class="pic"><b>${esc(x.t)}</b>${fig(x.fig)}<figcaption>${esc(x.say)}</figcaption></figure>`).join("")}</div>`).join("")}</main>`, { menu: "Learn" });
  on("#fq", () => long(sub, "#/sheet/" + sub));
  const id = "sheet-" + sub; if (!events.some((e) => e.lesson === id && e.t >= day())) add({ kind: "lesson", lesson: id, subject: sub });
}
// ---------- the days until the exams ----------
export function plan() {
  // one line for each class: exams first, then what to study
  const nm = (x) => x.o?.sub || NAMES[x.s], short = (x) => on1(x).replace(nm(x) + ", ", "").replace(nm(x) + " ", "");
  const byClass = (l) => { const g = new Map(); for (const x of [...l.filter((x) => x.exam).sort((a, b) => (a.exam.time || "") < (b.exam.time || "") ? -1 : 1), ...l.filter((x) => !x.exam)]) { const k = (x.exam ? "!" : "") + x.s; g.set(k, [...(g.get(k) || []), x]); } return [...g.values()].map((v) => v[0].exam ? `<p class="ex" data-s="${v[0].s}">${esc(on1(v[0]))}</p>` : `<p data-s="${v[0].s}"><b>${esc(nm(v[0]))}</b> ${v.map((x) => esc(short(x))).join(", ")}</p>`).join(""); };
  const days = ext.plan ? ext.plan(planDays()) : planDays(), on1 = (x) => (x.o ? x.o.title : x.exam ? `${NAMES[x.s]} ${x.exam.title}${x.exam.time ? ", " + x.exam.time : ""}` : x.mock ? `${NAMES[x.s]} mock` : x.sheet ? extra.sheet[x.s]?.title || "" : topics.get(x.id).title), to = (x) => (x.o ? x.o.href : x.mock ? "#/mock" : x.sheet ? "#/sheet/" + x.s : "#/topic/" + x.id);
  const name = (i) => (i === 1 ? "Tomorrow" : new Date(day() + i * 864e5 + 432e5).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }));
  const row = (x) => (x.exam ? `<b class="ex" data-s="${x.s}">${esc(on1(x))}</b>` : `<a data-s="${x.s}" href="${to(x)}"${x.done ? ' class="ok"' : ""}><i>${x.done ? icon("check") : ""}</i><span>${esc(on1(x))}</span><small>${x.o ? esc(x.o.sub) : x.id ? `${NAMES[x.s]} ${esc(topics.get(x.id).no)}` : NAMES[x.s]}</small></a>`);
  page(`<main class="pg plan"><a class="tb" href="#/">${icon("arrow-left")}Today</a><h1>Plan</h1>${days.length ? `<div class="pl"><section class="now"><h2>Today</h2>${days[0].map(row).join("") || `<p class="m">Nothing left today.</p>`}</section><section class="then">${days.slice(1).map((l, i) => (l.length ? `<div><h3>${name(i + 1)}</h3>${byClass(l)}</div>` : "")).join("")}</section></div>` : `<p class="lead">No exam in the next two weeks.</p>`}</main>`, { menu: "Today" });
}
export function lab(n = 0, s = 0) {
  const x = extra.labs[n], [a, r, p] = x[1], tabs = ["Start", "Short run", "Long run", ...(p ? ["Policy"] : [])], v = s ? x[1][s - 1] : [0, 0, 0, "All three curves cross at one point. This is long-run equilibrium.", "PL1", "YF", "natural rate"];
  page(`<main class="pg" data-s="macro"><a class="tb" href="#/learn/macro">${icon("arrow-left")}Macro</a><h1>Graph lab</h1><div class="row">${extra.labs.map((l, i) => `<button class="chip${i === n ? " on" : ""}" data-n="${i}">${esc(l[0])}</button>`).join("")}</div>
    <div class="cols"><section><div class="g">${adas({ a2: v[0], b2: v[1], l2: v[2] * 2 })}</div></section><section><div class="tabs">${tabs.map((t, i) => `<button data-t="${i}"${i === s ? ' aria-current="true"' : ""}>${t}</button>`).join("")}</div><p class="lead">${esc(v[3])}</p>${table([["Price level", "Real GDP", "Unemployment"], v.slice(4)])}</section></div></main>`, { menu: "Learn" });
  on("[data-n]", (b) => lab(+b.dataset.n, 1)); on("[data-t]", (b) => lab(n, +b.dataset.t));
}

// ---------- mock ----------
export function mock() {
  const r = saved("mock"), best = (id) => { const l = events.filter((e) => e.kind === "mock" && e.test === id); return l.length ? Math.round(Math.max(...l.map((e) => e.right / e.of)) * 100) : null; };
  const tests = core.events.filter((e) => !e.date || daysTo(e.date) >= 0).map((e) => ({ id: e.id, s: e.subject, n: e.mcq, min: e.minutes, title: e.title, ids: e.ids, date: e.date }));
  const gen = { calc: [15, 30], macro: [30, 35], psych: [25, 30] };
  Object.entries(gen).forEach(([s, [n, min]]) => tests.push({ id: "all-" + s, s, n, min, title: "Everything so far", ids: ofSubject(s).filter(reached).map((t) => t.id) }));
  const pool = (t) => t.ids.flatMap((i) => (byTopic.get(i) || []).filter((q) => q.type === "mcq" && !(t.s === "calc" && q.calc)));
  page(`<main class="pg"><h1>Mock</h1>${r ? `<button class="go ch" id="mk">Continue ${esc(r.title)}<span>${mins(r.left)} left</span></button>` : ""}<div class="mocks">${["psych", "macro", "calc"].map((s) => `<section data-s="${s}"><h2>${NAMES[s]}</h2>${tests.filter((t) => t.s === s).map((t) => `<button class="ch set mk" data-id="${t.id}"><b>${esc(t.title)}</b><em>${t.date ? `${daysTo(t.date) === 0 ? "Today" : daysTo(t.date) === 1 ? "Tomorrow" : `In ${daysTo(t.date)} days`}<br>` : ""}${t.n} questions, ${t.min} min${best(t.id) !== null ? `, best ${best(t.id)}%` : ""}</em></button>`).join("")}${extra.sheet[s] ? `<button class="ch set mq" data-l="${s}"><b>${esc(extra.sheet[s].longName)}</b><em>The written part of the exam</em></button>` : ""}</section>`).join("")}</div>${ext.mocks ? ext.mocks() : ""}</main>`, { menu: "Mock" });
  on(".mq", (b) => long(b.dataset.l, "#/mock"));
  on("#mk", () => resume("mock"));
  on(".mk", (b) => { const t = tests.find((x) => x.id === b.dataset.id);
    // the same number from each topic, as far as possible
    const by = shuffle(t.ids).map((i) => freshest(pool({ ...t, ids: [i] }))).filter((l) => l.length), list = [], stems = new Set(); while (list.length < t.n && by.some((l) => l.length)) for (const l of by) { const q = l.shift(); if (q && list.length < t.n && !stems.has(String(q.stem))) { stems.add(String(q.stem)); list.push(q); } }
    const start = () => startRun(shuffle(list), { mode: "mock", title: `${NAMES[t.s]}, ${t.title}`, back: "#/mock", minutes: t.min, test: t.id });
    if (!r) return start(); if (b.dataset.sure) return start(); b.dataset.sure = 1; $("em", b).textContent = "This replaces the mock you started. Tap again."; });
}

// ---------- history ----------
export function history() {
  const S = skills(), real = events.filter((e) => e.item && !e.kind && e.mode !== "import"), days = []; for (let i = 13; i >= 0; i--) { const d = day(Date.now() - i * 864e5), l = real.filter((e) => day(e.t) === d); days.push([d, l.length, l.filter((e) => e.ok).length]); }
  const max = Math.max(10, ...days.map((d) => d[1])), mocks = events.filter((e) => e.kind === "mock").reverse(), mis = [0, 0, 0, 0], lastMis = {}; events.filter((e) => e.kind === "mistake").forEach((e) => (lastMis[e.ref] = e.mistake)); Object.values(lastMis).forEach((m) => mis[m]++);
  const sure = real.filter((e) => e.confidence === 2), sr = sure.filter((e) => e.ok).length, weak = [...S].filter(([t, s]) => topics.has(t) && s.n >= 3).map(([t, s]) => [topics.get(t), recent(s)]).sort((a, b) => a[1] - b[1]).slice(0, 6);
  page(`<main class="pg"><h1>History</h1>${real.length ? `<div class="cols"><section><h2>Last 14 days</h2><div class="days">${days.map(([d, n, ok]) => `<div title="${n} answers"><i style="height:${(n / max) * 100}%"><i style="height:${n ? (ok / n) * 100 : 0}%"></i></i><small>${new Date(d).getDate()}</small></div>`).join("")}</div><p>${real.length} answers, ${Math.round((real.filter((e) => e.ok).length / real.length) * 100)}% right. ${streak()} ${streak() === 1 ? "day" : "days"} in a row.${sure.length ? ` When you said sure, you were right ${Math.round((sr / sure.length) * 100)}% of the time.` : ""}</p></section>
    <section><h2>Weakest topics</h2>${weak.length ? `<div class="bars">${weak.map(([t, r]) => `<a href="#/topic/${t.id}"><span>${esc(t.title)}</span><i class="meter"><i style="width:${r * 100}%"></i></i><b>${Math.round(r * 100)}%</b></a>`).join("")}</div>` : `<p class="m">Answer a few more questions first.</p>`}</section>
    ${mocks.length ? `<section><h2>Mocks</h2>${table([["Mock", "Score", "Time"], ...mocks.slice(0, 12).map((e) => [e.title, `${e.right} of ${e.of}`, mins(e.seconds)])])}</section>` : ""}${mis.some(Boolean) ? `<section><h2>Why you miss</h2>${table([["Reason", "Times"], ...["Did not know it", "Mixed up two ideas", "Read too fast", "Calculation slip"].map((n, i) => [n, String(mis[i])]).filter((x) => x[1] !== "0")])}</section>` : ""}</div>` : `<p class="lead">Your answers will show up here.</p>`}
    <section class="keep"><h2>Your progress</h2><div class="row"><button class="ch b2" id="ex">${icon("download")}Save a copy</button><button class="ch b2" id="im">${icon("upload")}Load a copy</button><input type="file" id="fi" accept=".json,application/json" hidden></div></section></main>`, { menu: "History" });
  on("#ex", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([backup()], { type: "application/json" })); a.download = `ap-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  on("#im", () => $("#fi").click());
  $("#fi").onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); const n = j.app === "ap-study" ? merge(j.events) : importOld(j); if (n < 0) throw 0; toast(n ? `${n} answers added` : "Nothing new in this file"); history(); } catch { toast("This file is not a progress copy."); } };
}
