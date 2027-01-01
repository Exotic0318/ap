// What the 3D town shows: every class with its exam and its topics, the next exam first. Also puts the town into a page.
import { core, ext, NAMES, topics, housesOf, partsOf, reached } from "./content.js";
import { joined, recent, nextTest, daysTo } from "./stats.js";
import { T, onLeave } from "./ui.js";
export const tone = (s) => { const r = recent(s); return r === null ? "" : r >= 0.8 ? (s.full === false ? "h" : "y") : r >= 0.5 ? "h" : "x"; };
// the topics of the next exam. The ones outside it are never shown as if they were asked
export const inExam = (t) => { const e = nextTest(t.subject); return !e || e.ids.includes(t.id); };
export function classes() {
  const ap = Object.keys(NAMES).map((s) => { const e = nextTest(s), l = housesOf(s).filter((h) => h.ids.some((i) => reached(topics.get(i)))).map((h) => ({ id: h.id, ids: partsOf(h), no: h.no, title: h.title, size: h.size, href: "#/topic/" + h.id, tone: tone(joined(partsOf(h))), in: h.ids.some((i) => inExam(topics.get(i))) })).sort((x, y) => parseFloat(x.no) - parseFloat(y.no)), mine = l.filter((h) => h.in), nx = mine.find((h) => h.tone !== "y") || mine[0] || l[0];
    return { id: s, ap: 1, name: NAMES[s], href: "#/learn/" + s, exam: e ? { ...e, ...(ext.room?.(s, e.date) || {}) } : null, next: nx, go: "#/topic/" + nx.id, topics: l }; });
  const key = (c) => (c.exam && daysTo(c.exam.date) >= 0 ? c.exam.date + (c.exam.time || "") : "9");
  return [...ap, ...(ext.classes ? ext.classes() : [])].map((c) => ({ ...c, left: key(c) === "9" ? null : daysTo(c.exam.date), ready: c.topics.filter((t) => t.in !== false && t.tone === "y").length, of: c.topics.filter((t) => t.in !== false).length })).sort((a, b) => key(a).localeCompare(key(b)));
}
export const when2 = (n) => (n === null ? "" : n === 0 ? T("today", "bugün") : n === 1 ? T("tomorrow", "yarın") : T(`in ${n} days`, `${n} gün sonra`));
const canGL = (() => { let v = null; return () => { if (v === null) try { const g = document.createElement("canvas").getContext("webgl2"); v = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { v = false; } return v; }; })();
let mod = null;
export const world = () => mod;
// without WebGL the page is complete too, the lists hold everything
export async function stage(host, o = {}) {
  if (!host) return; if (!canGL()) { host.classList.add("flat"); document.body.classList.add("flat"); return; }
  try { mod ||= await import("./world.js"); await mod.load(); } catch (e) { console.error(e); host.classList.add("flat"); document.body.classList.add("flat"); return; }
  if (!host.isConnected) return; onLeave(mod.mount(host, classes().map((c) => { const l = c.topics.filter((t) => t.in !== false || (t.ids || []).includes(o.house)); return { ...c, topics: l.length ? l : c.topics, sub: when2(c.left) }; }), o)); host.classList.add("on");
}
// a row in a list and its island or house belong together
export function link() {
  // on the phone the chosen class is always inside the row
  const on = document.querySelector('.oks [aria-current]'), row = on?.parentElement; if (row && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  document.querySelectorAll("[data-stop]").forEach((a) => { a.addEventListener("pointerenter", () => mod?.hot(a.dataset.stop)); a.addEventListener("pointerleave", () => mod?.hot(null)); });
  document.querySelectorAll("a.tp").forEach((a) => { const id = a.dataset.h || a.hash.split("/").pop(); a.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && mod?.lift(id)); a.addEventListener("pointerleave", () => mod?.lift(null)); });
}
// the names of all classes on top of a class page: AP and the others, one group at a time
export function switcher(s) {
  const l = classes(), me = l.find((c) => c.id === s), side = (ap) => l.filter((c) => !!c.ap === !!ap), names = side(me.ap).map((c) => `<a href="${c.href}" data-s="${c.id}"${c.id === s ? ' aria-current="true"' : ""}>${c.name}</a>`).join("");
  return `${ext.classes ? `<div class="sw" role="group" aria-label="AP ya da diğer dersler"><a href="${me.ap ? me.href : side(1)[0].href}"${me.ap ? ' aria-current="true"' : ""}>AP</a><a href="${me.ap ? side(0)[0].href : me.href}"${me.ap ? "" : ' aria-current="true"'}>Diğer dersler</a></div>` : ""}<div class="oks" role="group" aria-label="${T("Classes", "Dersler")}">${names}</div>`;
}
