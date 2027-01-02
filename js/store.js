// Everything you do is one event that is only ever added, never changed.
// Scores, reviews and streaks are all worked out from this list.
const DB = "ap-study-v1", BACK = "ap-study-backup";
let db = null;
export const events = [];
export const kv = {};
export const last = new Map();      // question id -> its newest answer
const watch = [];
export const onEvent = (fn) => watch.push(fn);

const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function open() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("events", { keyPath: "id" }); r.result.createObjectStore("kv"); };
  return wrap(r);
}
// The big store saves a moment later. This small copy is saved at once, in case the page is closed right after a tap.
const FAST = "ap-study-fast", fast = { ev: [], run: undefined, mock: undefined };
const quick = () => { try { localStorage.setItem(FAST, JSON.stringify(fast)); } catch { /* the big store still has it */ } };
const put = (name, value, key) => {
  if (db) { try { const tx = db.transaction(name, "readwrite"); tx.objectStore(name).put(value, key); tx.commit?.(); return; } catch { /* fall through */ } }
  try { localStorage.setItem(BACK, JSON.stringify({ events, kv })); } catch { /* storage is full or blocked */ }
};
function take(e) {
  events.push(e);
  if (e.item && !e.kind) { const o = last.get(e.item); if (!o || o.t <= e.t) last.set(e.item, e); }
}
export async function start() {
  try {
    db = await open();
    const tx = db.transaction(["events", "kv"]);
    const all = wrap(tx.objectStore("events").getAll()), keys = wrap(tx.objectStore("kv").getAllKeys()), vals = wrap(tx.objectStore("kv").getAll());
    const [a, k, v] = await Promise.all([all, keys, vals]);
    a.sort((x, y) => x.t - y.t).forEach(take);
    k.forEach((n, i) => (kv[n] = v[i]));
  } catch {
    db = null;
    try { const b = JSON.parse(localStorage.getItem(BACK)) || {}; (b.events || []).forEach(take); Object.assign(kv, b.kv); } catch { /* first visit */ }
  }
  try { const f = JSON.parse(localStorage.getItem(FAST)); if (f) { merge(f.ev || []); fast.ev = f.ev || []; for (const k of ["run", "mock"]) if (f[k] !== undefined) { fast[k] = f[k]; kv[k] = f[k]; } } } catch { /* nothing to add */ }
  // a broken or half saved round is dropped, it must never stop the page
  for (const k of ["run", "mock"]) { const r = kv[k]; if (!r) continue; if (!Array.isArray(r.qs) || !r.qs.length) kv[k] = null; else if (!r.qs[r.i]) r.i = 0; }
  if (!kv.device) set("device", crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));
  navigator.storage?.persist?.();
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export function add(e) {
  const full = { id: uid(), device: kv.device, t: Date.now(), ...e };
  take(full); fast.ev.push(full); fast.ev = fast.ev.slice(-12); quick(); put("events", full); watch.forEach((f) => f(full));
  return full;
}
export function set(k, v) { kv[k] = v; if (k === "run" || k === "mock") { fast[k] = v; quick(); } put("kv", v, k); }

export const backup = () => JSON.stringify({ app: "ap-study", version: 1, saved: new Date().toISOString(), events, kv });
// Adds what is missing. Nothing already here is overwritten.
export function merge(list) {
  const have = new Set(events.map((e) => e.id)); let n = 0;
  for (const e of list) {
    if (!e || typeof e.id !== "string" || !Number.isFinite(e.t) || have.has(e.id)) continue;
    have.add(e.id); take(e); put("events", e); n++;
  }
  events.sort((a, b) => a.t - b.t);
  return n;
}
