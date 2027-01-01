// The home page: the town on one side, every class in the order of its exam on the other, one button that starts.
import { kv, set } from "./store.js";
import { ready, ext, core } from "./content.js";
import { today, hardMix, plan } from "./stats.js";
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
  const l = classes(), a = l[0], r = kv.run && !kv.run.done ? kv.run : null, m = kv.mock && !kv.mock.done ? kv.mock : null, all = core.okul, now = ((ext.plan ? ext.plan(plan()) : plan())[0] || []).filter((x) => !x.exam), phone = innerWidth < 900;
  const first = all && a.left !== null, name = a.exam ? T(`${a.name} ${(a.exam.title || "exam").toLowerCase()}`, `${a.name} ${a.exam.kind === "quiz" ? "quizi" : "sınavı"}`) : "";
  const head = a.left === null ? T("Ready when you are", "Hazır olduğunda başla") : a.left === 0 ? T(`${name} today`, `${name} bugün`) : T(`${name} ${when2(a.left)}`, `${name} ${when2(a.left)}`);
  const row = (c) => `<a class="bd" data-s="${c.id}" data-stop="${c.id}" href="${c.href}">${c.left !== null ? `<time datetime="${c.exam.date}"><b>${day(c.exam.date).getDate()}</b>${part(c.exam.date, { month: "short" })} ${part(c.exam.date, { weekday: "short" })}</time>` : `<time></time>`}<span>${esc(c.name)}</span><em>${c.left !== null && c.exam.time ? T(c.exam.time, c.exam.time.replace(":", ".")) : ""}</em><small aria-label="${c.ready} / ${c.of} ${T("ready", "hazır")}"><i class="lamp${c.ready ? " y" : ""}"></i>${c.ready}/${c.of}</small></a>`;
  page(`<main id="home"><div class="stage" aria-hidden="true"></div><div class="hm">
    <section class="hero"><h1>${esc(head)}</h1>${a.left !== null ? `<p>${esc(part(a.exam.date, { weekday: "long", day: "numeric", month: "long" }))}${a.exam.time ? `, ${T(a.exam.time, a.exam.time.replace(":", "."))}` : ""}${a.exam.room ? `, ${esc(a.exam.room)}` : ""}</p>` : ""}
      ${first ? `<a class="go ch" id="main" href="${a.go}">${T("Start", "Başla")}<span>${esc(a.next.title)}</span></a>` : `<button class="go ch" id="main">${r ? T("Continue", "Devam et") : T("Start today", "Bugüne başla")}<span>${r ? `${esc(r.mode === "today" ? "Today" : r.title)}, ${r.i + 1}/${r.qs.length}` : "10 minutes, all three classes"}</span></button>`}</section>
    <div class="also">${now.length ? `<a href="#/plan">${icon("calendar")}${T("Plan", "Plan")} ${now.filter((x) => x.done).length}/${now.length}</a>` : ""}${first ? `<button id="apgo">${icon("play")}${r ? T("Continue", "Kaldığın yer") : "AP 10 dk"}</button>` : ""}<button id="hard">${icon("flame")}${T("Hard mix", "Zor karışık")}</button>${m ? `<button id="mk">${icon("timer")}${T("Continue the mock", "Denemeye dön")}</button>` : ""}${r ? `<button id="fresh">${icon("rotate-ccw")}${T("New set", "Yeni set")}</button>` : ""}</div>
    ${finder()}<section class="board" aria-label="${T("Classes", "Dersler")}"><h2 class="sr">${T("Classes", "Dersler")}</h2>${l.map(row).join("")}</section></div></main>`, { menu: "Today", kind: "sea" });
  on("button#main,#apgo", async (b) => { b.disabled = true; try { const s = saved("run"); await ready(); s || r ? resume("run") : startRun(today(), { mode: "today", title: "Today" }); } catch { fail(); b.disabled = false; } });
  on("#hard", async () => { try { await ready(); startRun(hardMix(), { title: "Hard mix" }); } catch { fail(); } });
  on("#mk", () => resume("mock")); on("#fresh", () => { set("run", null); home(); });
  wireFinder(); link(); stage($(".stage"), phone ? { focus: a.id, near: 1, onStop: (id) => world()?.hot(id) } : {});
}
