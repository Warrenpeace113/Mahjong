/* ---------- One profile on many devices ----------
   Somebody who signs in finds the same record, trophies, tiles and cards on every device. Two devices can be in use at the same
   time, without internet too, and still nothing may get lost or count twice. So every device keeps one record of its own in the
   profile, and only ever writes that one. It holds what was counted there (hands, wins, jokers, hands made), and what it knows of
   everything else, with the time it was last changed. The profile is all those records put together: what was counted is added
   up, trophies and things bought are collected, and for a name or a picture the newest one counts.
   Starting over begins a new era: whatever was counted before it no longer matters.                                          */
const Sync = (() => {
  const COUNTS = ['hands', 'wins', 'swaps'], none = () => ({ hands: 0, wins: 0, swaps: 0, won: {} });
  const num = v => { v = Math.floor(+v); return v > 0 && v < 1e9 ? v : 0; }, time = v => { v = Math.floor(+v); return v > 0 && v < 4e12 ? v : 0; }, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const both = (a, b, f) => { const o = none(), x = obj(a && a.won), y = obj(b && b.won); for (const k of COUNTS) o[k] = f(num(a && a[k]), num(b && b[k])); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const n = k === '__proto__' ? 0 : f(num(x[k]), num(y[k])); if (n) o.won[k] = n; } return o; };
  const plus = (a, b) => both(a, b, (x, y) => x + y), minus = (a, b) => both(a, b, (x, y) => Math.max(0, x - y)), most = (a, b) => both(a, b, Math.max);
  /* All records put together. What counts is only what belongs to the newest era */
  function all(records) {
    const l = records.filter(r => r && typeof r === 'object'), era = Math.max(0, ...l.map(r => time(r.era))), now = l.filter(r => time(r.era) === era), o = { era, sum: now.reduce(plus, none()), longest: 0, best: [0, ''], got: {}, bought: {}, cards: {}, dead: {}, photo: null };
    const newest = (l, k) => l.reduce((a, r) => Array.isArray(r[k]) && time(r[k][1]) > a[1] ? [r[k][0], time(r[k][1]), r] : a, [null, 0, null]);
    for (const r of now) {
      o.longest = Math.max(o.longest, num(r.longest)); if (Array.isArray(r.best) && num(r.best[0]) > o.best[0]) o.best = [num(r.best[0]), String(r.best[1] || '')];
      for (const [k, v] of Object.entries(obj(r.got))) if (time(v) && !(o.got[k] <= time(v))) o.got[k] = time(v);
    }
    for (const r of l) {
      for (const [k, v] of Object.entries(obj(r.bought))) { const t = time(obj(v).at) || 1; if (!o.bought[k] || t < o.bought[k].at) o.bought[k] = { ...obj(v), at: t }; }
      for (const [k, v] of Object.entries(obj(r.dead))) o.dead[k] = Math.max(o.dead[k] || 0, time(v));
      for (const c of Array.isArray(r.cards) ? r.cards : []) if (c && typeof c.id === 'string' && typeof c.text === 'string' && !(o.cards[c.id] && o.cards[c.id].at >= time(c.at))) o.cards[c.id] = { id: c.id, name: String(c.name || ''), text: c.text, at: time(c.at) || 1 };
    }
    for (const k of Object.keys(o.cards)) if (o.dead[k] >= o.cards[k].at) delete o.cards[k]; else delete o.dead[k];
    o.cards = Object.values(o.cards); o.streak = newest(now, 'streak').slice(0, 2); o.name = newest(l, 'name').slice(0, 2); o.look = newest(l, 'look').slice(0, 2); const f = newest(l, 'face'); o.face = f.slice(0, 2); o.photo = f[2] && f[2].photo || null; return o;
  }
  /* Whether there is anything worth keeping in it */
  const any = r => !!r && (num(r.hands || r.sum && r.sum.hands) > 0 || Object.keys(obj(r.got)).length > 0 || Object.keys(obj(r.bought)).length > 0 || (r.cards || []).length > 0);
  /* Whether two records say the same. When they were written doesn't matter, and neither does the order things are in */
  const same = (a, b, top = true) => { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const keys = o => Object.keys(o).filter(k => o[k] !== undefined && !(top && k === 'at')), x = keys(a), y = keys(b); return x.length === y.length && x.every(k => same(a[k], b[k], false)); };
  return { none, same, plus, minus, most, all, any, time };
})();
if (typeof module !== 'undefined') module.exports = Sync;
