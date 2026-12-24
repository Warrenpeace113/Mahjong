// Seat 0 follows the coach through the same calls the screen makes. Compares the call-stopping rule.
const M = require('./load.js'), { KIND, JOKER } = M;
const n = +process.argv[2], level = process.argv[3], all = process.argv[4] === 'all', again = +process.argv[5];
let win = 0, wall = 0, asked = 0, took = 0, lost = 0, r = 99; const rand = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let g = 0; g < n; g++) {
  const s = M.create({ seed: 5000 + g, level, askAll: all });
  while (s.phase !== 'over') {
    if (M.step(s)) continue;
    if (s.phase === 'pass') M.passTiles(s, M.choosePass(s, 0, 3));
    else if (s.phase === 'vote') M.vote(s, rand() < again);
    else if (s.phase === 'courtesy') { const k = Math.min(s.pass.max, M.courtesyCount(s, 0)); M.courtesy(s, M.choosePass(s, 0, k)); }
    else if (s.phase === 'claim') { asked++; if (s.ask.win) M.claims(s, { type: 'mahj' }); else { const k = M.botCall(s, 0, KIND[s.cur.id]); if (k) took++; M.claims(s, k ? { type: 'call', n: k } : { type: 'pass' }); } }
    else { const t = M.findWin(s.hands[0], s.melds[0]); if (t >= 0) { M.win(s, 0, t, -1); continue; } const w = M.botSwap(s, 0); if (w) M.swap(s, 0, w.owner, w.i, w.id); else M.discard(s, 0, M.chooseDiscard(s, 0)); }
  }
  if (s.result.type === 'wall') wall++; else if (s.result.p === 0) win++; else lost++;
}
console.log(level, all ? 'every legal call' : 'useful calls only', `second round ${again * 100}%`, `you ${(win / n * 100).toFixed(1)}%  wall ${(wall / n * 100).toFixed(1)}%  stops per hand ${(asked / n).toFixed(1)}  taken ${(took / n).toFixed(1)}`);
