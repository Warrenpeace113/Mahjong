// Opens each sheet in the middle of a hand. node test/look.js W H out seed
const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const [, , W, H, out, seed = 1] = process.argv, root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +process.env.SC || 1.6, hasTouch: true }), p = await c.newPage();
  p.on('pageerror', e => console.log('ERROR', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
  await p.addInitScript(s => { let r = s * 7919 + 13; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }, +seed);
  await p.goto('file://' + path.resolve('dist/index.html')); await p.waitForTimeout(300);
  const shot = n => p.screenshot({ path: `${out}-${n}.png` });
  await shot('title'); await menu(p); await shot('home'); await p.tap('[data-open=dHelp]'); await p.waitForTimeout(350); await shot('help'); await p.evaluate(() => { document.querySelector('#help').scrollTop = 900; }); await p.waitForTimeout(100); await shot('help2'); await p.tap('#dHelp [data-close]');
  await menu(p, 'cards'); await p.tap('[data-view=house]'); await p.waitForTimeout(350); await shot('card0'); await p.tap('#dCard [data-close]');
  await start(p); await p.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) { await p.tap('#bHint'); await p.waitForTimeout(100); if (!i) { await p.waitForTimeout(300); await shot('hint'); } await p.tap('#acts .btn'); await p.waitForTimeout(700); }
  await p.tap('#slip'); await p.waitForTimeout(350); await shot('card1'); await p.tap('#tabs button:nth-child(5)'); await p.waitForTimeout(200); await shot('card2'); await p.tap('.line:nth-of-type(3) > button').catch(() => 0); await p.tap('[data-line="16"] > button'); await p.waitForTimeout(150); await shot('card3'); await p.tap('[data-aim]'); await p.waitForTimeout(400); await shot('aimed');
  await p.tap('#bMenu'); await p.waitForTimeout(350); await shot('menu'); await p.evaluate(() => { document.querySelector('#menu').scrollTop = 9999; }); await shot('menu2'); await over(p, 'set'); await p.waitForTimeout(300); await shot('settings');
  console.log('sideways', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); await b.close();
})();
