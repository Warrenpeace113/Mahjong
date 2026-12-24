// Plays the published page by touch. node test/play.js W H outPrefix [seed] [hands] [shots every nth move]
const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const [, , W, H, out, seed = 1, hands = 1, every = 0] = process.argv, sc = +process.env.SC || 1.6;
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: sc, hasTouch: true, isMobile: +W < 700 }), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  await p.addInitScript(s => { let r = s * 7919 + 13; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }, +seed);
  if (process.env.RUSH) await p.addInitScript(k => { const o = window.setTimeout; window.setTimeout = (f, ms, ...a) => o(f, ms * k, ...a); }, +process.env.RUSH);
  await p.goto('file://' + path.resolve('dist/index.html')); await p.waitForTimeout(300);
  if (process.env.PREFS) await p.evaluate(s => { localStorage.setItem('american-mahjong-1', JSON.stringify({ prefs: JSON.parse(s), stats: {} })); location.reload(); }, process.env.PREFS), await p.waitForTimeout(400);
  if (process.env.OWN) await p.evaluate(s => { localStorage.setItem('american-mahjong-cards', JSON.stringify({ cards: [{ id: 'card', name: 'National', text: s, at: 1 }, { id: 'c1', name: 'Mine', text: s, at: 1 }] })); location.reload(); }, fs.readFileSync(process.env.OWN, 'utf8')), await p.waitForTimeout(400);
  let n = 0; const shot = async name => { await p.screenshot({ path: `${out}-${String(n++).padStart(2, '0')}-${name}.png` }); };
  const press = sel => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, sel).catch(() => false);
  await start(p); await p.waitForTimeout(1200); await shot('deal');
  const read = () => p.evaluate(() => ({ btn: [...document.querySelectorAll('#acts .btn')].map(b => [b.getAttribute('aria-label') || b.textContent, b.disabled]), msg: document.querySelector('#msg').textContent, end: document.querySelector('#dEnd').open, title: (document.querySelector('#rTitle') || {}).textContent, sign: getComputedStyle(document.querySelector('#sign')).display !== 'none' }));
  let done = 0, moves = 0, stuck = 0; const seen = {}, ends = {}, few = (k, n = 2) => (seen[k] = (seen[k] || 0) + 1) <= n;
  while (done < +hands) {
    const st = await read();
    if (st.end) { await p.waitForTimeout(450); ends[st.title] = (ends[st.title] || 0) + 1; if (ends[st.title] === 1) await shot('end' + st.title.replace(/\W+/g, '')); done++; if (done < +hands) { await press('#bNext'); await p.waitForTimeout(500); } stuck = 0; continue; }
    const names = st.btn.map(x => x[0]).join('|');
    if (!st.btn.length || /Results/.test(names)) { await p.waitForTimeout(40); if (++stuck > 600) { errs.push('stuck: ' + st.msg); break; } continue; }
    stuck = 0;
    if (/Mahjong/.test(names)) { if (few('win')) await shot('win'); await press('#acts .btn.mahj'); await p.waitForTimeout(700); if (seen.win < 2) await shot('won'); continue; }
    if (/Uhh/.test(names)) { errs.push('stuck confirming'); break; }
    if (/Let it go/.test(names) || /Draw a tile/.test(names) && await p.evaluate(() => document.querySelector('#call').className === 'wait')) { await press('#bHint'); const m = /set of (\d)/.exec(await p.textContent('#toast')); if (few('claim')) { await p.waitForTimeout(250); await shot('claim'); }
      if (!m) { await press('#acts .btn'); continue; } await press('#call'); await p.waitForTimeout(60); if (few('confirm')) { await p.waitForTimeout(200); await shot('confirm'); } await press(`#acts .btn[aria-label="Take it for a set of ${m[1]}"]`); if (few('called')) { await p.waitForTimeout(450); await shot('called'); } continue; }
    if (/joker/.test(names)) { if (few('joker')) { await p.waitForTimeout(400); await shot('joker'); } await press('.t.hot'); if (seen.joker < 3) { await p.waitForTimeout(450); await shot('traded'); } continue; }
    if (/Stop here/.test(names)) { await press(Math.random() < .5 ? '#acts .btn:nth-child(2)' : '#acts .btn'); await p.waitForTimeout(100); continue; }
    if (await press('#bHint')) { const k = st.sign ? 'pass' : 'act'; if (few(k, k === 'pass' ? 3 : 1)) { await p.waitForTimeout(350); await shot(k); } if (await press('#acts .btn:not(.soft)')) { moves++; if (/Joker/.test((await read()).btn.join())) await press('#acts .btn:not(.soft)'); } if (+every && !st.sign && moves % +every === 0) { await p.waitForTimeout(420); await shot('mid'); } }
    await p.waitForTimeout(30);
  }
  const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log(`seed ${seed}: hands ${done}, moves ${moves}`, JSON.stringify(ends), JSON.stringify(seen), wide ? 'SIDEWAYS SCROLL' : '', errs.length ? '\nERRORS\n' + [...new Set(errs)].join('\n') : 'no errors');
  await b.close();
})();
