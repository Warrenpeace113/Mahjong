const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = ['card.js', 'engine.js', 'cards.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const m = { exports: {} }; vm.runInThisContext('(function(module){' + src + '\n})')(m); const { Mahj: M, Cards: C, HOUSE } = m.exports, { KIND, JOKER } = M;
let n = 0; const ok = (t, f) => { f(); n++; console.log('ok  ' + t); };
const one = t => { const r = C.read(t); assert.strictEqual(r.bad.length, 0, JSON.stringify(r.bad)); assert.strictEqual(r.lines.length, 1); return r.lines[0]; }, why = t => C.read(t).bad[0].why, ways = l => M.expand(l).length;

ok('the house card survives a trip through text, line by line', () => {
  const mine = HOUSE.lines.map(h => ({ p: h.p, rel: h.rel, x: 'any', up: h.up, v: h.v, sec: HOUSE.sections[h.s], name: h.name })), back = C.read(C.write(mine));
  assert.strictEqual(back.bad.length, 0, JSON.stringify(back.bad)); assert.strictEqual(back.lines.length, 44);
  back.lines.forEach((l, i) => { const a = M.expand(HOUSE.lines[i]).map(g => g.map(q => q.k + 'x' + q.n).sort().join()).sort(), b = M.expand(l).map(g => g.map(q => q.k + 'x' + q.n).sort().join()).sort(); assert.deepStrictEqual(b, a, HOUSE.lines[i].name); assert.strictEqual(l.name, HOUSE.lines[i].name); assert.strictEqual(l.v, HOUSE.lines[i].v); assert.strictEqual(l.up, HOUSE.lines[i].up); });
  assert.strictEqual(C.write(back.lines), C.write(mine));
});
ok('any one wind, never one the hand already names', () => { assert.strictEqual(ways(one('FF wwww 1111a 1111b like X 25')), 4 * 9 * 3); const l = one('NN wwww 1111a 1111b like X 25'); M.expand(l).forEach(g => assert.strictEqual(new Set(g.filter(q => q.k >= 27 && q.k < 31).map(q => q.k)).size, 2)); });
ok('any one dragon', () => { assert.strictEqual(ways(one('FF DDDD 1111a 2222a run X 25')), 3 * 3 * 8); M.expand(one('DDDa DDDD 111b 111c F like X 30')).forEach(g => assert.strictEqual(new Set(g.filter(q => q.k > 30 && q.k < 34).map(q => q.k)).size, 2)); });
ok('even, odd and 3-6-9 narrow the number', () => { const at = r => new Set(M.expand(one(`FF 1111a 1111b 1111c ${r} X 25`)).map(g => g.find(q => q.k < 27).k % 9 + 1)); assert.deepStrictEqual([...at('even')].sort(), [2, 4, 6, 8]); assert.deepStrictEqual([...at('odd')].sort(), [1, 3, 5, 7, 9]); assert.deepStrictEqual([...at('369')].sort(), [3, 6, 9]); assert.strictEqual(at('like').size, 9); });
ok('a number that varies on its own', () => { assert.strictEqual(ways(one('FFFF 24a 6666a ####b X 30')), 6 * 9); assert.strictEqual(ways(one('FFFF 24a 6666a ####b #odd X 30')), 6 * 5); const l = one('12345a #a ####b ####c run #in X 35'); assert.strictEqual(l.p, '12345#a ####b ####c'); M.expand(l).forEach(g => { const x = g.find(q => q.n === 4).k % 9, pair = g.filter(q => q.n === 1).map(q => q.k % 9); assert.strictEqual(pair.filter(k => k === x).length, 2); }); assert.strictEqual(ways(l), 5 * 5 * 3); });
ok('a pair and a set of the same flower: the pair takes real tiles first', () => {
  const l = one('FF 1111a 2222a FFFF run X 30'); M.use([{ ...l, mine: true, s: 0, name: 'x' }]);
  const ids = (k, c) => KIND.map((q, i) => [q, i]).filter(x => x[0] === k).slice(0, c).map(x => x[1]);
  assert(M.findWin([...ids(34, 2), ...ids(35, 4), ...ids(0, 4), ...ids(1, 4)], []) >= 0, 'two flowers and four jokers');
  assert.strictEqual(M.findWin([...ids(34, 1), ...ids(35, 5), ...ids(0, 4), ...ids(1, 4)], []), -1, 'one flower is not a pair');
  const sets = M.arrange([...ids(34, 2), ...ids(35, 4), ...ids(0, 4), ...ids(1, 4)], [], 0); assert(sets[0].ids.every(i => KIND[i] === 34)); assert.strictEqual(sets.flatMap(q => q.ids).length, 14);
  M.use(HOUSE.lines);
});
ok('tidies suits and runs as people type them', () => { assert.strictEqual(one('FF 4444c 5555b 6666a run X 25').p, 'FF 1111a 2222b 3333c'); assert.strictEqual(one('ff 7777b 7777a news like x25').p, 'FF 1111a 1111b NEWS'); assert.strictEqual(one('N E W S FF 2a 4a 6a 8a DDDDb X 30').p, 'NEWS FF 2468a DDDDb'); assert.strictEqual(one('11 22 33 44 55 66 77 run C 50').p, '11a 22a 33a 44a 55a 66a 77a'); });
ok('says what is wrong', () => { assert(/13 tiles/.test(why('FF 1111a 2222b 333c run X 25'))); assert(/points/.test(why('FF 1111a 2222b 3333c run X'))); assert(/can’t read/.test(why('FF 1111a 2222b hello X 25'))); assert(/same number/.test(why('FF 1111a 2222b 3333c like X 25'))); assert(/fits this/.test(why('1111a FF 1111a 2222b X 25'))); assert(/six/.test(why('FF NNNN NNNN 1111a X 25'))); assert(/no tiles/.test(why('| just a name'))); });
ok('headings, names and bad lines come through', () => { const r = C.read('[Evens]\nFF 222a 444a 666b 888b X 25 | Mine\n\n[Pairs]\nFF 11a 22a 33a 11b 22b 33b run C 50\nnonsense here'); assert.strictEqual(r.lines.length, 2); assert.strictEqual(r.bad.length, 1); assert.strictEqual(r.bad[0].sec, 'Pairs'); const d = C.deck(r.lines); assert.deepStrictEqual(d.sections, ['Evens', 'Pairs']); assert.strictEqual(d.lines[1].name, 'Pairs 1'); assert.strictEqual(d.lines[0].name, 'Mine'); assert.strictEqual(d.lines[1].note, 'Two suits. Any three numbers in a row.'); });
ok('names can’t smuggle in markup', () => { const l = one('FF 222a 444a 666b 888b X 25 | <img src=x onerror=1>'); assert(!/[<>]/.test(l.name)); assert.strictEqual(C.read('[<b>x</b>]\nFF 222a 444a 666b 888b X 25').lines[0].sec, 'b x /b'); });

// whole games on made-up cards of different sizes, to see how few hands still make a game
let r = 7; const rand = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const odd = C.read('[Mixed]\nFFFF 24a 6666a ####b #even X 30\n12345a #a ####b ####c run #in X 35\nFF wwww 1111a 1111b odd X 25\nDDDD 111a 222a 3333a run X 30\nFF 1111a 1111b 1111c 369 X 30\nNN SS 111a 111b DDDD like X 35\nwww DDD 1111a 1111b like X 30\nFF #a 13579a ###b ###c #odd X 30').lines;
for (const size of [6, 8, 10, 15, 25]) {
  let wall = 0, win = 0; const G = 150;
  for (let g = 0; g < G; g++) {
    const pool = HOUSE.lines.map(h => ({ ...h, x: 'any', sec: HOUSE.sections[h.s] })).concat(odd).map(l => [rand(), l]).sort((a, b) => a[0] - b[0]).slice(0, size).map(x => x[1]);
    M.use(C.deck(pool).lines); const s = M.create({ seed: 900 + g, level: 'normal', auto: true });
    for (let i = 0; s.phase !== 'over'; i++) { assert(M.step(s)); assert(i < 3000); }
    const all = [...s.wall, ...s.hands.flat(), ...s.melds.flat().flatMap(x => x.tiles), ...s.discards.map(d => d.id)]; assert.strictEqual(new Set(all).size, 152);
    if (s.result.type === 'wall') wall++; else { win++; assert.strictEqual(s.result.sets.flatMap(q => q.ids).length, 14); s.result.sets.forEach(q => { if (q.ids.length < 3) assert(q.ids.every(id => KIND[id] !== JOKER)); }); }
  }
  console.log(`    ${size} hands on the card: someone wins ${(win / G * 100).toFixed(0)}% of the time`);
}
console.log(n + ' checks passed');
