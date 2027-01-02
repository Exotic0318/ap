// The home page: the town on one side, every class in the order of its exam on the other, one button that starts.
import { kv, set, events } from "./store.js";
import { ready, ext, core } from "./content.js";
import { today, examMix, plan, day as midnight } from "./stats.js";
import { page, on, $, toast, T, loc } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { esc } from "./draw.js";
import { icon } from "./icons.js";
import { finder, wireFinder } from "./finder.js";
import { classes, when2, stage, link, tone, world } from "./town.js";
export { tone };
const fail = () => toast(T("The questions did not load. Check your internet and try again.", "Sorular yüklenmedi. İnternetine bak ve tekrar dene."));
const day = (iso) => new Date(iso + "T12:00"), part = (iso, o) => day(iso).toLocaleDateString(loc(), o);
export function home() {
  const l = classes(), a = l[0], r = kv.run && !kv.run.done ? kv.run : null, m = kv.mock && !kv.mock.done ? kv.mock : null, all = core.okul, pl = plan(), now = (pl[0] || []).filter((x) => !x.exam), phone = innerWidth < 900;
  // the big button always opens the next thing of the plan
  // on the morning of an exam its one page summary (Calc: the formulas) comes first, until it was opened today
  const dawn = all && l.find((c) => c.left === 0 && !events.some((e) => e.lesson === "sheet-" + c.id && e.t >= midnight()));
  const job = all && (dawn ? { s: dawn.id, sheet: 1, o: dawn.id === "calc" ? { href: "#/formulas" } : dawn.ap ? null : { href: "#/ozet/" + dawn.id } } : now.find((x) => !x.done)), jobTo = !job ? a.go : job.check ? "" : job.o ? job.o.href : job.mock ? "#/mock" : job.sheet ? "#/sheet/" + job.s : "#/topic/" + job.id, cn = job && l.find((c) => c.id === job.s)?.name, what = !job ? a.next.title : job.check ? `${cn}, zayıf konularını bul` : job.mock ? `${cn}, sınav denemesi` : job.sheet ? `${cn}, ${job.s === "calc" ? "formüller" : "tek sayfa özet"}` : (job.o?.title || job.title).startsWith(cn) ? job.o.title : `${cn}, ${job.o?.title || job.title}`;
  const first = all && a.left !== null, name = a.exam ? T(`${a.name} ${(a.exam.title || "exam").toLowerCase()}`, `${a.name} ${a.exam.kind === "quiz" ? "quizi" : "sınavı"}`) : "";
  const head = a.left === null ? T("Ready when you are", "Hazır olduğunda başla") : a.left === 0 ? T(`${name} today`, `${name} bugün`) : T(`${name} ${when2(a.left)}`, `${name} ${when2(a.left)}`);
  const row = (c) => `<a class="bd" data-s="${c.id}" data-stop="${c.id}" href="${c.href}">${c.left !== null ? `<time datetime="${c.exam.date}"><b>${day(c.exam.date).getDate()}</b>${part(c.exam.date, { month: "short" })} ${part(c.exam.date, { weekday: "short" })}</time>` : `<time></time>`}<span>${esc(c.name)}</span><em>${c.left !== null && c.exam.time ? T(c.exam.time, c.exam.time.replace(":", ".")) : ""}</em><small aria-label="${c.ready} / ${c.of} ${T("ready", "hazır")}"><i class="lamp${c.ready ? " y" : ""}"></i>${c.ready}/${c.of}</small></a>`;
  page(`<main id="home"><div class="stage" aria-hidden="true"></div><div class="hm">
    <section class="hero"><h1>${esc(head)}</h1>${a.left !== null ? `<p>${esc(part(a.exam.date, { weekday: "long", day: "numeric", month: "long" }))}${a.exam.time ? `, ${T(a.exam.time, a.exam.time.replace(":", "."))}` : ""}${a.exam.room ? `, ${esc(a.exam.room)}` : ""}</p>` : ""}
      ${first ? (jobTo ? `<a class="go ch" id="main" href="${jobTo}">${T("Start", "Başla")}<span>${esc(what)}</span></a>` : `<button class="go ch" id="main" data-solve="${job.s}">${T("Start", "Başla")}<span>${esc(what)}</span></button>`) : `<button class="go ch" id="main">${r ? T("Continue", "Devam et") : T("Start today", "Bugüne başla")}<span>${r ? `${esc(r.mode === "today" ? T("Today", "Bugün") : r.title)}, ${r.i + 1}/${r.qs.length}` : T("10 minutes, all three classes", "10 dakika, üç AP dersi")}</span></button>`}</section>
    <div class="also">${pl.length ? `<a href="#/plan">${icon("calendar")}Plan${now.length ? ` ${now.filter((x) => x.done).length}/${now.length}` : ""}</a>` : ""}<button id="mix">${icon("pencil")}${T("Practice", "Soru çöz")}</button>${first && r ? `<button id="apgo">${icon("play")}${T("Continue", "Devam")} ${r.i + 1}/${r.qs.length}</button>` : m ? `<button id="mk">${icon("timer")}${T("Continue the mock", "Denemeye devam")}</button>` : ""}${r && !first ? `<button id="fresh">${icon("rotate-ccw")}${T("New set", "Yeni set")}</button>` : ""}<button id="sq" aria-label="${T("Search", "Ara")}" title="${T("Search", "Ara")}">${icon("search")}</button></div>
    ${finder()}<details class="board"><summary>${l.some((c) => c.left !== null) ? T("All exams", "Bütün sınavlar") : T("All classes", "Bütün dersler")}${icon("chevron-right")}</summary>${l.map(row).join("")}</details></div></main>`, { menu: "Today", kind: "sea" });
  // without the town the list is the way in
  const list = $(".board"); list.open = document.body.classList.contains("flat") || sessionStorage.getItem("board") === "1"; list.addEventListener("toggle", () => sessionStorage.setItem("board", list.open ? "1" : ""));
  const find = $(".hm .find"); find.hidden = !$("#q").value && !history.state?.q; on("#sq", () => { find.hidden = !find.hidden; if (!find.hidden) $("#q").focus(); });
  on("button#main,#apgo", async (b) => { b.disabled = true; try { if (b.dataset.solve) return await solve(b.dataset.solve); await ready(); if (saved("run")) return resume("run"); if (first) { set("run", null); return home(); } startRun(today(), { mode: "today", title: "Today" }); } catch { fail(); b.disabled = false; } });
  on("#mix", () => mixer(l));
  on("#mk", () => resume("mock")); on("#fresh", () => { set("run", null); home(); });
  wireFinder(); link(); stage($(".stage"), phone ? { focus: a.id, near: 1, onStop: (id) => world()?.hot(id) } : {}).then(() => { if (list.isConnected && document.body.classList.contains("flat")) list.open = true; });
}
// practice: always from one class, what its next exam asks (Ali, 2027-01-01)
export async function solve(id) { await ready(); const c = classes().find((x) => x.id === id); if (c.ap) startRun(examMix(id), { title: `${c.name}, ${T("practice", "soru çöz")}` }); else await ext.mix(id); }
function mixer(l) {
  const ap = l.filter((c) => c.ap), rest = l.filter((c) => !c.ap), b = (c) => `<button class="ch b2" data-m="${c.id}" data-s="${c.id}">${esc(c.name)}</button>`, d = document.createElement("dialog"); d.className = "sheet mixd";
  d.innerHTML = `<h2>${T("Practice", "Soru çöz")}</h2>${rest.length ? `<h3>AP</h3>` : ""}<div>${ap.map(b).join("")}</div>${rest.length ? `<h3>Diğer dersler</h3><div>${rest.map(b).join("")}</div>` : ""}`;
  document.body.append(d); d.tabIndex = -1; d.showModal(); d.focus(); d.onclose = () => d.remove();
  d.onclick = async (e) => { const m = e.target.closest("button")?.dataset.m; if (!m) return e.target === d && d.close(); d.close();
    try { await solve(m); } catch { fail(); } };
}
