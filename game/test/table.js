// Several people at one table: whole games by random but legal people who only know what their own seat shows,
// with every view sent through JSON as it would go from phone to phone.
const fs = require('fs'), path = require('path'), assert = require('assert');
const { M, T } = (() => { const src = ['card.js', 'engine.js', 'table.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n'), m = { exports: {} }; new Function('module', src)(m); return { M: m.exports.Mahj, T: m.exports.Table }; })(), { KIND, JOKER } = M;
let r = 4711; const rand = k => (r = (r * 1103515245 + 12345) & 0x7fffffff, (r >> 8) % k), any = a => a[rand(a.length)];
const wire = (s, p) => ({ ...T.view(T.close(JSON.parse(JSON.stringify(T.open(s))), JSON.parse(JSON.stringify(T.own(s, p))), p), p), cast: s.cast }); // cast: only for a match against computer players, which never leaves the phone
/* Shuffle everything seat p can't see. If its view changes, something leaked. */
function hidden(s, p) { const c = JSON.parse(JSON.stringify(s)), at = [0, 1, 2, 3].filter(q => q !== p), all = [...c.wall, ...at.flatMap(q => c.hands[q])]; for (let i = all.length - 1; i > 0; i--) { const j = rand(i + 1); [all[i], all[j]] = [all[j], all[i]]; } c.wall = all.splice(0, c.wall.length); for (const q of at) c.hands[q] = all.splice(0, c.hands[q].length); if (p !== c.turn) c.drawn = c.drawn === null ? null : c.hands[c.turn][0]; for (const q of at) if (c.pass.picks[q]) c.pass.picks[q] = c.hands[q].slice(0, c.pass.picks[q].length); return c; }
const TABLES = { 'two people, two bots': { who: [1, 0, 1, 0] }, 'three people, one bot': { who: [1, 1, 1, 0] }, 'four people': { who: [1, 1, 1, 1] }, 'one against one': { who: [1, 0, 1, 0], in: [0, 2] }, 'one against a bot': { who: [1, 0, 0, 0], in: [0, 2] }, 'three alone': { who: [1, 1, 1, 0], in: [0, 1, 2] }, 'one person, two bots': { who: [1, 0, 0, 0], in: [0, 1, 2] }, 'one against Pearl': { who: [1, 0, 0, 0], in: [0, 2], cast: [0, 2, 1, 3] } }, sum = {};
for (const [name, o] of Object.entries(TABLES)) {
  const c = sum[name] = { hands: 0, mahj: 0, wall: 0, calls: 0, never: 0, both: 0, swaps: 0, blind: 0, again: 0, trades: 0, east: new Set() };
  for (let n = 0; n < 60; n++) {
    let s = M.create({ seed: n * 97 + 5, level: any(['easy', 'normal', 'hard']), who: o.who.slice(), in: o.in && o.in.slice(), cast: o.cast }), i = 0; const total = [0, 0, 0, 0];
    for (let hand = 0; hand < 2; hand++) {
      if (hand) { for (const p of T.people(s)) { assert(!T.allReady(s)); assert.strictEqual(T.act(s, p, { a: 'next' }).type, 'ready'); } assert(T.allReady(s)); const was = s.east; T.nextHand(s); assert.strictEqual(s.east, M.next(s, was)); assert(!T.allReady(s)); }
      c.east.add(s.east); const small = s.in.length < 4;
      assert.strictEqual(s.phase, small ? 'play' : 'pass'); assert(s.hands.every((h, p) => h.length === (!s.in.includes(p) ? 0 : p === s.east ? 14 : 13))); assert.strictEqual(s.wall.length, 152 - 13 * s.in.length - 1);
      while (s.phase !== 'over') {
        assert(i++ < 6000, 'stuck in ' + s.phase); if (rand(3) === 0) s = JSON.parse(JSON.stringify(s));
        const e = T.advance(s); if (e) { if (e.type === 'call') c.calls++; if (e.type === 'again') c.again++; if (e.last && e.out[0].length + e.out[1].length) c.trades++; check(s); continue; }
        const need = T.needs(s); assert(need.length, 'nobody to wait for in ' + s.phase); assert(need.every(p => s.who[p]));
        const p = any(need), g = rand(4) ? T.view(s, p) : wire(s, p), ids = g.hands[0].filter(x => KIND[x] !== JOKER);
        if (rand(12) === 0) { const h = hidden(s, p); assert.deepStrictEqual(T.view(h, p), T.view(s, p)); assert.deepStrictEqual(T.open(h), T.open(s)); assert.deepStrictEqual(T.own(h, p), T.own(s, p)); assert.deepStrictEqual(wire(s, p), { ...T.view(s, p) }); }
        if (['pass', 'vote', 'courtesy'].includes(s.phase)) for (const q of T.people(s)) for (const v of [T.view(s, q), wire(s, q)]) for (let k = 0; k < 4; k++) if (s.who[(q + k) % 4]) assert.strictEqual(v.pass.done[k], !T.needs(s).includes((q + k) % 4), 'who has chosen in ' + s.phase);
        assert.deepStrictEqual(g.hands[0], s.hands[p]); for (let q = 1; q < 4; q++) assert(g.hands[q].every(x => x >= T.BLANK)); assert.strictEqual(g.scores[0], s.scores[p]);
        // someone else's move, or the wrong one, changes nothing
        if (rand(9) === 0) { const was = JSON.stringify(s), q = rand(4); for (const m of [{ a: 'throw', id: s.wall[0] ?? -5 }, { a: 'pass', n: 9, ids: ids.slice(0, 3) }, { a: 'call', n: 7 }, { a: 'swap', owner: 1, i: 5 }, { a: 'let', c: 999 }, { a: 'dance' }, null, { a: 'trade', ids: [1, 1] }, { a: 'next' }]) assert.strictEqual(T.act(s, q, m), null, JSON.stringify(m)); assert.strictEqual(JSON.stringify(s), was); }
        if (s.phase === 'pass') { const k = M.PASSES[g.pass.n].blind ? rand(4) : 3; if (k < 3) c.blind++; assert(T.act(s, p, { a: 'pass', n: g.pass.n, ids: ids.slice(0, k) })); assert.strictEqual(T.act(s, p, { a: 'pass', n: g.pass.n, ids: ids.slice(0, 3) }), null, 'only once'); }
        else if (s.phase === 'vote') assert(T.act(s, p, { a: 'vote', yes: rand(5) > 0 }));
        else if (s.phase === 'courtesy') { assert(g.pass.max <= 3 && g.pass.max > 0); assert(T.act(s, p, { a: 'trade', ids: ids.slice(0, rand(g.pass.max + 1)) })); }
        else if (s.phase === 'claim') {
          const ask = M.asks(g, 0), n0 = g.discards.length; if (need.length > 1) c.both++;
          if (rand(3) === 0) { const h = T.act(s, p, { a: 'hold', c: n0 }); assert.strictEqual(h.type, 'hold'); assert.strictEqual(h.win, !!(ask && ask.win)); assert.deepStrictEqual(T.view(s, p).holds, [0]); assert.strictEqual(T.advance(s), null); if (!ask || rand(2)) { assert.strictEqual(T.act(s, p, { a: 'let', c: n0 }).type, 'never'); c.never++; continue; } }
          if (ask && ask.win) assert(T.act(s, p, { a: 'mahj', c: n0 })); else if (ask && rand(2)) assert(T.act(s, p, { a: 'call', n: any(ask.calls).n, c: n0 })); else assert.strictEqual(T.act(s, p, { a: 'let', c: n0 }).p, p);
        } else {
          assert.strictEqual(g.turn, 0); const t = M.findWin(g.hands[0], g.melds[0]); if (t >= 0) { assert.strictEqual(T.act(s, p, { a: 'mahj' }).type, 'win'); continue; }
          const w = M.swapsFor(g, 0); if (w.length && rand(2)) { c.swaps++; assert.strictEqual(T.act(s, p, { a: 'swap', owner: (w[0].owner + p) % 4, i: w[0].i }).type, 'swap'); } else assert.strictEqual(T.act(s, p, { a: 'throw', id: rand(5) ? M.chooseDiscard(g, 0) : any(g.hands[0]) }).type, 'discard');
        }
        check(s);
      }
      c.hands++; const R = s.result; if (R.type === 'wall') c.wall++; else { c.mahj++; R.pay.forEach((x, p) => { total[p] += x; if (!s.in.includes(p)) assert.strictEqual(x, 0); }); assert.strictEqual(R.pay.reduce((a, b) => a + b, 0), 0); if (s.in.length === 2) { const v = M.CARD[R.h].v * (R.clean ? 2 : 1); assert.strictEqual(R.pay[R.p], 2 * v, 'alone against one, the other pays double'); } }
      assert.deepStrictEqual(s.scores, total);
      for (const p of s.in) { const v = wire(s, p); assert.deepStrictEqual(v.hands[1], s.hands[(p + 1) % 4], 'all tiles are shown at the end'); if (R.type === 'mahj') { assert.strictEqual((v.result.p + p) % 4, R.p); assert.strictEqual(v.result.pay[0], R.pay[p]); } }
    }
  }
  c.east = [...c.east].sort().join('');
}
function check(s) { const all = [...s.wall, ...s.hands.flat(), ...s.melds.flat().flatMap(x => x.tiles), ...s.discards.map(d => d.id)]; assert.strictEqual(all.length, 152); assert.strictEqual(new Set(all).size, 152); for (const p of s.in) { const n = s.hands[p].length + s.melds[p].reduce((a, x) => a + x.n, 0); assert(n === 13 || n === 14, `seat ${p} has ${n} in ${s.phase}`); } }
// people come and go in the middle of a hand: a computer player holds the seat, and the game always goes on
{ let sat = 0, left = 0, late = 0;
  for (let n = 0; n < 150; n++) {
    const s = M.create({ seed: n * 31 + 7, who: [1, 0, rand(2), 0], in: rand(3) ? [0, 1, 2, 3] : [0, 2] }); let i = 0;
    while (s.phase !== 'over') {
      assert(i++ < 9000, 'stuck in ' + s.phase);
      if (rand(6) === 0) { const p = any(s.in.filter(p => p)); if (s.who[p]) { T.rise(s, p); left++; } else { T.sit(s, p); sat++; if (s.phase === 'courtesy') late++; } }
      if (T.advance(s)) { check(s); continue; } const p = any(T.needs(s)), g = T.view(s, p), ids = g.hands[0].filter(x => KIND[x] !== JOKER), k = { a: 'let' }; assert.deepStrictEqual(wire(s, p), g);
      if (s.phase === 'pass') assert(T.act(s, p, { a: 'pass', n: g.pass.n, ids: ids.slice(0, 3) })); else if (s.phase === 'vote') assert(T.act(s, p, { a: 'vote', yes: rand(3) > 0 })); else if (s.phase === 'courtesy') { assert(g.pass.max > 0); assert(T.act(s, p, { a: 'trade', ids: ids.slice(0, rand(g.pass.max + 1)) })); }
      else if (s.phase === 'claim') assert(T.act(s, p, k)); else if (M.findWin(g.hands[0], g.melds[0]) >= 0) assert(T.act(s, p, { a: 'mahj' })); else assert(T.act(s, p, { a: 'throw', id: M.chooseDiscard(g, 0) }));
      check(s);
    }
  }
  console.log(`ok  150 hands with people coming (${sat}, ${late} during the courtesy pass) and going (${left})`); }
for (const k in sum) console.log(k.padEnd(24), JSON.stringify(sum[k]));
// what comes from another phone is checked before it is believed
{ const s = M.create({ seed: 3, who: [1, 0, 1, 0] }); let bad = 0; const o = () => JSON.parse(JSON.stringify(T.open(s))), m = () => JSON.parse(JSON.stringify(T.own(s, 2)));
  for (const f of [x => { x.f = 'lunch'; }, x => { x.c = ['<b>', 0, 0, 0]; }, x => { x.d = [999, 0]; }, x => { x.e = 7; }, x => { x.h = 'lots'; }, x => { x.m = [[[40, 0, 1, 2, 3]], [], [], []]; }, x => { x.n = 1.5; }, x => { x.f = 'over'; }, x => { x.f = 'claim'; }, x => { x.w = 5; }]) { const x = o(); f(x); assert.throws(() => T.close(x, m(), 2)); bad++; }
  for (const f of [x => { x.h = [1, 2, '3']; }, x => { x.h = Array(40).fill(1); }, x => { x.a = 'fly'; }, x => { x.x = 9; }]) { const x = m(); f(x); assert.throws(() => T.close(o(), x, 2)); bad++; }
  console.log(`ok  ${bad} kinds of nonsense from outside refused`); console.log('ok  the longest table is', Math.max(...Array.from({ length: 40 }, (_, n) => { const s = M.create({ seed: n, auto: true }); let most = 0; while (s.phase !== 'over') { M.step(s); most = Math.max(most, JSON.stringify([T.open(s), T.own(s, 0), T.own(s, 2)]).length); } return most; })), 'characters'); }
