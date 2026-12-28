// Brings answers over from the three old sites. Nothing is deleted there.
// The ids are always the same for the same answer, so doing it twice adds nothing.
import { merge, kv, set } from "./store.js";
import { extra, items } from "./content.js";
import { refresh } from "./stats.js";
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
const ev = (from, id, ok, t) => { const q = items.get(id); return q && { id: `old-${from}-${id}-${ok ? 1 : 0}`, device: from, t, item: id, skill: q.topic, subject: q.topic.split("-")[0], answer: null, ok: !!ok, seconds: 0, confidence: null, mode: "import" }; };
export function importOld(j) {
  const now = Date.now(), out = [];
  if (j && j.version === 1 && (j.items || j.play)) {                                                  // Calc
    for (const [id, x] of Object.entries(j.items || {})) if (x && x.seen) out.push(ev("calc", id, x.box > 0, x.last || now));
    for (const [id, x] of Object.entries(j.play?.seen || {})) if (x) out.push(ev("calc", id, x.ok, x.t || now));
  } else if (j && j.a && typeof j.a === "object") { for (const [i, v] of Object.entries(j.a)) if (v === 0 || v === 1) out.push(ev("macro", "m" + i, v, now)); }   // Macro
  else if (j && typeof j === "object" && !Array.isArray(j)) { let hit = 0; for (const [stem, v] of Object.entries(j)) { const id = extra.oldPsych[hash(stem)]; if (id && (v === 0 || v === 1)) { hit++; out.push(ev("psych", id, v, now)); } } if (!hit) return -1; }
  else return -1;
  const n = merge(out.filter(Boolean)); refresh(); return n;
}
// On the same web address the old saved answers can be read directly.
export function importHere() {
  let n = 0;
  for (const k of ["macro-prep-3", "u2st", "calc.v1"]) { try { const raw = localStorage.getItem(k); if (!raw || kv["seen-" + k] === hash(raw)) continue; const r = importOld(JSON.parse(raw)); if (r > 0) n += r; set("seen-" + k, hash(raw)); } catch { /* not readable, leave it */ } }
  return n;
}
