// Specific rules, then a "human" who makes random legal choices through the same calls the screen uses.
const M = require('./load.js'), assert = require('assert'), { CARD, KIND, JOKER, FLOWER, TARGETS } = M;
const line = n => CARD.findIndex(h => h.name === n);
function picker() { const used = new Set(); return (...names) => names.flatMap(n => { const [q, name] = n.split('x '), out = []; for (let id = 0; id < 152 && out.length < +q; id++) if (!used.has(id) && M.kindName(KIND[id]) === name) { used.add(id); out.push(id); } assert.strictEqual(out.length, +q, n); return out; }); }
const blank = (o = {}) => { const s = M.create({ seed: 5, level: 'hard' }); s.phase = 'play'; s.step = 'draw'; s.turn = 0; s.hands = [[], [], [], []]; s.melds = [[], [], [], []]; s.discards = []; s.scores = [0, 0, 0, 0]; return Object.assign(s, o); };
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok  ' + name); };

ok('a natural hand is found and named', () => { const t = picker(), ids = t('2x Flower', '3x 2 Bam', '3x 4 Bam', '3x 6 Crak', '3x 8 Crak'); assert.strictEqual(TARGETS[M.findWin(ids, [])].h, line('Even Steven')); });
ok('jokers fill sets of three or more', () => { const t = picker(), ids = t('2x Flower', '1x 2 Bam', '3x 4 Bam', '3x 6 Crak', '2x 8 Crak', '3x Joker'); assert.strictEqual(TARGETS[M.findWin(ids, [])].h, line('Even Steven')); });
ok('a joker cannot stand in for a pair', () => { const t = picker(), ids = t('1x Flower', '3x 2 Bam', '3x 4 Bam', '3x 6 Crak', '3x 8 Crak', '1x Joker'); assert.strictEqual(M.findWin(ids, []), -1); });
ok('a joker cannot stand in for a single', () => { const t = picker(), ids = t('1x 1 Dot', '1x 2 Dot', '1x 3 Dot', '1x 4 Dot', '1x 5 Dot', '1x 6 Dot', '1x 7 Dot', '1x 8 Dot', '1x Joker', '1x Flower', '1x North', '1x East', '1x West', '1x South'); assert.strictEqual(M.findWin(ids, []), -1); });
ok('same number in the wrong number of suits is not a hand', () => { const t = picker(), ids = t('2x Flower', '3x 2 Bam', '3x 4 Crak', '3x 6 Crak', '3x 8 Crak'); assert.strictEqual(M.findWin(ids, []), -1); });
ok('thirteen or fifteen tiles is never a win', () => { const t = picker(), ids = t('2x Flower', '3x 2 Bam', '3x 4 Bam', '3x 6 Crak', '4x 8 Crak'); assert.strictEqual(M.findWin(ids, []), -1); assert.strictEqual(M.findWin(ids.slice(0, 13), []), -1); });
ok('concealed hands cannot be exposed', () => { const melds = [{ k: 0, n: 3 }]; assert(M.fits(melds).every(t => CARD[TARGETS[t].h].up)); });
ok('you cannot call for a pair, a joker, or a set no hand uses', () => {
  const t = picker(), s = blank(); s.hands[0] = t('1x 5 Dot', '4x North', '4x 9 Bam', '4x Flower');
  assert.strictEqual(M.callsFor(s, 0, KIND[t('1x 5 Dot')[0]]).length, 0);
  assert.strictEqual(M.callsFor(s, 0, JOKER).length, 0);
  assert(M.callsFor(s, 0, 27).every(c => c.n <= 5));
});
ok('mahjong beats a call, whoever sits closer', () => {
  const t = picker(), s = blank();
  s.hands[1] = t('3x 8 Crak', '2x Joker', '4x 1 Bam', '4x 9 Bam');                       // next in turn, could call
  s.hands[3] = t('2x Flower', '3x 2 Bam', '3x 4 Bam', '3x 6 Crak', '2x 3 Dot'); s.hands[3].splice(-2); // needs 8 Crak three times
  const [d] = t('1x 8 Crak'); s.hands[3].push(...t('2x Joker')); s.hands[2] = t('13x x'.slice(0, 0) || '1x Red'); s.hands[0] = [d];
  s.turn = 0; s.step = 'act'; M.discard(s, 0, d); const e = M.step(s);
  assert.strictEqual(e.type, 'win'); assert.strictEqual(e.p, 3); assert.strictEqual(s.result.from, 0);
  assert.deepStrictEqual(s.result.pay, [-50, -25, -25, 100]);
});
ok('self-pick and no jokers: everyone pays double, doubled again', () => {
  const t = picker(), s = blank(); s.hands[0] = t('2x Flower', '3x 2 Bam', '3x 4 Bam', '3x 6 Crak', '3x 8 Crak');
  M.win(s, 0, M.findWin(s.hands[0], []), -1); assert.deepStrictEqual(s.result.pay, [300, -100, -100, -100]); assert(s.result.clean);
});
ok('singles and pairs get no jokerless bonus', () => {
  const t = picker(), s = blank(); s.hands[0] = t(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => `1x ${x} Dot`), '1x Flower', '1x North', '1x East', '1x West', '1x South');
  M.win(s, 0, M.findWin(s.hands[0], []), 2); assert.deepStrictEqual(s.result.pay, [200, -50, -100, -50]);
});
ok('trading a real tile for an exposed joker', () => {
  const t = picker(), s = blank(); const [a, b, j, r] = t('2x 7 Dot', '1x Joker', '1x 7 Dot');
  s.melds[2] = [{ k: 24, n: 3, tiles: [a, b, j], from: 1 }]; s.hands[0] = [r, ...t('3x West')]; s.step = 'act';
  const sw = M.swapsFor(s, 0); assert.strictEqual(sw.length, 1); M.swap(s, 0, 2, 0, r);
  assert(s.hands[0].includes(j)); assert(!s.hands[0].includes(r)); assert(s.melds[2][0].tiles.every(id => KIND[id] === 24)); assert.strictEqual(M.swapsFor(s, 0).length, 0);
});
ok('jokers are never passed, and a blind pass forwards unseen tiles', () => {
  for (let seed = 0; seed < 40; seed++) {
    const s = M.create({ seed, level: 'normal' }), g = () => s.hands[0].filter(x => KIND[x] !== JOKER);
    M.passTiles(s, g().slice(0, 3)); M.passTiles(s, g().slice(0, 3));
    assert.throws(() => { const c = JSON.parse(JSON.stringify(s)); c.pass.n = 1; M.passTiles(c, g().slice(0, 2)); });
    const before = s.hands[0].length, e = M.passTiles(s, g().slice(0, seed % 4));
    assert.strictEqual(e.out[0].length, 3); assert.strictEqual(s.pass.got.length, seed % 4 === 3 ? 3 : seed % 4); assert.strictEqual(s.hands[0].length, before); assert(e.out.flat().every(x => KIND[x] !== JOKER));
    assert.strictEqual(new Set(s.hands.flat()).size, 53);
  }
});

// random but legal human
let r = 12345; const rand = k => (r = (r * 1103515245 + 12345) & 0x7fffffff, (r >> 8) % k);
let games = 0, wins = 0, asked = 0, calls = 0, swaps = 0, mahj = 0;
for (let g = 0; g < 400; g++) {
  let s = M.create({ seed: g + 9000, level: ['easy', 'normal', 'hard'][g % 3], askAll: g % 2 === 0 });
  for (let i = 0; s.phase !== 'over'; i++) {
    assert(i < 2000, 'stuck in ' + s.phase);
    s = JSON.parse(JSON.stringify(s));                       // saved and loaded after every step
    if (M.step(s)) continue;
    const mine = s.hands[0].filter(x => KIND[x] !== JOKER);
    if (s.phase === 'pass') { const k = M.PASSES[s.pass.n].blind ? rand(4) : 3; M.passTiles(s, mine.slice(0, k)); }
    else if (s.phase === 'vote') M.vote(s, rand(3) > 0);
    else if (s.phase === 'courtesy') { M.courtesy(s, mine.slice(0, rand(s.pass.max + 1))); assert(s.hands.every((h, p) => h.length === (p === s.east ? 14 : 13))); }
    else if (s.phase === 'claim') { asked++; assert(s.ask); if (s.ask.win) { mahj++; M.claims(s, { type: 'mahj' }); assert.strictEqual(s.phase, 'over'); } else if (rand(2) && s.ask.calls.length) { calls++; const e = M.claims(s, { type: 'call', n: s.ask.calls[rand(s.ask.calls.length)].n }); assert(e); } else assert(M.claims(s, { type: 'pass' })); }
    else if (s.phase === 'play') { assert.strictEqual(s.turn, 0); const t = M.findWin(s.hands[0], s.melds[0]); if (t >= 0) { M.win(s, 0, t, -1); continue; } const sw = M.swapsFor(s, 0); if (sw.length && rand(2)) { swaps++; M.swap(s, 0, sw[0].owner, sw[0].i, sw[0].id); } else M.discard(s, 0, rand(4) ? M.chooseDiscard(s, 0) : s.hands[0][rand(s.hands[0].length)]); }
    else throw new Error('unexpected ' + s.phase);
    const all = [...s.wall, ...s.hands.flat(), ...s.melds.flat().flatMap(x => x.tiles), ...s.discards.map(d => d.id)]; assert.strictEqual(new Set(all).size, 152);
  }
  games++; if (s.result.type === 'mahj') wins++;
}
console.log(`ok  ${games} games with a random human: ${wins} won by someone, asked ${asked} times, ${calls} calls, ${swaps} joker trades, ${mahj} mahjongs on a discard`);
