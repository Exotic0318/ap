// Learn, lessons, cards, formulas, the graph lab, mock setup and history.
import { kv, set, events, add, backup, merge } from "./store.js";
import { core, extra, topics, items, byTopic, lessons, NAMES, LABEL, ext, ofSubject, reached, lessonsOf, housesOf, houseOf, partsOf } from "./content.js";
import { skills, joined, recent, freshest, shuffle, wrongIds, streak, day, ahead, hardMix, nextIds, longSet, plan as planDays } from "./stats.js";
import { text, paras, lines, fig, graph, mathLines, adas, esc, table } from "./draw.js";
import { page, on, jumps, onLeave, $, $$, app, go, mins, toast, dateText, T, loc } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { importOld } from "./import.js";
import { icon } from "./icons.js";
import { place } from "./model.js";
import { MODELS } from "./models/ap.js";
import { tone, inExam, classes, when2, stage, link, switcher } from "./town.js";
import { finder, wireFinder } from "./finder.js";
import { solve } from "./home.js";

const pct = (s) => (recent(s) === null ? "" : Math.round(recent(s) * 100) + "%");
const doneLesson = (id) => events.some((e) => e.kind === "lesson" && e.lesson === id);

// ten questions of one topic, the ones you have not seen or saw long ago come first
const practice = (t, back) => { const g = (t.ids || [t.id]).map((i) => freshest((byTopic.get(i) || []).filter((q) => q.type === "mcq"))), l = []; for (let i = 0; l.length < 10 && g.some((x) => x[i]); i++) for (const x of g) if (x[i] && l.length < 10) l.push(x[i]); startRun(g.length > 1 ? shuffle(l) : l, { title: t.title, back }); };

const long = (sub, back) => startRun(longSet(sub), { title: `${NAMES[sub]}, written questions`, back });
const day1 = (e) => new Date(e.date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
// every unit of the AP course, also the ones the class has not started
const COURSE = { macro: ["Basic economic concepts", "Indicators and the business cycle", "National income and price", "Financial sector", "Stabilization policies in the long run", "Open economy"], psych: ["Research methods", "Biological bases of behavior", "Cognition", "Development and learning", "Social psychology and personality", "Mental and physical health"] };
// the topics button always opens the whole map, an island opens its class (Ali, 2027-01-01)
function map() {
  page(`<main id="map"><h1 class="vh">${T("Learn", "Konular")}</h1><div class="stage" aria-hidden="true"></div><div class="mpl" role="group" aria-label="${T("Classes", "Dersler")}">${classes().map((c) => `<a href="${c.href}" data-s="${c.id}" data-stop="${c.id}">${esc(c.name)}</a>`).join("")}</div></main>`, { menu: "Learn", kind: "sea" });
  link(); stage($(".stage"), { short: innerWidth < 900 && classes().length > 3 });
}
export function learn(sub) {
  if (!sub) return map();
  if (!NAMES[sub]) return go("#/learn");
  const l = ofSubject(sub), bad = wrongIds(sub).length, me = classes().find((c) => c.id === sub), e = me.exam, sh = extra.sheet[sub];
  const more = { calc: `<a href="#/formulas">${icon("sigma")}Formulas</a>`, macro: `<a href="#/read/macro">${icon("book-open")}Read it all</a><a href="#/lab">${icon("flask-conical")}Graph lab</a><button id="ev">${icon("move")}Which curve moves</button>`, psych: "" }[sub], cards = deck(sub).length;
  const uname = (u) => (sub === "calc" ? core.units[u] : COURSE[sub][u - (sub === "macro" ? 1 : 0)]), us = sub === "calc" ? Object.keys(core.units).map(Number) : COURSE[sub].map((_, i) => i + (sub === "macro" ? 1 : 0));
  // the unit strip says two things only: full colour is in the next exam, a coloured frame was taught but is not in it, pale is not taught yet (Ali, 2027-01-02)
  const no = (t) => parseFloat(t.no), here = l.filter(reached).sort((a, b) => no(b) - no(a))[0], ask = new Set(e?.ids || e?.topics || []), full = (u) => { const ts = l.filter((t) => t.unit === u); return ts.some((t) => (e ? ask.has(t.id) : reached(t))) ? "d" : ts.some(reached) ? "p" : "n"; }, say = { d: e ? "In this exam" : "Taught", p: "Taught, not in this exam", n: "Not taught yet" };
  const strip = `<section class="unit uns"><h2>Units<small>Class is at ${sub === "calc" ? "note " : ""}${esc(here.no)}</small></h2><div>${us.map((u) => `<button class="${full(u)}" data-u="${u}" aria-label="Unit ${u}, ${esc(uname(u))}, ${say[full(u)]}">${u}</button>`).join("")}</div><p>${["d", "p", "n"].filter((k) => us.some((u) => full(u) === k)).map((k) => `<span><i class="${k}"></i>${say[k]}</span>`).join("")}</p></section>`;
  const row = (t) => { const m = joined(partsOf(t)), k = tone(m); return `<a class="tp${got(t) ? "" : " off"}" href="#/topic/${t.id}"><i class="lamp ${k}" role="img" aria-label="${{ y: "Strong", h: "Learning", x: "Weak" }[k] || "Not started"}"></i><b>${esc(t.no)}</b><span>${esc(t.title)}</span>${t.ids.includes(here.id) ? `<strong class="at">Class is here</strong>` : ""}<em>${pct(m)}</em></a>`; }, got = (h) => h.ids.some((i) => reached(topics.get(i))), hl = housesOf(sub);
  const group = (ts) => [...new Set(ts.map((t) => t.unit))].map((u) => `<h3 data-h="${u}">${u ? `Unit ${u}. ` : ""}${esc(uname(u))}</h3><div class="list">${ts.filter((t) => t.unit === u).map(row).join("")}</div>`).join("");
  const asked = (h) => h.ids.some((i) => inExam(topics.get(i))), on1 = hl.filter(got), mine = on1.filter(asked), out = on1.filter((t) => !asked(t)), later = hl.filter((t) => !got(t)), part = (h, ts, empty = []) => (ts.length || empty.length ? `<section class="unit"><h2>${h}</h2>${group(ts)}${empty.map((u) => `<h3 class="off" data-h="${u}">Unit ${u}. ${esc(uname(u))}</h3>`).join("")}</section>` : "");
  page(`<main class="pg cls" data-s="${sub}"><div class="stage" aria-hidden="true" data-say="One house, one topic"></div><div class="col">${switcher(sub)}<h1>${NAMES[sub]}</h1>
    ${e ? `<p class="exd"><b>School exam ${me.left === 0 ? "today" : me.left === 1 ? "tomorrow" : `in ${me.left} days`}</b><span>${day1(e)}${e.time ? ", " + e.time : ""}${e.room ? ", " + esc(e.room) : ""}</span></p>` : ""}
    <button class="go ch nx" id="now">Start<span>${esc(me.next.title)}</span></button>
    <div class="tools"><button id="hard">${icon("flame")}Hard mix</button>${bad ? `<button id="wr">${icon("rotate-ccw")}My mistakes, ${bad}</button>` : ""}${sh ? `<a href="#/sheet/${sub}">${icon("star")}${esc(sh.name)}</a><button id="lq">${icon("pencil")}${esc(sh.longName)}</button>` : ""}<a href="#/mock">${icon("timer")}Exam practice</a>${cards ? `<a href="#/cards/${sub}">${icon("layers")}Term cards</a>` : ""}${more}</div>
    ${finder(sub)}${strip}${part(e ? `In this ${e.kind === "quiz" ? "quiz" : "exam"}<small>${me.ready} of ${me.of} ready</small>` : `Topics<small>${me.ready} of ${me.of} ready</small>`, mine)}${part("Not in this exam", out)}${part("Not taught yet", later, us.filter((u) => !l.some((t) => t.unit === u)))}</div></main>`, { menu: "Learn", kind: "sea" });
  wireFinder(sub); link(); stage($(".stage"), { focus: sub }); on("[data-u]", (b) => $(`[data-h="${b.dataset.u}"]`).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" })); on("#lq", () => long(sub, "#/learn/" + sub));
  on("#now", () => practice(me.next, "#/learn/" + sub));
  on("#hard", () => startRun(hardMix(sub), { title: "Hard mix", back: "#/learn/" + sub }));
  on("#wr", () => startRun(wrongIds(sub).slice(0, 20).map((i) => items.get(i)), { mode: "mistakes", title: "My mistakes", back: "#/learn/" + sub }));
  on("#ev", () => startRun(freshest((byTopic.get("macro-3.3") || []).filter((q) => q.id.startsWith("me"))).slice(0, 10), { title: "Which curve moves", back: "#/learn/macro" }));
}
const pic = (p) => (p.graph ? `<div class="g">${graph(p.graph)}</div>` : fig(p));
export function topic(id) {
  const t0 = topics.get(id); if (!t0) return go("#/learn"); const h = houseOf(id), ids = partsOf(h), t = { ...t0, title: h.title, no: h.no, ids };
  const all = ids.flatMap((i) => byTopic.get(i) || []), of = (k) => all.filter((q) => q.type === k), s = joined(ids), les = ids.flatMap(lessonsOf), back = "#/topic/" + id;
  const sets = [["mcq", "Practice", 10], ["puzzle", "Quick puzzles", 10], ["frq", t.subject === "psych" ? "Article question" : "Written questions", 1]].filter(([k]) => of(k).length);
  // every picture says what it shows. "The ideas" is the heading of every Calc lesson, so there its own sentence is used
  const capt = ({ l, b }) => (b.h === "The ideas" ? b.pic.say || topics.get(lessons.find((x) => x.id === l).topic).title : b.term || b.h || ""), pics = les.flatMap((l) => l.blocks.map((b, i) => ({ l: l.id, i, b })).filter((x) => x.b.pic)).filter((x, i, a) => a.findIndex((y) => capt(y) === capt(x)) === i).slice(0, 4);
  const lname = (l) => { if (les.length < 2) return "Read the lesson"; const n = topics.get(l.topic).title; return n === t.title || ids.length === 1 ? l.title || t.title : l.title && les.some((x) => x !== l && x.topic === l.topic) ? `${n}. ${l.title}` : n; };
  page(`<main class="pg tpc" data-s="${t.subject}"><div><a class="tb" href="#/learn/${t.subject}">${icon("arrow-left")}${NAMES[t.subject]}</a><h1>${esc(t.title)}</h1><p class="m">${t.subject === "calc" ? "Class note " : ""}${esc(t.no)}${s ? `. ${s.right} of ${s.n} right so far` : ""}</p>${reached(t0) && !ids.some((i) => inExam(topics.get(i))) ? `<p class="noex">Not in the next exam</p>` : ""}
    <div class="pick1">${of("mcq").length ? `<button class="go ch nx" data-k="mcq" data-c="10">Start<span>${Math.min(10, of("mcq").length)} questions</span></button>` : ""}
    ${les.map((l) => `<a class="ch set" href="#/lesson/${l.id}">${icon("book-open")}<b>${esc(lname(l))}</b>${doneLesson(l.id) ? icon("check") : icon("chevron-right")}</a>`).join("")}
    <div class="more1">${sets.filter(([k]) => k !== "mcq").map(([k, n, c]) => `<button class="ch b2" data-k="${k}" data-c="${c}">${n}<em>${of(k).length}</em></button>`).join("")}${of("mcq").some((q) => q.level === 3) ? `<button class="ch b2" data-k="hard" data-c="10">Only hard ones<em>${of("mcq").filter((q) => q.level === 3).length}</em></button>` : ""}</div></div></div>${pics.length ? `<div class="peek n${pics.length}">${pics.map((x) => `<a href="#/lesson/${x.l}" data-at="${x.i}">${pic(x.b.pic)}<b>${text(capt(x), t.subject === "calc")}</b></a>`).join("")}</div>` : ""}</main>`, { menu: "Learn" });
  on("[data-at]", (b) => sessionStorage.setItem("lessonAt", b.dataset.at));
  on("[data-k]", (b) => { const k = b.dataset.k; if (k === "mcq") return practice(t, back); const l = k === "hard" ? of("mcq").filter((q) => q.level === 3) : of(k); startRun(freshest(l).slice(0, +b.dataset.c), { title: t.title, back }); });
}

// ---------- lesson ----------
// the Turkish word stays hidden until it is asked for (Ali, 2027-01-01)
document.addEventListener("click", (e) => { const b = e.target.closest(".trb"); if (!b) return; const m = b.nextElementSibling; m.hidden = !m.hidden; b.setAttribute("aria-expanded", !m.hidden); });
// "<b>One</b>: text. <b>Two</b>: text." reads better with every part on its own line
const parted = (d, c) => { if (typeof d !== "string") return `<p>${text(d, c)}</p>`; const cut = d.split(/(?=<b>[^<]{3,40}<\/b>(?: \([^)]*\))?:)/); if (cut.length < 3) return `<p>${text(d, c)}</p>`;
  const lead = cut[0].startsWith("<b>") ? "" : cut.shift(); let tail = ""; const last = cut.pop(), m = last.match(/^(.*?:.*?\.)( [A-Z][^]*)$/); if (m && cut.length > 1) { cut.push(m[1]); tail = m[2].trim(); } else cut.push(last);
  return (lead.trim() ? `<p>${text(lead.trim(), c)}</p>` : "") + `<div class="sub">${cut.map((x) => `<p>${text(x.trim(), c)}</p>`).join("")}</div>` + (tail ? `<p>${text(tail, c)}</p>` : ""); };
const block = (b, i, c) => { let h = b.h ? `<h2>${text(b.h, c)}</h2>` : "";
  if (b.p) h += c ? paras(b.p, c) : [].concat(b.p).map((x) => parted(x, c)).join(""); if (b.list && b.list.length) h += `<ul>${b.list.map((x) => `<li>${text(x, c)}</li>`).join("")}</ul>`;
  if (b.term) h += `<h3>${text(b.term, c)}${b.tr ? ` <button class="trb" aria-expanded="false" aria-label="In Turkish" title="In Turkish">${icon("languages")}</button><em lang="tr" hidden>${esc(b.tr)}</em>` : ""}</h3>${parted(b.def, c)}`;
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
  place($(".flow"), MODELS[id], "en");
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
// cards of the next exam come first
const deck = (s) => { const ids = nextIds(s) || []; return [...lessons.filter((l) => topics.get(l.topic)?.subject === s).flatMap((l) => l.blocks.filter((b) => b.term).map((b) => ({ ...b, topic: l.topic }))), ...(s === "macro" ? extra.words.map(([term, tr]) => ({ term, tr })) : [])].filter((x, i, l) => l.findIndex((y) => y.term.toLowerCase() === x.term.toLowerCase()) === i).sort((a, b) => ids.includes(b.topic) - ids.includes(a.topic)); };
export function cards(sub) {
  const all = deck(sub), c = sub === "calc", key = "cards-" + sub; if (!all.length) return go("#/learn");
  let st = { i: 0, know: {}, ...kv[key] }, only = false, shown = false;
  const draw = () => { let l = only ? all.filter((x) => !st.know[x.term]) : all; if (!l.length) { only = false; l = all; } const i = Math.min(st.i, l.length - 1), x = l[i];
    page(`<main class="pg cardp" data-s="${sub}"><div class="row sp"><a class="tb" href="#/learn/${sub}">${icon("arrow-left")}${NAMES[sub]}</a><button class="tb" id="on" aria-pressed="${only}">${only ? "All cards" : "Only the ones I do not know"}</button></div>
      <button class="ch card" id="cd" aria-label="Turn the card"><small>${i + 1} of ${l.length}</small><h1>${text(x.term, c)}</h1><div${shown ? "" : " hidden"}>${x.tr ? `<p class="tr" lang="tr">${esc(x.tr)}</p>` : ""}${x.def ? `<p>${text(x.def, c)}</p>` : ""}</div>${shown && x.pic ? `<div class="cp">${pic(x.pic)}</div>` : ""}</button>
      <div class="row mid">${shown ? `<button class="ch b2" id="no">Again</button><button class="go ch" id="ok">I know it</button>` : `<button class="ib" id="pv" aria-label="Previous"${i ? "" : " disabled"}>${icon("arrow-left")}</button><button class="go ch" id="sh">Show</button>`}</div></main>`, { menu: "Learn" });
    const mv = (d) => { st.i = (i + d + l.length) % l.length; shown = false; set(key, st); draw(); };
    on("#cd,#sh", () => { shown = !shown; draw(); }); on("#ok", () => { st.know[x.term] = 1; only ? (st.i = i % Math.max(1, l.length - 1), shown = false, set(key, st), draw()) : mv(1); }); on("#no", () => { delete st.know[x.term]; mv(1); }); on("#pv", () => mv(-1)); on("#on", () => { only = !only; st.i = 0; shown = false; draw(); }); };
  draw();
}
export function formulas() {
  if (!events.some((e) => e.lesson === "sheet-calc" && e.t >= day())) add({ kind: "lesson", lesson: "sheet-calc", subject: "calc" });
  page(`<main class="pg" data-s="calc"><a class="tb" href="#/learn/calc">${icon("arrow-left")}Calc AB</a><h1>Formulas</h1>${extra.formulas.map((u) => `<details class="fo"${u.unit === 5 ? " open" : ""}><summary><b>Unit ${u.unit}</b>${esc(u.title)}</summary><div class="flow">${u.groups.map((g) => `<section class="bl"><h3>${esc(g.title)}</h3>${g.items.map((x) => `<div class="fi"><b>${text(x.name, 1)}</b>${mathLines(x.tex)}${x.note ? `<p class="m s">${text(x.note, 1)}</p>` : ""}</div>`).join("")}</section>`).join("")}${u.traps?.length ? `<section class="bl watch"><h3>${icon("lightbulb")}Watch out</h3><ul>${u.traps.map((x) => `<li>${text(x, 1)}</li>`).join("")}</ul></section>` : ""}</div></details>`).join("")}</main>`, { menu: "Learn" });
}
// everything for one exam on one page, from content/sheet.json
export function sheet(sub) {
  const s = extra.sheet[sub]; if (!s) return learn(sub);
  page(`<main class="pg exs" data-s="${sub}"><a class="tb" href="#/learn/${sub}">${icon("arrow-left")}${esc(s.back)}</a><h1>${esc(s.title)}</h1><p class="lead">${esc(s.range)}</p><button class="go ch" id="fq">${esc(s.longName)}</button>
    ${s.lists.map(([h, groups]) => `<h2>${esc(h)}</h2>${groups.map(([u, rows]) => `<h3>${esc(u)}</h3><dl>${rows.map(([a, b, c]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd><dd class="m">${esc(c)}</dd></div>`).join("")}</dl>`).join("")}`).join("")}
    <h2>Do not mix up</h2><ul>${s.mix.map((x) => `<li>${text(x)}</li>`).join("")}</ul>
    <h2>${esc(s.gh)}</h2>${s.graphs.map(([u, l]) => `<h3>${esc(u)}</h3><div class="gg">${l.map((x) => `<figure class="pic"><b>${esc(x.t)}</b>${fig(x.fig)}<figcaption>${esc(x.say)}</figcaption></figure>`).join("")}</div>`).join("")}</main>`, { menu: "Learn" });
  jumps($(".exs"), $("#fq")); on("#fq", () => long(sub, "#/sheet/" + sub));
  const id = "sheet-" + sub; if (!events.some((e) => e.lesson === id && e.t >= day())) add({ kind: "lesson", lesson: id, subject: sub });
}
// ---------- the days until the exams ----------
export function plan() {
  const days = planDays(), tr = !!ext.exams, nm = (x) => x.o?.sub || LABEL[x.s] || NAMES[x.s], tidy = (x, n) => x.replace(n + ", ", "").replace(n + " ", "").replace(/^./, (c) => c.toLocaleUpperCase(tr ? "tr" : "en"));
  const title = (x) => (x.check ? T("Find your weak topics", "Zayıf konularını bul") : x.o ? x.o.title : x.exam ? `${NAMES[x.s]} ${x.exam.title}` : x.mock ? T(`${NAMES[x.s]} exam practice`, "Sınav denemesi") : x.sheet ? T(extra.sheet[x.s]?.title || "", "Tek sayfa özet") : x.title || topics.get(x.id).title), to = (x) => (x.o ? x.o.href : x.mock ? "#/mock" : x.sheet ? "#/sheet/" + x.s : "#/topic/" + x.id);
  const name = (x) => tidy(title(x), nm(x)) + (x.again ? T(", again", ", tekrar") : ""), took = (l) => l.filter((x) => !x.done).reduce((a, x) => a + (x.min || 0), 0), span = (m) => (m < 60 ? T(`${m} min`, `${m} dk`) : (m = Math.round(m / 30) / 2, T(`${m} h`, `${String(m).replace(".", ",")} saat`)));
  const weak = (x) => (x.p !== undefined && x.p !== null && x.p >= 0 && x.p < 0.7 ? `<em>${T(`${Math.round(x.p * 100)}% right`, `%${Math.round(x.p * 100)} doğru`)}</em>` : "");
  const date = (i) => new Date(day() + i * 864e5 + 432e5), item = (x) => { const a = `${x.done ? ' class="ok"' : ""}><i>${x.done ? icon("check") : ""}</i><span>${esc(name(x))}</span>${weak(x)}`; return x.check ? `<button data-solve="${x.s}"${a}</button>` : `<a href="${to(x)}"${a}</a>`; };
  const line = (l, i) => { const ex = l.filter((x) => x.exam).sort((a, b) => ((a.exam.time || "") < (b.exam.time || "") ? -1 : 1)), g = new Map(), m = took(l); l.filter((x) => !x.exam).forEach((x) => g.set(x.s, [...(g.get(x.s) || []), x]));
    return `<section class="dy${i ? "" : " now"}"><h2><b>${date(i).getDate()}</b>${i === 0 ? T("Today", "Bugün") : i === 1 ? T("Tomorrow", "Yarın") : date(i).toLocaleDateString(loc(), { weekday: "long" })}${m ? `<small>${span(m)}</small>` : ""}</h2><div>${ex.map((x) => `<a class="ex" data-s="${x.s}" href="${x.o ? x.o.href : "#/learn/" + x.s}"><b>${esc(nm(x))}${T(" exam", " sınavı")}</b><span>${[x.exam.time && T(x.exam.time, x.exam.time.replace(":", ".")), x.exam.room || ext.room?.(x.s, x.exam.date)?.room].filter(Boolean).map(esc).join(", ")}</span></a>`).join("")}${[...g.values()].map((v, k) => { const dn = v.filter((x) => x.done).length; return `<details data-s="${v[0].s}"${i || k ? "" : " open"}><summary><b>${esc(nm(v[0]))}</b><span>${v.slice(0, v.length > 3 ? 2 : 3).map((x) => esc(name(x))).join(", ")}${v.length > 3 ? T(` and ${v.length - 2} more`, ` ve ${v.length - 2} konu daha`) : ""}</span><em>${dn ? `${dn}/` : ""}${v.length}</em></summary>${v.map(item).join("")}</details>`; }).join("") || (ex.length ? "" : `<p class="m">${T("Nothing left", "Boş")}</p>`)}</div></section>`; };
  // his own word for every class. It changes the minutes of a topic until his answers say more
  const mine = classes().filter((c) => c.left !== null && c.left > 0 && c.left <= 14), lv = kv.lev || {}, W = T(["Hard", "Okay", "Easy"], ["Zor", "Orta", "Kolay"]), own = mine.length ? `<details class="lev"${window.history.state?.lev ? " open" : ""}><summary>${icon("sliders")}${T("How hard is each class for you?", "Hangi ders sana zor?")}</summary>${mine.map((c) => `<div data-s="${c.id}" role="group" aria-label="${esc(c.name)}"><b>${esc(c.name)}</b>${W.map((w, k) => `<button data-c="${c.id}" data-l="${k}" aria-pressed="${(lv[c.id] ?? 1) === k}">${w}</button>`).join("")}</div>`).join("")}</details>` : "";
  page(`<main class="pg plan"><h1>${T("Plan", "Plan")}</h1>${days.length ? own + days.map((l, i) => (l.length || !i ? line(l, i) : "")).join("") : `<p class="lead">${T("No exam in the next two weeks.", "Önündeki iki haftada sınav yok.")}</p>`}</main>`, { menu: "Today" });
  on("[data-l]", (b) => { set("lev", { ...lv, [b.dataset.c]: +b.dataset.l }); window.history.replaceState({ ...window.history.state, lev: 1 }, ""); const y = scrollY; plan(); scrollTo(0, y); $(`[data-c="${b.dataset.c}"][data-l="${b.dataset.l}"]`)?.focus({ preventScroll: true }); });
  on("[data-solve]", async (b) => { try { await solve(b.dataset.solve); } catch { toast(T("The questions did not load. Check your internet and try again.", "Sorular yüklenmedi. İnternetine bak ve tekrar dene.")); } });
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
  const tests = core.events.filter((e) => !e.date || ahead(e)).map((e) => ({ id: e.id, s: e.subject, n: e.mcq, min: e.minutes, title: e.title, ids: e.ids, date: e.date }));
  const gen = { calc: [15, 30], macro: [30, 35], psych: [25, 30] };
  Object.entries(gen).forEach(([s, [n, min]]) => tests.push({ id: "all-" + s, s, n, min, title: "Everything so far", all: 1, ids: ofSubject(s).filter(reached).map((t) => t.id) }));
  const pool = (t) => t.ids.flatMap((i) => (byTopic.get(i) || []).filter((q) => q.type === "mcq" && !(t.s === "calc" && q.calc)));
  const info = (t) => `${t.n} ${T("questions", "soru")}, ${t.min} ${T("min", "dk")}${best(t.id) !== null ? `, ${T("best", "en iyi")} ${T(`${best(t.id)}%`, `%${best(t.id)}`)}` : ""}`, cs = classes();
  const one = (t) => `<button class="mk" data-id="${t.id}"><b>${t.all ? T("All topics so far", "Bütün konular") : T("Exam practice", "Sınav denemesi")}</b><em>${info(t)}</em></button>`, apRow = (s) => { const l = tests.filter((t) => t.s === s), sh = extra.sheet[s], n = sh ? longSet(s).length : 0;
    return l.filter((t) => !t.all).map(one).join("") + (sh ? `<a href="#/sheet/${s}"><b>${T("One page summary", "Tek sayfa özet")}</b></a><button class="mq" data-l="${s}"><b>${T("Written questions", "Yazılı sorular")}</b><em>${n} ${T(n === 1 ? "question" : "questions", "soru")}</em></button>` : "") + l.filter((t) => t.all).map(one).join(""); };
  page(`<main class="pg mks"><h1>${T("Mock exams", "Denemeler")}</h1><p class="lead">${T("All of them are for your school exams", "Hepsi okul sınavların için")}</p>${r ? `<button class="go ch" id="mk">${T("Continue", "Devam et")}<span>${esc(NAMES[(tests.find((t) => t.id === r.test) || {}).s] || r.title)}, ${mins(r.left)} ${T("left", "kaldı")}</span></button>` : ""}${cs.map((c) => `<section data-s="${c.id}"><div><h2>${esc(c.name)}</h2><p>${c.left !== null ? `${new Date(c.exam.date + "T12:00").toLocaleDateString(loc(), { day: "numeric", month: "long" })}, ${when2(c.left)}` : ""}</p></div><div class="mkl">${c.ap ? apRow(c.id) : ext.mocks(c.id)}</div></section>`).join("")}</main>`, { menu: "Mock", kind: "sea" });
  on(".mq", (b) => long(b.dataset.l, "#/mock"));
  on("#mk", () => resume("mock"));
  on(".mk", (b) => { const t = tests.find((x) => x.id === b.dataset.id);
    // the same number from each topic, as far as possible
    const by = shuffle(t.ids).map((i) => freshest(pool({ ...t, ids: [i] }))).filter((l) => l.length), list = [], stems = new Set(); while (list.length < t.n && by.some((l) => l.length)) for (const l of by) { const q = l.shift(); if (q && list.length < t.n && !stems.has(String(q.stem))) { stems.add(String(q.stem)); list.push(q); } }
    const start = () => startRun(shuffle(list), { mode: "mock", title: `${NAMES[t.s]}, ${t.all ? "all topics so far" : "exam practice"}`, back: "#/mock", minutes: t.min, test: t.id });
    if (!r) return start(); if (b.dataset.sure) return start(); b.dataset.sure = 1; $("em", b).textContent = T("This replaces the mock you started. Tap again.", "Başladığın deneme silinir. Bir daha dokun."); });
}

// ---------- history ----------
export function history() {
  const real = events.filter((e) => e.item && !e.kind && e.mode !== "import"), list = classes(), mocks = events.filter((e) => e.kind === "mock").reverse(), lastMis = {}, mis = [0, 0, 0, 0];
  events.filter((e) => e.kind === "mistake").forEach((e) => (lastMis[e.ref] = e.mistake)); Object.values(lastMis).forEach((m) => mis[m]++);
  const good = real.filter((e) => e.ok).length, pc = (a, b) => T(`${Math.round((a / b) * 100)}%`, `%${Math.round((a / b) * 100)}`), run = streak(), dn = T(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"], ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"]);
  // one tower for a day, one floor for five answers, the lit floors are the right ones
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 13 + i); const l = real.filter((e) => day(e.t) === day(d.getTime())), ok = l.filter((e) => e.ok).length, f = Math.min(10, Math.ceil(l.length / 5)), lit = l.length ? Math.round((ok / l.length) * f) : 0;
    return `<li${i === 13 ? ' class="now"' : ""} aria-label="${d.getDate()}: ${l.length} ${T("answers", "cevap")}, ${ok} ${T("right", "doğru")}"><b>${l.length || ""}</b><span>${Array.from({ length: f }, (_, k) => `<i${f - k <= lit ? ' class="on"' : ""}></i>`).join("")}</span><small>${i === 13 ? T("today", "bugün") : dn[d.getDay()] + " " + d.getDate()}</small></li>`; }).join("");
  const weak = [...new Map(list.flatMap((c) => c.topics.map((t) => [t.id, [t, c, joined(t.ids || [t.id])]]))).values()].filter((x) => x[2]?.n >= 3 && x[0].tone !== "y").map(([t, c, s]) => [t, c, recent(s)]).filter((x) => x[2] < 0.85).sort((a, b) => a[2] - b[2]).slice(0, 5);
  const rows = list.map((c) => { const l = real.filter((e) => e.subject === c.id); return `<a href="${c.href}" data-s="${c.id}"><b>${esc(c.name)}</b><span class="dots" aria-hidden="true">${c.topics.filter((t) => t.in !== false).map((t) => `<i class="${t.tone}"></i>`).join("")}</span><em>${T(`${c.ready} of ${c.of} ready`, `${c.ready}/${c.of} hazır`)}</em><em>${l.length ? pc(l.filter((e) => e.ok).length, l.length) : ""}</em></a>`; }).join("");
  page(`<main class="pg hst"><header><h1>${T("History", "Geçmiş")}</h1><dl><div><dt>${T(real.length === 1 ? "answer" : "answers", "cevap")}</dt><dd>${real.length}</dd></div><div><dt>${T("right", "doğru")}</dt><dd>${real.length ? pc(good, real.length) : T("0%", "%0")}</dd></div><div><dt>${T(run === 1 ? "day in a row" : "days in a row", "gün üst üste")}</dt><dd>${run}</dd></div></dl></header>
    <section class="pn wk"><h2>${T("Last 14 days", "Son 14 gün")}</h2><ol class="twr">${days}</ol></section>
    <div class="two"><section class="pn"><h2>${T("Classes", "Dersler")}</h2><div class="cr">${rows}</div></section><div class="sd">
    <section class="pn"><h2>${T("Weakest topics", "En zayıf konular")}</h2>${weak.length ? `<div class="cr wkt">${weak.map(([t, c, r]) => `<a href="${t.href}"><b>${esc(t.title)}</b><small>${esc(c.name)}</small><em>${pc(r, 1)}</em></a>`).join("")}</div>` : `<p class="m">${T("None so far", "Şimdilik yok")}</p>`}</section>
    ${mocks.length ? `<section class="pn"><h2>${T("Mocks", "Denemeler")}</h2><div class="cr wkt">${mocks.slice(0, 8).map((e) => `<div><b>${esc(e.title)}</b><small>${new Date(e.t).toLocaleDateString(loc(), { day: "numeric", month: "long" })}, ${mins(e.seconds)}</small><em>${e.right}/${e.of}</em></div>`).join("")}</div></section>` : ""}
    ${mis.some(Boolean) ? `<section class="pn"><h2>${T("Why you miss", "Neden kaçıyor")}</h2><div class="cr wkt">${T(["Did not know it", "Mixed up two ideas", "Read too fast", "Calculation slip"], ["Bilmiyordum", "İki şeyi karıştırdım", "Hızlı okudum", "İşlem hatası"]).map((n, i) => [n, mis[i]]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([n, k]) => `<div><b>${n}</b><em>${k}</em></div>`).join("")}</div></section>` : ""}
    <section class="keep"><button class="ch b2" id="ex">${icon("download")}${T("Save a copy", "Kopyasını sakla")}</button><button class="ch b2" id="im">${icon("upload")}${T("Load a copy", "Kopya yükle")}</button><input type="file" id="fi" accept=".json,application/json" hidden></section></div></div></main>`, { menu: "History", kind: "sea" });
  on("#ex", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([backup()], { type: "application/json" })); a.download = `ap-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  on("#im", () => $("#fi").click());
  $("#fi").onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); const n = j.app === "ap-study" ? merge(j.events) : importOld(j); if (n < 0) throw 0; toast(n ? T(`${n} answers added`, `${n} cevap eklendi`) : T("Nothing new in this file", "Bu dosyada yeni bir şey yok")); history(); } catch { toast(T("This file is not a progress copy.", "Bu dosya bir ilerleme kopyası değil.")); } };
}
