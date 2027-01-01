// Loads the question files. The home page only needs core.json, the rest follows in the background.
export let core = null, extra = null, index = null;
export const topics = new Map(), items = new Map(), byTopic = new Map(), lessons = [];
export const NAMES = { calc: "Calc AB", macro: "Macro", psych: "Psych" };
// The copy inside Kuzgun also holds his other classes (okul/). They plug in here, the public AP site leaves this empty.
export const ext = {}, LABEL = { ...NAMES };
const get = (f) => fetch("data/" + f).then((r) => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); });
let rest = null;
export async function loadCore() {
  core = await get("core.json");
  core.topics.forEach((t) => topics.set(t.id, t));
}
export function ready() {
  return (rest ||= Promise.all([get("extra.json").then((x) => (extra = x)), get("search.json").then((x) => (index = x)),
    ...["calc", "macro", "psych"].map((s) => get("lessons-" + s + ".json").then((l) => lessons.push(...l))),
    ...core.files.map((f) => get(f).then((l) => l.forEach((q) => { items.set(q.id, q); if (!byTopic.has(q.topic)) byTopic.set(q.topic, []); byTopic.get(q.topic).push(q); })))])
    .catch((e) => { rest = null; throw e; }));
}
const num = (no) => parseFloat(no);
// has the class reached this topic yet
export const reached = (t) => num(t.no) <= (core.at[t.subject] ?? 99);
export const ofSubject = (s) => core.topics.filter((t) => t.subject === s);
// one house = one topic of the course, it can hold several small parts
export const housesOf = (s) => core.houses.filter((h) => h.s === s);
export const houseOf = (id) => core.houses.find((h) => h.ids.includes(id));
// only the parts the class has reached, as soon as it has reached one
export const partsOf = (h) => { const l = h.ids.filter((i) => reached(topics.get(i))); return l.length ? l : h.ids; };
export const lessonsOf = (id) => lessons.filter((l) => l.topic === id);
