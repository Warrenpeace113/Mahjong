// Plays many whole games with four computer players and checks the rules as it goes.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['card.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const m = { exports: {} };
vm.runInThisContext('(function(module){' + src + '\n})')(m);
const M = m.exports, { KIND, JOKER } = M, CARD = M.CARD, TARGETS = M.TARGETS;
const assert = require('assert');

// --- the card itself
CARD.forEach((h, i) => {
  const ts = TARGETS.filter(t => t.h === i);
  assert(ts.length, h.name + ' has no targets');
  for (const t of ts) {
    assert.strictEqual(t.groups.reduce((a, g) => a + g.n, 0), 14, h.name + ' is not 14 tiles');
    const few = {}, many = {};
    t.groups.forEach(g => { if (g.n < 3) few[g.k] = (few[g.k] || 0) + g.n; else { assert(!many[g.k], h.name + ' repeats a set'); many[g.k] = g.n; } });
    for (const k in few) { assert(few[k] <= (k < 34 ? 4 : 8), h.name); assert(!many[k], h.name + ' has kind in set and pair'); }
    t.groups.forEach(g => assert(g.k >= 0 && g.k < 35, h.name + ' kind ' + g.k));
  }
});
const names = new Set(CARD.map(h => h.name)); assert.strictEqual(names.size, CARD.length);
if (process.argv[2] === 'card') { console.log(CARD.length, 'hands,', TARGETS.length, 'versions'); CARD.forEach((h, i) => console.log(String(TARGETS.filter(t => t.h === i).length).padStart(4), h.up ? 'X' : 'C', h.v, h.name.padEnd(22), h.p)); process.exit(); }

// --- games
const games = +process.argv[2] || 200, level = process.argv[3] || 'normal', seed0 = +process.argv[4] || 1;
function check(s) {
  const all = [...s.wall, ...s.hands.flat(), ...s.melds.flat().flatMap(x => x.tiles), ...s.discards.map(d => d.id)];
  assert.strictEqual(all.length, 152); assert.strictEqual(new Set(all).size, 152);
  s.melds.flat().forEach(x => { assert.strictEqual(x.tiles.length, x.n); assert(x.tiles.every(id => KIND[id] === x.k || KIND[id] === JOKER)); });
  for (let p = 0; p < 4; p++) { const n = s.hands[p].length + s.melds[p].reduce((a, x) => a + x.n, 0); assert(n === 13 || n === 14, 'seat ' + p + ' has ' + n); }
}
const st = { win: 0, wall: 0, self: 0, clean: 0, left: 0, calls: 0, swaps: 0, turns: 0, seat: [0, 0, 0, 0], hands: {}, sum: [0, 0, 0, 0], ups: 0, stop: 0 };
const t0 = Date.now();
for (let g = 0; g < games; g++) {
  const s = M.create({ seed: seed0 * 100003 + g, level, auto: true });
  if (process.env.TUNE) s.tune = JSON.parse(process.env.TUNE);
  let n = 0;
  while (s.phase !== 'over') {
    const e = M.step(s);
    assert(e, 'stuck in ' + s.phase); check(s);
    if (e.type === 'call') st.calls++;
    if (e.type === 'swap') st.swaps++;
    if (e.type === 'discard') st.turns++;
    if (e.type === 'stopped') st.stop++;
    assert(++n < 3000);
  }
  assert.strictEqual(s.scores.reduce((a, b) => a + b, 0), 0);
  if (s.result.type === 'wall') { st.wall++; continue; }
  const r = s.result, h = CARD[r.h];
  assert.strictEqual(r.sets.flatMap(x => x.ids).length, 14);
  // every winning hand is checked again from scratch against the printed pattern
  const toks = M.parse(h.p), real = TARGETS[r.t];
  r.sets.forEach((x, i) => { const gs = real.groups.filter(q => q.t === x.t); const want = gs.flatMap(q => Array(q.n).fill(q.k)); assert.strictEqual(x.ids.length, toks[x.t].syms.length); x.ids.forEach((id, j) => { if (KIND[id] === JOKER) assert(gs[0].n >= 3, 'joker in a single or pair'); else assert(want.includes(KIND[id])); }); });
  if (!h.up) assert.strictEqual(s.melds[r.p].length, 0);
  st.win++; st.seat[r.p]++; if (r.from < 0) st.self++; if (r.clean) st.clean++; st.left += s.wall.length; st.ups += s.melds[r.p].length;
  st.hands[r.h] = (st.hands[r.h] || 0) + 1; r.pay.forEach((x, p) => { st.sum[p] += x; });
}
console.log(`${games} games, ${level}, ${((Date.now() - t0) / games).toFixed(0)} ms each`);
console.log(`wins ${(st.win / games * 100).toFixed(0)}%  wall games ${(st.wall / games * 100).toFixed(0)}%  self-pick ${(st.self / st.win * 100).toFixed(0)}%  jokerless ${(st.clean / st.win * 100).toFixed(0)}%`);
console.log(`tiles left at a win ${(st.left / st.win).toFixed(0)}  discards/game ${(st.turns / games).toFixed(0)}  calls/game ${(st.calls / games).toFixed(1)}  swaps/game ${(st.swaps / games).toFixed(1)}  exposures by winner ${(st.ups / st.win).toFixed(1)}  charleston stopped ${st.stop}`);
console.log('wins by seat', st.seat.join(' '), ' points', st.sum.join(' '));
if (process.argv[5]) CARD.forEach((h, i) => console.log(String(st.hands[i] || 0).padStart(4), h.up ? 'X' : 'C', h.v, h.name));
