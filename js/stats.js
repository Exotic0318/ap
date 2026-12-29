// Pure sums over the event list.
import { events, last, onEvent } from "./store.js";
import { core, topics, items, byTopic, reached } from "./content.js";
const DAY = 864e5;
export const day = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const daysTo = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Math.round((new Date(y, m - 1, d) - day()) / DAY); };
const GAPS = [1, 3, 7, 16, 35, 60];      // days until a skill comes back

let cache = null; onEvent(() => (cache = null));
export const refresh = () => (cache = null);
// For every skill: how many answers, how many right, and when it is due again.
// A right answer moves it one step up, at most once a day. A wrong answer brings it back tomorrow, two steps lower.
export function skills() {
  if (cache) return cache;
  const m = new Map();
  for (const e of events) {
    if (!e.item || e.kind || !e.skill) continue;
    const s = m.get(e.skill) || { n: 0, right: 0, step: -1, due: 0, lastDay: 0, recent: [] }, d = day(e.t);
    s.n++; if (e.ok) s.right++;
    s.recent.push(e.ok ? 1 : 0); if (s.recent.length > 12) s.recent.shift();
    if (!e.ok) { s.step = Math.max(-1, s.step - 2); s.due = d + DAY; s.lastDay = d; }
    else if (s.lastDay !== d) { s.step = Math.min(GAPS.length - 1, s.step + 1); s.due = d + GAPS[s.step] * DAY; s.lastDay = d; }
    m.set(e.skill, s);
  }
  return (cache = m);
}
export const recent = (s) => (s && s.recent.length ? s.recent.reduce((a, b) => a + b, 0) / s.recent.length : null);
export const wrongIds = (subject) => [...last.values()].filter((e) => !e.ok && (!subject || e.subject === subject) && items.has(e.item)).sort((a, b) => b.t - a.t).map((e) => e.item);
export const rightCount = () => { let n = 0; for (const e of last.values()) if (e.ok) n++; return n; };
export function streak() {
  const days = new Set(events.filter((e) => e.mode !== "import" && !e.kind).map((e) => day(e.t)));
  let n = 0, d = day(); if (!days.has(d)) d = day(d - DAY / 2);
  while (days.has(d)) { n++; d = day(d - DAY / 2); }
  return n;
}
export const nextTest = (subject) => core.events.filter((e) => e.date && daysTo(e.date) >= 0 && (!subject || e.subject === subject)).sort((a, b) => a.date.localeCompare(b.date))[0];

export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SECS = { calc: 80, macro: 55, psych: 40 };
const secs = (q) => (q.type === "puzzle" ? 30 : q.type === "frq" ? 150 : SECS[q.topic.split("-")[0]]);
// Which question of a skill: new ones first, then ones you got wrong, then the oldest.
export function freshest(list) {
  const age = (q) => { const e = last.get(q.id); return !e ? 0 : e.ok ? 2 : 1; };
  return shuffle(list).sort((a, b) => age(a) - age(b) || (last.get(a.id)?.t || 0) - (last.get(b.id)?.t || 0));
}
export function today() {
  const S = skills(), now = day(), near = core.events.filter((e) => (e.date ? daysTo(e.date) >= 0 && daysTo(e.date) <= 14 : true));
  const want = [...topics.values()].filter((t) => reached(t) && byTopic.has(t.id)).map((t) => {
    const s = S.get(t.id); let w = s ? (s.due <= now ? 2 + Math.min(2, (now - s.due) / DAY / 7) : 0.15) + 1.5 * (1 - recent(s)) : 1;
    for (const e of near) if (e.ids.includes(t.id)) w += e.date ? 7 * (1 - daysTo(e.date) / 15) : 0.5;
    return { t, w };
  });
  const list = [], used = {}, subj = {}, stems = new Set(); let left = 600, frq = 0, guard = 0;
  while (left > 25 && list.length < 14 && guard++ < 200) {
    const open = want.filter((x) => (used[x.t.id] || 0) < 2 && (subj[x.t.subject] || 0) < 7 && (list.length < 9 || (used[x.t.id] || 0) < 1));
    const none = ["calc", "macro", "psych"].filter((s) => !subj[s]);
    const pool = none.length && list.length >= 4 ? open.filter((x) => none.includes(x.t.subject)) : open;
    if (!pool.length) break;
    let r = Math.random() * pool.reduce((a, x) => a + x.w, 0), pick = pool[0];
    for (const x of pool) { r -= x.w; if (r <= 0) { pick = x; break; } }
    const kind = !frq && list.length === 3 ? "frq" : Math.random() < 0.3 ? "puzzle" : "mcq", all = byTopic.get(pick.t.id);
    const of = (k) => all.filter((q) => q.type === k && !list.includes(q) && !stems.has(String(q.stem)));
    const step = S.get(pick.t.id)?.step ?? -1, fit = (l) => { const g = l.filter((q) => (step < 1 ? q.level <= 2 : q.level >= 2)); return g.length ? g : l; };
    let q = freshest(fit(of(kind)))[0] || freshest(fit(of("mcq")))[0];
    if (!q) { pick.w = 0; used[pick.t.id] = 9; continue; }
    if (q.type === "frq") frq = 1;
    list.push(q); stems.add(String(q.stem)); left -= secs(q); used[pick.t.id] = (used[pick.t.id] || 0) + 1; subj[pick.t.subject] = (subj[pick.t.subject] || 0) + 1;
  }
  return spread(list);
}
// Very hard questions from every unit the class has reached. All classes together: 2 from each unit. One class: 20.
export function hardMix(subject) {
  const units = new Map();
  for (const t of shuffle([...topics.values()])) { if (!reached(t) || (subject && t.subject !== subject)) continue; const l = freshest((byTopic.get(t.id) || []).filter((q) => q.type === "mcq" && q.level === 3)), k = t.subject + t.unit; if (l.length) units.set(k, [...(units.get(k) || []), l]); }
  const old = (q) => (last.has(q.id) ? (last.get(q.id).ok ? 2 : 1) : 0);
  // inside a unit the topics take turns, questions you have not seen come first
  const lists = shuffle([...units.values()].map((ts) => { const o = []; for (let i = 0; ts.some((l) => l[i]); i++) for (const l of ts) if (l[i]) o.push(l[i]); return o.sort((a, b) => old(a) - old(b)); }));
  const list = [], size = subject ? 20 : lists.length * 2, stems = new Set();
  for (let i = 0; list.length < size && lists.some((l) => l[i]); i++) for (const l of lists) { const q = l[i]; if (q && list.length < size && !stems.has(String(q.stem))) { stems.add(String(q.stem)); list.push(q); } }
  return subject ? shuffle(list) : spread(shuffle(list));
}
// two of the same subject in a row only when there is no other way
function spread(list) {
  const out = [], rest = [...list], su = (q) => q.topic.split("-")[0];
  while (rest.length) { const c = {}; rest.forEach((q) => (c[su(q)] = (c[su(q)] || 0) + 1)); const prev = out.length ? su(out[out.length - 1]) : "";
    const i = rest.map((q, k) => [su(q) === prev ? -1 : c[su(q)], k]).sort((a, b) => b[0] - a[0])[0][1]; out.push(rest.splice(i, 1)[0]); }
  return out;
}
