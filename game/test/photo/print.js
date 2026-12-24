// Makes up a card of random hands and "prints" it the way folded cards look: three panels, colored ink, small notes in brackets.
// node test/photo/print.js SEED OUT  ->  OUT.png (the open card), OUT-1..3.png (each panel), OUT.txt (the right answer)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core');
const { Cards } = (() => { const src = ['card.js', 'engine.js', 'cards.js'].map(f => fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8')).join('\n'), m = { exports: {} }; new Function('module', src)(m); return m.exports; })();
const [, , SEED = '1', OUT = '/tmp/ph/card'] = process.argv;
let r = +SEED * 7919 + 13; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(rnd() * a.length)], mix = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const SIZES = [[4, 4, 4, 2], [2, 4, 4, 4], [3, 4, 3, 4], [4, 3, 3, 4], [2, 3, 4, 3, 2], [2, 2, 3, 3, 4], [3, 3, 3, 3, 2], [4, 2, 4, 2, 2]];
const suits = n => pick([Array(n).fill('a'), Array.from({ length: n }, (_, i) => i < n / 2 ? 'a' : 'b'), Array.from({ length: n }, (_, i) => 'ab'[i % 2]), Array.from({ length: n }, (_, i) => 'abc'[i % 3]), Array.from({ length: n }, (_, i) => 'abc'[Math.min(2, i)])]);
const set = (nums, rel, extra) => { // numbers in order over a random shape, sometimes led by flowers or finished with dragons
  const s = pick(SIZES).slice(), t = suits(s.length), out = []; let i = 0;
  s.forEach((n, j) => { if (j === 0 && rnd() < .55) out.push('F'.repeat(n)); else if (j === s.length - 1 && rnd() < (extra || .25)) out.push('D'.repeat(n) + pick(['a', 'b', 'c'])); else out.push(String(nums[i++ % nums.length]).repeat(n) + t[j]); });
  return { p: out.join(' '), rel };
};
const from = (all, n) => { const a = mix(all).slice(0, n).sort(); return a; };
const MAKE = {
  'Evens': () => set(from([2, 4, 6, 8], pick([2, 3, 4])), 'fix'), 'Odds': () => set(from([1, 3, 5, 7, 9], pick([3, 4, 5])), 'fix'),
  'Runs': () => set(Array.from({ length: 5 }, (_, i) => i + 1), 'run'), 'Match-ups': () => set([pick([1, 1, 1, 5, 7])], pick(['like', 'like', 'like', 'even', 'odd']), .7),
  'Threes': () => set(from([3, 6, 9], pick([2, 3])), rnd() < .25 ? 'fix' : 'fix'),
  'Winds and Dragons': () => pick([() => ({ p: mix(['NNN', 'EEEE', 'WWWW', 'SSS']).join(' '), rel: 'fix' }), () => ({ p: 'NEWS ' + mix(['DDDDa', 'DDDb', 'DDDc']).join(' '), rel: 'fix' }), () => ({ p: `FFFF www DDD ${pick(['1111a', '2222a'])}`, rel: 'like' }), () => ({ p: `${pick(['NN', 'EE'])} 111a 222a 3333a ww`.replace(/^../, m => m), rel: 'run' }), () => ({ p: `FF ${pick(['NNNN', 'SSSS'])} 1111a DDDDa`, rel: 'like' }), () => ({ p: `www 11a 22a 33a 44a wwww`.replace('wwww', 'FFF'), rel: 'run' })])(),
  'Fives': () => pick([() => ({ p: `11111a ${pick(['2222', '222'])}b 33333a`, rel: 'run' }), () => ({ p: `FF 55555a 22${pick(['a', 'b'])} 88888b`, rel: 'fix' }), () => ({ p: `11111a 1111b 11111c`, rel: 'like' }), () => ({ p: `FFFFF 1111a ##b DDDc`, rel: 'like', x: pick(['any', 'even', 'odd']) })])(),
  'Pairs': () => pick([() => ({ p: `FF 11a 22a 33a ${pick(['11b 22b 33b', '44a 55a DDa'])}`, rel: 'run' }), () => ({ p: `NN EE WW SS ${pick(['11a 11b 11c', '22a 44a 66a', '99a 99b 99c'])}`, rel: 'fix' }), () => ({ p: `F 2468a ${pick(['DDa', 'DDb'])} 2468b FFF`.replace(' FFF', ' NEW'), rel: 'fix' }), () => ({ p: `FF 1${pick(['35', '37'])}79a NEWS 1${pick(['1', '9'])}b`, rel: 'fix' })])(),
};
const COUNT = { 'Evens': 7, 'Odds': 8, 'Runs': 9, 'Match-ups': 7, 'Threes': 6, 'Winds and Dragons': 7, 'Fives': 4, 'Pairs': 4 }, lines = [], seen = new Set();
for (const sec of Object.keys(MAKE)) for (let n = 0, tries = 0; n < COUNT[sec] && tries < 4000; tries++) {
  const h = MAKE[sec](), l = { x: 'any', up: sec !== 'Pairs' && rnd() > .1, v: sec === 'Pairs' ? 50 : pick([25, 25, 30, 30, 35, 40]), sec, name: '', ...h };
  if (Cards.problem(l)) continue; const k = Cards.neat(l), id = k.p + k.rel; if (seen.has(id)) continue; seen.add(id); lines.push({ ...k, shown: l }); n++;
}
/* What the card prints for a line: the numbers of a run or a match may start anywhere, inks change from hand to hand */
const INK = ['#1c4e9c', '#c3202f', '#1a7a3c'];
function print(l) {
  const cells = Cards.unpack(l.p), top = Math.max(1, ...cells.filter(x => /[1-9]/.test(x.c)).map(x => +x.c)), ink = mix(INK), up = l.rel === 'run' ? Math.floor(rnd() * Math.min(3, 10 - top)) : ['like', 'odd'].includes(l.rel) ? pick([0, 0, 2, 4]) : l.rel === 'even' ? pick([1, 3]) : 0, wind = pick([...'NEWS']);
  const show = l.p.split(' ').map(t => { const m = /^(.+?)([abc])?$/.exec(t), s = m[2] ? 'abc'.indexOf(m[2]) : -1, txt = [...m[1]].map(c => /[1-9]/.test(c) ? +c + up : c === '#' ? (l.x === 'odd' ? 7 : 6) : c === 'w' ? wind : c).join(''); return `<i style="color:${s < 0 ? INK[0] : ink[s]}">${txt}</i>`; }).join(' ');
  const S = new Set(cells.map(x => x.s).filter(s => s >= 0)).size, N = new Set(cells.filter(x => /[1-9]/.test(x.c)).map(x => x.c)).size, note = [], withNums = new Set(cells.filter(x => /[1-9]/.test(x.c)).map(x => x.s)), ds = cells.filter(x => x.c === 'D');
  if (S && N) note.push(`Any ${S} Suit${S > 1 ? 's' : ''}`); if (l.rel === 'run') note.push(`Any ${top} Consec. Nos.`); if (l.rel === 'like') note.push('Any Like Nos.'); if (l.rel === 'even') note.push('Any Like Even Nos.'); if (l.rel === 'odd') note.push('Any Like Odd Nos.');
  if (l.rel === 'fix' && N && rnd() < .4) note.push('These Nos. Only'); if (/w/.test(l.p)) note.push('Any Wind'); if (ds.some(x => x.s < 0)) note.push('Any Dragon'); if (!N && ds.length) note.push(`Any ${new Set(ds.map(x => x.s)).size} Dragons`); if (N && ds.some(x => x.s >= 0)) note.push(ds.every(x => withNums.has(x.s)) ? 'w. Matching Dragons' : 'w. Opp. Dragons'); if (/#/.test(l.p)) note.push(`Pair Any ${{ any: '', even: 'Even ', odd: 'Odd ' }[l.x]}No. in ${['', '', '2nd', '3rd'][S] || '3rd'} Suit`);
  return `<div class="h"><span>${show}</span><em>${note.length ? `(${note.join(', ')})` : ''}</em><b>${l.up ? 'X' : 'C'} ${l.v}</b></div>`;
}
const per = [['Evens', 'Odds'], ['Runs', 'Match-ups'], ['Threes', 'Winds and Dragons', 'Fives', 'Pairs']];
const html = `<style>*{box-sizing:border-box}body{margin:0;background:#fdfbf4;display:flex;width:1008px;height:640px;font-family:"Liberation Sans Narrow","Roboto Condensed",sans-serif;color:#222}.p{width:336px;height:640px;padding:18px 15px 0;border-right:1px solid #d9d2c0}h4{margin:9px 0 3px;font-size:14.500px;color:#7a1f3d;text-align:center;letter-spacing:.04em}.h{display:grid;grid-template-columns:auto 1fr auto;gap:0 6px;align-items:baseline;padding:1.500px 0}.h i{font-style:normal}.h span{font-weight:700;font-size:13.800px;white-space:nowrap}.h b{font-size:12.500px;font-weight:700}.h em{font-style:normal;font-size:8.900px;line-height:1.05}</style>${per.map(ss => `<div class="p">${ss.map(s => `<h4>${s.toUpperCase()}</h4>${lines.filter(l => l.sec === s).map(print).join('')}`).join('')}</div>`).join('')}`;
(async () => {
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d)), exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe }), p = await (await b.newContext({ viewport: { width: 1008, height: 640 }, deviceScaleFactor: 4 })).newPage();
  await p.setContent(html); await p.screenshot({ path: OUT + '.png' }); const pan = await p.$$('.p'); for (let i = 0; i < 3; i++) await pan[i].screenshot({ path: `${OUT}-${i + 1}.png` });
  const over = await p.evaluate(() => [...document.querySelectorAll('.p')].map(e => Math.round(e.scrollHeight))); fs.writeFileSync(OUT + '.txt', Cards.write(lines)); per.forEach((ss, i) => fs.writeFileSync(`${OUT}-${i + 1}.txt`, Cards.write(lines.filter(l => ss.includes(l.sec)))));
  console.log(lines.length, 'hands, panel heights', over.join(' '), 'of 640'); await b.close();
})();
