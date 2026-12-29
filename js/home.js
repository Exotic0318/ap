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
  const test = t ? `${NAMES[t.subject]} ${t.title} ${when(daysTo(t.date))}` : "";
  const extra = `${x.m ? `<button class="ch b2" id="mk">Continue the mock</button>` : ""}${x.r ? `<button class="ch b2" id="fresh">New set</button>` : ""}`;
  page(`<canvas id="sky" aria-hidden="true"></canvas><main id="home"><div class="hero"><h1 class="logo" aria-label="Lamplight">${[..."Lamplight"].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join("")}</h1>${test ? `<p class="pill">${esc(test)}</p>` : ""}</div>${finder()}
    <div id="dock"><button class="go ch" id="main">${x.label}<span>${x.sub}</span></button><button class="ch b2" id="hard">Hard mix, every unit so far</button>${extra}
    ${SUBJ.map((s) => { const l = ofSubject(s).filter(reached), ok = l.filter((q) => tone(S.get(q.id)) === "y").length; return `<a class="ch t" data-s="${s}" href="#/learn/${s}"><b>${NAMES[s]}</b><span>${ok} of ${l.length} strong</span></a>`; }).join("")}</div></main>`, { menu: "Today", kind: "town" });
  startScene($("#sky"), rightCount());
  wire();
}
