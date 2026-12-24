// How hard is each line of the card? Seat 0 chases only that line against three normal players.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['card.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const m = { exports: {} }; vm.runInThisContext('(function(module){' + src + '\n})')(m);
const M = m.exports, { CARD } = M, games = +process.argv[2], part = +process.argv[3], of = +process.argv[4];
CARD.forEach((h, i) => {
  if (i % of !== part) return;
  let w = 0, left = 0;
  for (let g = 0; g < games; g++) {
    const s = M.create({ seed: 777 + g * 31, level: 'easy', auto: true });
    s.know[0] = CARD.map((_, j) => +(j === i));
    while (s.phase !== 'over') M.step(s);
    if (s.result.type === 'mahj' && s.result.p === 0 && s.result.h === i) { w++; left += s.wall.length; }
  }
  console.log(String(i).padStart(2), (w / games * 100).toFixed(1).padStart(5) + '%', h.up ? 'X' : 'C', h.v, h.name.padEnd(22), h.p);
});
