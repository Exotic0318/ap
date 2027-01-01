// Learn, lessons, cards, formulas, the graph lab, mock setup and history.
import { kv, set, events, add, backup, merge } from "./store.js";
import { core, extra, topics, items, byTopic, lessons, NAMES, ext, ofSubject, reached, lessonsOf } from "./content.js";
import { skills, recent, freshest, shuffle, wrongIds, streak, day, daysTo, hardMix, longSet, plan as planDays } from "./stats.js";
import { text, paras, lines, fig, graph, mathLines, adas, esc, table } from "./draw.js";
import { page, on, onLeave, $, $$, app, go, mins, toast, dateText, T, loc } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { importOld } from "./import.js";
import { icon } from "./icons.js";
import { place } from "./model.js";
import { MODELS } from "./models/ap.js";
import { tone, inExam, classes, when2, stage, link, switcher } from "./town.js";
import { finder, wireFinder } from "./finder.js";

const pct = (s) => (recent(s) === null ? "" : Math.round(recent(s) * 100) + "%");
const doneLesson = (id) => events.some((e) => e.kind === "lesson" && e.lesson === id);

// ten questions of one topic, the ones you have not seen or saw long ago come first
const practice = (t, back) => startRun(freshest((byTopic.get(t.id) || []).filter((q) => q.type === "mcq")).slice(0, 10), { title: t.title, back });

const long = (sub, back) => startRun(longSet(sub), { title: `${NAMES[sub]}, written questions`, back });
const day1 = (e) => new Date(e.date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
// every unit of the AP course, also the ones the class has not started
const COURSE = { macro: ["Basic economic concepts", "Indicators and the business cycle", "National income and price", "Financial sector", "Stabilization policies in the long run", "Open economy"], psych: ["Research methods", "Biological bases of behavior", "Cognition", "Development and learning", "Social psychology and personality", "Mental and physical health"] };
export function learn(sub) {
  if (!sub && kv.lastClass && ext.classes && kv.lastClass !== location.hash && /^#\/ders\//.test(kv.lastClass)) return go(kv.lastClass);
  sub ||= kv.learn || "calc"; if (!NAMES[sub]) sub = "calc"; if (kv.learn !== sub) set("learn", sub); if (kv.lastClass !== "#/learn/" + sub) set("lastClass", "#/learn/" + sub);
  const S = skills(), l = ofSubject(sub), bad = wrongIds(sub).length, me = classes().find((c) => c.id === sub), e = me.exam, sh = extra.sheet[sub];
  const more = { calc: `<a href="#/formulas">${icon("sigma")}Formulas</a>`, macro: `<a href="#/read/macro">${icon("book-open")}Read it all</a><a href="#/lab">${icon("flask-conical")}Graph lab</a><button id="ev">${icon("move")}Which curve moves</button>`, psych: "" }[sub], cards = deck(sub).length;
  const uname = (u) => (sub === "calc" ? core.units[u] : COURSE[sub][u - (sub === "macro" ? 1 : 0)]), us = sub === "calc" ? Object.keys(core.units).map(Number) : COURSE[sub].map((_, i) => i + (sub === "macro" ? 1 : 0));
  // how far the class is: the last reached topic in the order of the class
  const no = (t) => parseFloat(t.no), here = l.filter(reached).sort((a, b) => no(b) - no(a))[0], full = (u) => { const ts = l.filter((t) => t.unit === u), n = ts.filter(reached).length; return !n ? "n" : n === ts.length && u !== here.unit ? "d" : "p"; };
  const strip = `<section class="unit uns"><h2>Units<small>Class is at ${sub === "calc" ? "note " : ""}${esc(here.no)}</small></h2><div>${us.map((u) => `<button class="${full(u)}" data-u="${u}" aria-label="Unit ${u}, ${esc(uname(u))}, ${{ d: "taught", p: "started", n: "not taught yet" }[full(u)]}">${u}</button>`).join("")}</div></section>`;
  const row = (t) => { const k = tone(S.get(t.id)); return `<a class="tp${reached(t) ? "" : " off"}" href="#/topic/${t.id}"><i class="lamp ${k}" role="img" aria-label="${{ y: "Strong", h: "Learning", x: "Weak" }[k] || "Not started"}"></i><b>${esc(t.no)}</b><span>${esc(t.title)}</span>${t === here ? `<strong class="at">Class is here</strong>` : ""}<em>${pct(S.get(t.id))}</em></a>`; };
  const group = (ts) => [...new Set(ts.map((t) => t.unit))].map((u) => `<h3 data-h="${u}">${u ? `Unit ${u}. ` : ""}${esc(uname(u))}</h3><div class="list">${ts.filter((t) => t.unit === u).map(row).join("")}</div>`).join("");
  const on1 = l.filter(reached), mine = on1.filter(inExam), out = on1.filter((t) => !inExam(t)), later = l.filter((t) => !reached(t)), part = (h, ts, empty = []) => (ts.length || empty.length ? `<section class="unit"><h2>${h}</h2>${group(ts)}${empty.map((u) => `<h3 class="off" data-h="${u}">Unit ${u}. ${esc(uname(u))}</h3>`).join("")}</section>` : "");
  page(`<main class="pg cls" data-s="${sub}"><div class="stage" aria-hidden="true" data-say="One house, one topic"></div><div class="col">${switcher(sub)}<h1>${NAMES[sub]}</h1>
    ${e ? `<p class="exd"><b>School exam ${me.left === 0 ? "today" : me.left === 1 ? "tomorrow" : `in ${me.left} days`}</b><span>${day1(e)}${e.time ? ", " + e.time : ""}${e.room ? ", " + esc(e.room) : ""}</span></p>` : ""}
    <button class="go ch nx" id="now">Start<span>${esc(me.next.title)}</span></button>
    <div class="tools"><button id="hard">${icon("flame")}Hard mix</button>${bad ? `<button id="wr">${icon("rotate-ccw")}My mistakes, ${bad}</button>` : ""}${sh ? `<a href="#/sheet/${sub}">${icon("star")}${esc(sh.name)}</a><button id="lq">${icon("pencil")}${esc(sh.longName)}</button>` : ""}<a href="#/mock">${icon("timer")}Mock exam</a>${cards ? `<a href="#/cards/${sub}">${icon("layers")}Term cards</a>` : ""}${more}</div>
    ${finder(sub)}${strip}${part(e ? `In this ${e.kind === "quiz" ? "quiz" : "exam"}<small>${me.ready} of ${me.of} ready</small>` : `Topics<small>${me.ready} of ${me.of} ready</small>`, mine)}${part("Not in this exam", out)}${part("Not taught yet", later, us.filter((u) => !l.some((t) => t.unit === u)))}</div></main>`, { menu: "Learn", kind: "sea" });
  wireFinder(sub); link(); stage($(".stage"), { focus: sub }); on("[data-u]", (b) => $(`[data-h="${b.dataset.u}"]`).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" })); on("#lq", () => long(sub, "#/learn/" + sub));
  on("#now", () => practice(me.next, "#/learn/" + sub));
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
  page(`<main class="pg tpc" data-s="${t.subject}"><div><a class="tb" href="#/learn/${t.subject}">${icon("arrow-left")}${NAMES[t.subject]}</a><h1>${esc(t.title)}</h1><p class="m">${t.subject === "calc" ? "Class note " : ""}${esc(t.no)}${s ? `. ${s.right} of ${s.n} right so far` : ""}</p>${reached(t) && !inExam(t) ? `<p class="noex">Not in the next exam</p>` : ""}
    <div class="pick1">${of("mcq").length ? `<button class="go ch nx" data-k="mcq" data-c="10">Start<span>${Math.min(10, of("mcq").length)} questions</span></button>` : ""}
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
  const days = ext.plan ? ext.plan(planDays()) : planDays(), nm = (x) => x.o?.sub || NAMES[x.s], tidy = (x, n) => x.replace(n + ", ", "").replace(n + " ", "").replace(/^./, (c) => c.toLocaleUpperCase(ext.plan ? "tr" : "en"));
  const title = (x) => (x.o ? x.o.title : x.exam ? `${NAMES[x.s]} ${x.exam.title}` : x.mock ? T(`${NAMES[x.s]} mock`, "Deneme sınavı") : x.sheet ? extra.sheet[x.s]?.title || "" : topics.get(x.id).title), to = (x) => (x.o ? x.o.href : x.mock ? "#/mock" : x.sheet ? "#/sheet/" + x.s : "#/topic/" + x.id);
  const date = (i) => new Date(day() + i * 864e5 + 432e5), item = (x) => `<a href="${to(x)}"${x.done ? ' class="ok"' : ""}><i>${x.done ? icon("check") : ""}</i><span>${esc(tidy(title(x), nm(x)))}</span></a>`;
  const line = (l, i) => { const ex = l.filter((x) => x.exam).sort((a, b) => ((a.exam.time || "") < (b.exam.time || "") ? -1 : 1)), g = new Map(); l.filter((x) => !x.exam).forEach((x) => g.set(x.s, [...(g.get(x.s) || []), x]));
    return `<section class="dy${i ? "" : " now"}"><h2><b>${date(i).getDate()}</b>${i === 0 ? T("Today", "Bugün") : i === 1 ? T("Tomorrow", "Yarın") : date(i).toLocaleDateString(loc(), { weekday: "long" })}</h2><div>${ex.map((x) => `<a class="ex" data-s="${x.s}" href="${x.o ? x.o.href : "#/learn/" + x.s}"><b>${esc(nm(x))}${T(" exam", " sınavı")}</b><span>${[x.exam.time && T(x.exam.time, x.exam.time.replace(":", ".")), x.exam.room || ext.room?.(x.s, x.exam.date)?.room].filter(Boolean).map(esc).join(", ")}</span></a>`).join("")}${[...g.values()].map((v, k) => { const dn = v.filter((x) => x.done).length; return `<details data-s="${v[0].s}"${i || k ? "" : " open"}><summary><b>${esc(nm(v[0]))}</b><span>${v.map((x) => esc(tidy(title(x), nm(x)))).join(", ")}</span><em>${dn ? `${dn}/` : ""}${v.length}</em></summary>${v.map(item).join("")}</details>`; }).join("") || (ex.length ? "" : `<p class="m">${T("Nothing left", "Boş")}</p>`)}</div></section>`; };
  page(`<main class="pg plan"><h1>${T("Plan", "Plan")}</h1>${days.length ? days.map((l, i) => (l.length || !i ? line(l, i) : "")).join("") : `<p class="lead">${T("No exam in the next two weeks.", "Önündeki iki haftada sınav yok.")}</p>`}</main>`, { menu: "Today" });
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
  const S = skills(), real = events.filter((e) => e.item && !e.kind && e.mode !== "import"), days = []; for (let i = 13; i >= 0; i--) { const d = day(Date.now() - i * 864e5), l = real.filter((e) => day(e.t) === d); days.push([d, l.length, l.filter((e) => e.ok).length]); }
  const max = Math.max(10, ...days.map((d) => d[1])), mocks = events.filter((e) => e.kind === "mock").reverse(), mis = [0, 0, 0, 0], lastMis = {}; events.filter((e) => e.kind === "mistake").forEach((e) => (lastMis[e.ref] = e.mistake)); Object.values(lastMis).forEach((m) => mis[m]++);
  const pr = Math.round((real.filter((e) => e.ok).length / Math.max(1, real.length)) * 100), all = new Map(classes().flatMap((c) => c.topics.map((t) => [t.id, t]))), weak = [...S].filter(([t, s]) => all.has(t) && s.n >= 3).map(([t, s]) => [all.get(t), recent(s)]).sort((a, b) => a[1] - b[1]).slice(0, 6);
  page(`<main class="pg"><h1>${T("History", "Geçmiş")}</h1>${real.length ? `<div class="cols"><section><h2>${T("Last 14 days", "Son 14 gün")}</h2><div class="days">${days.map(([d, n, ok]) => `<div title="${n} ${T("answers", "cevap")}"><i style="height:${(n / max) * 100}%"><i style="height:${n ? (ok / n) * 100 : 0}%"></i></i><small>${new Date(d).getDate()}</small></div>`).join("")}</div><p>${T(`${real.length} answers, ${pr}% right. ${streak()} ${streak() === 1 ? "day" : "days"} in a row.`, `${real.length} cevap, %${pr} doğru. ${streak()} gün üst üste.`)}</p></section>
    <section><h2>${T("Weakest topics", "En zayıf konular")}</h2>${weak.length ? `<div class="bars">${weak.map(([t, r]) => `<a href="${t.href}"><span>${esc(t.title)}</span><i class="meter"><i style="width:${r * 100}%"></i></i><b>${T(`${Math.round(r * 100)}%`, `%${Math.round(r * 100)}`)}</b></a>`).join("")}</div>` : `<p class="m">${T("Answer a few more questions first.", "Önce birkaç soru daha çöz.")}</p>`}</section>
    ${mocks.length ? `<section><h2>${T("Mocks", "Denemeler")}</h2>${table([[T("Mock", "Deneme"), T("Score", "Puan"), T("Time", "Süre")], ...mocks.slice(0, 12).map((e) => [e.title, `${e.right}/${e.of}`, mins(e.seconds)])])}</section>` : ""}${mis.some(Boolean) ? `<section><h2>${T("Why you miss", "Neden kaçıyor")}</h2>${table([[T("Reason", "Sebep"), T("Times", "Kaç kez")], ...T(["Did not know it", "Mixed up two ideas", "Read too fast", "Calculation slip"], ["Bilmiyordum", "İki şeyi karıştırdım", "Hızlı okudum", "İşlem hatası"]).map((n, i) => [n, String(mis[i])]).filter((x) => x[1] !== "0")])}</section>` : ""}</div>` : `<p class="lead">${T("Your answers will show up here.", "Cevapların burada birikecek.")}</p>`}
    <section class="keep"><h2>${T("Your progress", "İlerlemen")}</h2><div class="row"><button class="ch b2" id="ex">${icon("download")}${T("Save a copy", "Kopyasını sakla")}</button><button class="ch b2" id="im">${icon("upload")}${T("Load a copy", "Kopya yükle")}</button><input type="file" id="fi" accept=".json,application/json" hidden></div></section></main>`, { menu: "History", kind: "sea" });
  on("#ex", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([backup()], { type: "application/json" })); a.download = `ap-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  on("#im", () => $("#fi").click());
  $("#fi").onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); const n = j.app === "ap-study" ? merge(j.events) : importOld(j); if (n < 0) throw 0; toast(n ? T(`${n} answers added`, `${n} cevap eklendi`) : T("Nothing new in this file", "Bu dosyada yeni bir şey yok")); history(); } catch { toast(T("This file is not a progress copy.", "Bu dosya bir ilerleme kopyası değil.")); } };
}
