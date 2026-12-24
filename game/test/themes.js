const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe });
  for (const [i, t] of ['turquoise', 'midnight', 'walnut', 'evergreen', 'plum'].entries()) {
    const c = await b.newContext({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 1.4, colorScheme: i ? 'dark' : 'light' }), p = await c.newPage(); p.on('pageerror', e => console.log('ERROR', e.message));
    await p.addInitScript(s => { let r = s; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const o = window.setTimeout; window.setTimeout = (f, ms, ...a) => o(f, ms * .1, ...a); }, 71 + i * 9);
    await p.goto('file://' + path.resolve('dist/index.html')); await p.evaluate(s => localStorage.setItem('american-mahjong-1', s), JSON.stringify({ prefs: { table: t, big: i === 1, coach: i !== 2, sound: false, level: 'normal' }, stats: {} })); await p.reload(); await p.waitForTimeout(300);
    const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s);
    await start(p); await p.waitForTimeout(500); let turns = 0;
    for (let k = 0; k < 900 && turns < 9; k++) { const x = await p.textContent('#acts'); if (/Results/.test(x)) break; if (/Let it go/.test(x)) { if (turns > 6) break; await press('#acts .btn'); } else if (/joker/.test(x)) await press('.t.hot'); else if (/Stop here/.test(x)) await press('#acts .btn:nth-child(2)'); else if (/Pick|Pass|Trade|trade|Throw/.test(x) && await press('#bHint')) { if (/tile$/.test(x)) turns++; await press('#acts .btn:not(.soft)'); } await p.waitForTimeout(40); }
    await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/th${i}.png` });
    if (i === 0) { await press('#mat'); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/th-pile.png' }); }
    await c.close();
  }
  console.log("no errors"); await b.close();
})();
