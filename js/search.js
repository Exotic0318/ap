// The search bar. Finds a word from its name, its Turkish name or its meaning, also with typing mistakes.
const flat = (s) => String(s || "").replace(/ı/g, "i").replace(/İ/g, "i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const plain = (s) => flat(String(s || "").replace(/<\/?b>/g, "").replace(/\$[^$]*\$/g, (m) => m.replace(/\\[a-z]+/gi, " "))).replace(/['’′](?=s\b)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const SMALL = new Set("a an the of to in on at is are was be it its and or that this with by for from as when you your they their he his her what which who how does do not no than then can bir ve ile bu ne olan icin nedir demek".split(" "));
const words = (s) => (s ? s.split(" ") : []);
const names = (s) => { const all = plain(s), a = plain(String(s || "").replace(/\([^)]*\)/g, " ")), b = [...String(s || "").matchAll(/\(([^)]*)\)/g)].map((m) => plain(m[1])); return [...new Set([a, all, ...b, ...String(s || "").split(",").map(plain)])].filter(Boolean); };
// one mistake for short words, two for long ones; two swapped letters are one mistake
function far(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let p2 = [], p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); low = Math.min(low, c[j]); }
    if (low > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
export function makeSearch(list) {
  const voc = new Map();         // word -> weight, a word in a name counts more than one in a meaning
  const rows = list.map((o) => { const r = { o, w: o.k ? [plain(o.w)] : names(o.w), tr: names(o.tr), alt: (o.alt || []).map(plain), d: plain(o.d) };
    r.name = new Set([...r.w, ...r.alt].flatMap(words)); r.trw = new Set(r.tr.flatMap(words)); r.dw = new Set(words(r.d)); r.all = [...new Set([...r.name, ...r.trw, ...r.dw])];
    for (const x of r.name) voc.set(x, (voc.get(x) || 0) + 6); for (const x of r.trw) voc.set(x, (voc.get(x) || 0) + 6); for (const x of r.dw) voc.set(x, (voc.get(x) || 0) + 1); return r; });
  const all = [...voc.keys()], rare = new Map();
  for (const x of all) rare.set(x, 0); for (const r of rows) for (const x of r.all) rare.set(x, rare.get(x) + 1);
  const weigh = (x) => Math.log(1 + rows.length / (rare.get(x) || 1));
  const repair = (t) => {
    if (t.length < 4 || voc.has(t) || all.some((v) => v.startsWith(t))) return [t];
    const stem = all.find((v) => v.length > 4 && t.startsWith(v)); if (stem && t.length - stem.length < 5) return [t];
    const max = t.length < 7 ? 1 : 2; const best = [];
    for (const v of all) { if (v.length < 4) continue; let d = far(t, v, max); if (v.length > t.length + 1) d = Math.min(d, far(t, v.slice(0, t.length), max) + 0.5); if (d > max + 0.5) continue; const s = d - Math.min(0.4, voc.get(v) / 100); best.push([s, v]); }
    return best.length ? best.sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]) : [t];
  };
  const near = (t, v) => v === t || (t.length > 2 && v.startsWith(t)) || (v.length > 3 && t.startsWith(v) && t.length - v.length < 5) || (t.length > 5 && v.length > 5 && t.slice(0, -2) === v.slice(0, t.length - 2));
  const rank = (r, q, toks) => {
    const starts = (l) => l.some((x) => x.startsWith(q)), inside = (l) => l.some((x) => x.includes(" " + q)), same = (l) => l.some((x) => x === q || x.replace(/ /g, "") === q.replace(/ /g, "")), cover = (set) => toks.length > 0 && toks.every((t) => [...set].some((v) => near(t, v)));
    if (r.w[0] === q) return 101; if (same(r.w)) return 100; if (same(r.tr)) return 97; if (same(r.alt)) return 96; if (starts(r.w)) return 90; if (q.length > 1 && starts(r.alt)) return 86;
    if (starts(r.tr)) return 82; if (q.length < 2) return 0; if (inside(r.w)) return 80; if (inside(r.tr)) return 76; if (inside(r.alt)) return 74;
    if (cover(r.name)) return 72; if (cover(r.trw)) return 70;
    if (q.length < 3 || !toks.length) return 0;
    let got = 0, sum = 0; for (const t of toks) { const w = weigh(t); sum += w; if ([...r.name, ...r.trw].some((v) => near(t, v))) got += w; else if ([...r.dw].some((v) => near(t, v))) got += w * 0.9; }
    const part = got / sum; if (part < (toks.length < 3 ? 0.85 : 0.55)) return 0;
    return 60 * part + ((" " + r.d).includes(" " + q) ? 6 : 0);
  };
  return (text, subject) => {
    const typed = plain(text); if (!typed) return [];
    let tries = [""];          // a mistyped word can be repaired in more than one way, the way that finds the best match wins
    for (const t of words(typed)) { const c = repair(t); tries = tries.flatMap((x) => c.map((y) => (x + " " + y).trim())).slice(0, 9); }
    const one = tries.map((q) => find(q, subject)); return one.sort((a, b) => (b[0]?.n || 0) - (a[0]?.n || 0))[0].map((x) => x.o);
  };
  function find(q, subject) {
    const toks = words(q).filter((t) => !SMALL.has(t));
    return rows.filter((r) => !subject || r.o.s === subject).map((r) => ({ o: r.o, n: rank(r, q, toks) - (r.o.k ? 1.5 : 0) })).filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || a.o.w.length - b.o.w.length);
  }
}
