// What to study on which day. Pure: gets the exams and the free minutes, gives back a list for every day. Tested by scripts/plan-test.mjs.
// Ali, 2027-01-01: an exam in the next three days is on the plan EVERY day before it. His weak topics come first.
//   exam: { s, left (days), time, topics: [{ key, min, p (share of right answers or null), done }], eve: [items], keep: [items] }
//   eve:  what belongs to the last day (practice exam, summary). keep: short work for a near exam when its topics are finished.
//   free: (day) => minutes. fixed: the keys that were shown today already, so the list of today does not jump around.
export const NEAR = 3, most = 4;
export function schedule(exams, free, fixed = null) {
  const last = Math.max(-1, ...exams.map((e) => e.left)), list = exams.filter((e) => e.left > 0).sort((a, b) => a.left - b.left || (a.time || "").localeCompare(b.time || ""));
  const first = fixed ? 1 : 0, out = Array.from({ length: last + 1 }, () => []), open = new Map(list.map((e) => [e, e.topics.filter((t) => !t.done)]));
  exams.forEach((e) => e.topics.filter((t) => t.done).forEach((t) => out[0].push({ ...t, s: e.s })));
  if (fixed) for (const e of list) for (const k of fixed) { const l = open.get(e), i = l.findIndex((t) => t.key === k), x = i >= 0 ? l.splice(i, 1)[0] : [...e.eve, ...e.keep].find((y) => y.key === k); if (x) out[0].push({ ...x, s: e.s }); }
  // the last day for new topics is two days before the exam, the day before belongs to the practice exam and the summary
  const end = (e) => Math.max(first, e.left - 2);
  // every day gets the same share more than its free minutes, as little more as possible, until everything fits before its exam
  for (let f = 1; ; f += 0.05) {
    const used = new Array(last + 1).fill(0), cnt = list.map(() => new Array(last + 1).fill(0)), at = list.map((e) => open.get(e).map(() => -1)), idx = list.map(() => 0);
    list.forEach((e) => { if (e.left - 1 >= first) used[e.left - 1] += e.eve.reduce((a, x) => a + x.min, 0); });
    const here = (d) => list.filter((e, k) => cnt[k][d] || (e.left - 1 === d && e.eve.length)).length, room = (d) => free(d) * (d ? f : Math.min(f, 1.5));
    // 1. the three days before an exam always have something for it: one topic stays back for each of them
    const keepFor = list.map((e) => { const r = []; for (let d = Math.max(first, e.left - NEAR); d <= e.left - 2; d++) r.push(d); return r.slice(-open.get(e).length || r.length); });
    list.forEach((e, k) => { const l = open.get(e); keepFor[k].forEach((d, n) => { const x = l[l.length - Math.min(l.length, keepFor[k].length) + n]; if (x) used[d] += x.min; }); });
    const spare = list.map((e, k) => open.get(e).length - Math.min(open.get(e).length, keepFor[k].length));
    // 2. the rest fills the free minutes day by day, the next exam first. One class never takes much more than its fair share of a day
    for (let d = first; d <= last; d++) list.forEach((e, k) => { if (d > end(e) || (e.left - d > NEAR && !cnt[k][d] && here(d) >= most)) return; const l = open.get(e); const cap = Math.max(2, Math.ceil((1.5 * (spare[k] - idx[k])) / (end(e) - d + 1))); while (idx[k] < spare[k] && cnt[k][d] < cap && used[d] + l[idx[k]].min <= room(d)) { used[d] += l[idx[k]].min; cnt[k][d]++; at[k][idx[k]++] = d; } });
    if (idx.some((n, k) => n < spare[k]) && f < 12) continue;
    list.forEach((e, k) => {
      const l = open.get(e), n = l.length - spare[k], days = [...at[k].slice(0, spare[k]).map((d) => (d < 0 ? end(e) : d)), ...keepFor[k].slice(keepFor[k].length - n)].sort((a, b) => a - b);
      // weak topics come first, so the days are given out in the order of the topics
      l.forEach((t, i) => out[Math.min(days[i] ?? end(e), e.left - 1)].push({ ...t, s: e.s }));
      for (let d = Math.max(first, e.left - NEAR); d <= e.left - 2; d++) if (!out[d].some((x) => x.s === e.s)) { const x = e.keep[(e.left - d) % (e.keep.length || 1)]; if (x) out[d].push({ ...x, s: e.s }); }
      if (e.left - 1 >= first) e.eve.forEach((x) => out[e.left - 1].push({ ...x, s: e.s }));
    });
    return out.map((l) => l.sort((a, b) => order(list, a.s) - order(list, b.s)));
  }
}
const order = (list, s) => list.findIndex((e) => e.s === s);
// minutes for one topic: bigger topics and weak ones need more, strong ones only a short look
export const minutes = (parts, p, lev) => Math.round(((6 + 6 * parts) * Math.min(1.35, Math.max(0.55, 1.6 - (p ?? [0.35, 0.6, 0.85][lev ?? 1])))) / 5) * 5 || 5;
// a topic is done after enough answers. When most of them were wrong it comes back the next day, then five answers on that day are enough
export const LOW = 0.6, settled = ({ before, today, need, p }) => { const low = p !== null && p < LOW; return { was: !low && before >= need, done: low ? today >= 5 : before + today >= need }; };
// weak topics first, then the ones nobody has tried yet in the order of the class, the known ones last
export const inOrder = (l) => l.map((t, i) => [t, t.p === null ? 1 : t.p < 0.7 ? 0 : 2, i]).sort((a, b) => a[1] - b[1] || (a[1] === 0 ? a[0].p - b[0].p : 0) || a[2] - b[2]).map((x) => x[0]);
// minutes of a day. Today counts from now, so nobody gets three hours of work at ten in the evening
export const freeOn = (t, hour = null) => { const q = new Date(t), w = q.getDay(), all = w === 0 || w === 6 || (q.getMonth() === 0 && q.getDate() === 1) ? 300 : 150; return hour === null ? all : Math.max(20, Math.min(all, (23 - hour) * 45)); };
