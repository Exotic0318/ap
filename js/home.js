// The home page. The harbor town from the Macro app, with one button that starts today.
import { kv, set } from "./store.js";
import { NAMES, ext, ofSubject, reached, ready } from "./content.js";
import { skills, recent, rightCount, nextTest, daysTo, today, hardMix, plan } from "./stats.js";
import { page, on, $, toast } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { startScene } from "./scene.js";
import { esc } from "./draw.js";
import { finder, wireFinder } from "./finder.js";

const SUBJ = ["calc", "macro", "psych"];
const when = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
export const tone = (s) => { const r = recent(s); return r === null ? "" : r >= 0.8 ? "y" : r >= 0.5 ? "h" : "x"; };

async function go() { const r = saved("run"); await ready(); r ? resume("run") : startRun(today(), { mode: "today", title: "Today" }); }
function main() {
  const r = kv.run && !kv.run.done ? kv.run : null, m = kv.mock && !kv.mock.done ? kv.mock : null;
  return { r, m, label: r ? "Continue" : "Start today", sub: r ? `${r.mode === "today" ? "Today" : r.title}, question ${r.i + 1} of ${r.qs.length}` : "10 minutes, all three classes" };
}
function wire() {
  on("button#main,#apgo", async (b) => { b.disabled = true; try { await go(); } catch { toast("The questions did not load. Check your internet and try again."); b.disabled = false; } });
  on("#hard", async () => { try { await ready(); startRun(hardMix(), { title: "Hard mix" }); } catch { toast("The questions did not load. Check your internet and try again."); } });
  wireFinder(); on("#mk", () => resume("mock")); on("#fresh", () => { set("run", null); home(); });
}

export function home() {
  const t = nextTest(), x = main(), S = skills(), o = ext.next?.(), first = o && (!t || o.date <= t.date) ? o : null;
  const test = first ? first.text : t ? `${NAMES[t.subject]} ${t.title} ${when(daysTo(t.date))}` : "Ready when you are", now = ((ext.plan ? ext.plan(plan()) : plan())[0] || []).filter((x) => !x.exam);
  const col = (s) => { const l = ofSubject(s).filter(reached), n = l.find((q) => tone(S.get(q.id)) !== "y") || l[0], c = (k) => l.filter((q) => tone(S.get(q.id)) === k).length, e = nextTest(s), y = c("y"), h = c("h");
    return `<a data-s="${s}" href="#/learn/${s}"><b>${NAMES[s]}</b>${e ? `<small>${esc(e.title)} ${when(daysTo(e.date))}</small>` : ""}<span>${esc(n.title)}</span><i class="bar" aria-hidden="true"><i style="width:${(y / l.length) * 100}%"></i><i style="width:${(h / l.length) * 100}%"></i></i><em>${y} of ${l.length} topics strong</em></a>`; };
  page(`<main id="home"><canvas id="sky" aria-hidden="true"></canvas><p class="logo">Lamplight</p><div class="hm">
    <section class="hero"><h1>${esc(test)}</h1>${first ? `<a class="go ch" id="main" href="${first.href}">${esc(first.label)}<span>${esc(first.sub)}</span></a>` : `<button class="go ch" id="main">${x.label}<span>${x.sub}</span></button>`}</section>${finder()}
    <div class="also">${now.length ? `<a href="#/plan">Plan, ${now.filter((x) => x.done).length} of ${now.length} today</a>` : ""}${first ? `<button id="apgo">${x.r ? "Continue" : "AP today"}</button>` : ""}<button id="hard">Hard mix</button>${x.m ? `<button id="mk">Continue the mock</button>` : ""}${x.r ? `<button id="fresh">New set</button>` : ""}</div>
    <div class="quay"></div><section class="cl3" aria-label="Classes">${SUBJ.map(col).join("")}</section>${ext.tiles ? ext.tiles() : ""}</div></main>`, { menu: "Today", kind: "town" });
  startScene($("#sky"), rightCount(), () => $(".quay").offsetTop + $(".quay").offsetHeight - 116, () => { const h = $("#home").getBoundingClientRect(), b = $(".also").getBoundingClientRect(), a = $("#main").getBoundingClientRect(); return [a.right - h.left + 16, b.bottom - h.top + 8]; });
  wire();
}
