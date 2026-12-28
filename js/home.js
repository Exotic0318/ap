// Two home designs with the same data. "town" is the Macro harbor, "board" is a map of every skill.
import { kv, set } from "./store.js";
import { core, topics, NAMES, ofSubject, reached, ready } from "./content.js";
import { skills, recent, rightCount, streak, nextTest, daysTo, today, wrongIds } from "./stats.js";
import { page, on, $, dateText, toast } from "./ui.js";
import { startRun, saved, resume } from "./quiz.js";
import { startScene } from "./scene.js";
import { esc } from "./draw.js";
import { icon } from "./icons.js";

const SUBJ = ["calc", "macro", "psych"];
const when = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
export const tone = (s) => { const r = recent(s); return r === null ? "" : r >= 0.8 ? "y" : r >= 0.5 ? "h" : "x"; };
const words = { "": "not started", y: "strong", h: "getting there", x: "weak" };

async function go() { const r = saved("run"); await ready(); r ? resume("run") : startRun(today(), { mode: "today", title: "Today" }); }
function main() {
  const r = kv.run && !kv.run.done ? kv.run : null, m = kv.mock && !kv.mock.done ? kv.mock : null;
  return { r, m, label: r ? "Continue" : "Start today", sub: r ? `${r.mode === "today" ? "Today" : r.title}, question ${r.i + 1} of ${r.qs.length}` : "10 minutes, all three classes" };
}
function wire() {
  on("#main", async (b) => { b.disabled = true; try { await go(); } catch { toast("The questions did not load. Check your internet and try again."); b.disabled = false; } });
  on("#mk", () => resume("mock")); on("#fresh", () => { set("run", null); home(); });
  on("#wr", async () => { await ready(); const { items } = await import("./content.js"); startRun(wrongIds().slice(0, 15).map((i) => items.get(i)), { mode: "mistakes", title: "My mistakes" }); });
  on("[data-look]", (b) => { set("home", b.dataset.look); home(); });
}
const look = (now) => `<div class="look" role="group" aria-label="Home design"><button data-look="town"${now === "town" ? ' aria-pressed="true"' : ""}>Design 1</button><button data-look="board"${now === "board" ? ' aria-pressed="true"' : ""}>Design 2</button></div>`;

export function home() {
  const now = kv.home || "town", t = nextTest(), d = t && daysTo(t.date), x = main(), st = streak(), S = skills();
  const test = t ? `${NAMES[t.subject]} ${t.title} ${when(d)}` : "";
  const extra = `${x.m ? `<button class="ch b2" id="mk">Continue the mock</button>` : ""}${x.r ? `<button class="ch b2" id="fresh">New set</button>` : ""}`;
  if (now === "town") {
    page(`<canvas id="sky" aria-hidden="true"></canvas><main id="home"><div class="hero"><h1 class="logo" aria-label="Lamplight">${[..."Lamplight"].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join("")}</h1>${test ? `<p class="pill">${esc(test)}</p>` : ""}</div>
      <div id="dock"><button class="go ch" id="main">${x.label}<span>${x.sub}</span></button>${extra}
      ${SUBJ.map((s) => { const l = ofSubject(s).filter(reached), ok = l.filter((q) => tone(S.get(q.id)) === "y").length; return `<a class="ch t" data-s="${s}" href="#/learn/${s}"><b>${NAMES[s]}</b><span>${ok} of ${l.length} strong</span></a>`; }).join("")}</div></main>${look(now)}`, { menu: "Today", kind: "town" });
    startScene($("#sky"), rightCount());
  } else {
    const soon = core.events.map((e) => ({ e, n: e.date ? daysTo(e.date) : 999 })).filter((z) => z.n >= 0).sort((a, b) => a.n - b.n);
    page(`<main class="pg board"><section class="now"><h1>${t ? `${d === 0 ? "Quiz day" : d === 1 ? "One day left" : `${d} days left`}` : "Ten minutes a day"}</h1>${t ? `<p class="lead">${NAMES[t.subject]}, ${esc(t.title)}. ${dateText(t.date)}. ${esc(t.format)}.</p>` : ""}
      <button class="go ch" id="main">${x.label}<span>${x.sub}</span></button><div class="row">${extra}<button class="ch b2" id="wr"${rightCount() || kv.run ? "" : " hidden"}>My mistakes</button></div>
      <ul class="soon">${soon.map(({ e, n }) => `<li data-s="${e.subject}"><b>${NAMES[e.subject]}</b><span>${esc(e.title)}</span><em>${n === 999 ? "date not set" : when(n)}</em></li>`).join("")}</ul>${st > 1 ? `<p class="m">${st} days in a row</p>` : ""}</section>
      <section class="map">${SUBJ.map((s) => { const l = [...ofSubject(s)].sort((a, b) => parseFloat(a.no) - parseFloat(b.no)); return `<div class="lane" data-s="${s}"><a href="#/learn/${s}"><h2>${NAMES[s]}</h2></a><div class="tiles">${l.map((q) => { const k = tone(S.get(q.id)), c = reached(q) ? k : "off"; return `<a class="tile ${c}" href="#/topic/${q.id}" aria-label="${esc(q.no + " " + q.title)}, ${c === "off" ? "not reached yet" : words[k]}" title="${esc(q.title)}">${esc(q.no)}</a>`; }).join("")}</div></div>`; }).join("")}
      <div class="key"><span><i class="y"></i>Strong</span><span><i class="h"></i>Getting there</span><span><i class="x"></i>Weak</span><span><i></i>New</span></div></section></main>${look(now)}`, { menu: "Today", kind: "boardp" });
  }
  wire();
}
