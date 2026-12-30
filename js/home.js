// The home page. The harbor town from the Macro app, with one button that starts today.
import { kv, set } from "./store.js";
import { NAMES, ofSubject, reached, ready } from "./content.js";
import { skills, recent, rightCount, nextTest, daysTo, today, hardMix } from "./stats.js";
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
  on("#main", async (b) => { b.disabled = true; try { await go(); } catch { toast("The questions did not load. Check your internet and try again."); b.disabled = false; } });
  on("#hard", async () => { try { await ready(); startRun(hardMix(), { title: "Hard mix" }); } catch { toast("The questions did not load. Check your internet and try again."); } });
  wireFinder(); on("#mk", () => resume("mock")); on("#fresh", () => { set("run", null); home(); });
}

export function home() {
  const t = nextTest(), x = main(), S = skills();
  const test = t ? `${NAMES[t.subject]} ${t.title} ${when(daysTo(t.date))}` : "Ready when you are";
  const row = (s) => { const l = ofSubject(s).filter(reached), n = l.find((q) => tone(S.get(q.id)) !== "y") || l[0], ok = l.filter((q) => tone(S.get(q.id)) === "y").length;
    return `<a data-s="${s}" href="#/learn/${s}"><b>${NAMES[s]}</b><span>Next ${esc(n.title)}</span><em aria-label="${ok} of ${l.length} topics strong"><i class="dots">${l.map((q) => `<i class="${tone(S.get(q.id))}"></i>`).join("")}</i></em></a>`; };
  page(`<main id="home"><div class="banner"><canvas id="sky" aria-hidden="true"></canvas><h1 class="logo">Lamplight</h1></div><div class="hm">${finder()}
    <section class="hero"><h2>${esc(test)}</h2><button class="go ch" id="main">${x.label}<span>${x.sub}</span></button>
      <div class="also"><button id="hard">Hard mix</button>${x.m ? `<button id="mk">Continue the mock</button>` : ""}${x.r ? `<button id="fresh">New set</button>` : ""}</div></section>
    <section class="cl3">${SUBJ.map(row).join("")}</section></div></main>`, { menu: "Today", kind: "town" });
  startScene($("#sky"), rightCount());
  wire();
}
