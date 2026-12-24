// Drag to arrange, flick to throw, reload mid-hand, keyboard, and speed on a slow phone.
const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), c = await b.newContext({ viewport: { width: 412, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); const cdp = await c.newCDPSession(p);
  await p.addInitScript(() => { let r = 4242; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; });
  await p.goto('file://' + path.resolve('dist/index.html')); await p.waitForTimeout(300); await start(p); await p.waitForTimeout(1200);
  const rack = () => p.evaluate(() => [...document.querySelectorAll('.t.mine')].map(e => ({ n: e.getAttribute('aria-label').split(',')[0], id: +e.dataset.id, r: e.getBoundingClientRect() })).map(o => ({ n: o.n, id: o.id, x: o.r.x + o.r.width / 2, y: o.r.y + o.r.height / 2 })).sort((a, b) => a.y - b.y > 20 ? 1 : b.y - a.y > 20 ? -1 : a.x - b.x));
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const slide = async (a, to) => { await touch('touchStart', a.x, a.y); for (let i = 1; i <= 8; i++) { await touch('touchMove', a.x + (to.x - a.x) * i / 8, a.y + (to.y - a.y) * i / 8); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(450); };
  let r = await rack(); console.log('before', r.map(t => t.n).join(', '));
  await slide(r[0], r[9]); let q = await rack(); console.log('after ', q.map(t => t.n).join(', '));
  assert.strictEqual(q[9].id, r[0].id, 'the dragged tile landed in slot 10'); assert.strictEqual(q[0].id, r[1].id);
  assert.strictEqual(await p.evaluate(() => document.querySelectorAll('.t.sel').length), 0, 'a drag does not also select');
  // play to the first turn, then flick a tile up
  const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s);
  for (let i = 0; i < 400; i++) { const t = await p.textContent('#acts'); if (/Pick a tile/.test(t)) break; if (/Let it go|Stop here/.test(t)) await press('#acts .btn'); else if (await press('#bHint')) await press('#acts .btn:not(.soft)'); await p.waitForTimeout(80); }
  await p.waitForTimeout(400); r = await rack(); const n0 = r.length, pick = r.find(t => t.n !== 'Joker');
  await slide(pick, { x: 206, y: 330 }); await p.waitForTimeout(150); q = await rack();
  assert.strictEqual(q.length, n0 - 1, 'flicking up throws the tile'); assert(!q.some(t => t.id === pick.id)); console.log('flicked', pick.n);
  // reload in the middle of a hand
  await p.waitForTimeout(200);
  for (let i = 0; i < 200; i++) { if (/Pick a tile|Throw/.test(await p.textContent('#acts'))) break; if (/Let it go/.test(await p.textContent('#acts'))) await press('#acts .btn'); await p.waitForTimeout(80); }
  const snap = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('american-mahjong-1')); return JSON.stringify([s.g.hands, s.g.wall.length, s.g.discards.length, s.g.melds, s.g.phase, s.order]); });
  const a = await snap(); await p.reload(); await p.waitForTimeout(900); const z = await snap();
  assert.strictEqual(a, z, 'the same hand is back after a reload'); assert(await p.evaluate(() => document.querySelector('#home').hidden)); console.log('reload keeps the hand:', await p.textContent('#msg'));
  // keyboard
  await p.focus('.t.mine'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); assert.strictEqual(await p.evaluate(() => document.querySelectorAll('.t.sel').length), 1); console.log('keyboard picks a tile:', await p.textContent('#acts'));
  // speed on a slow phone
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 5 });
  console.log('5x slower CPU, ms:', JSON.stringify(await p.evaluate(() => { const M = Mahj, time = (f, n = 5) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return Math.round((performance.now() - t) / n); };
    const mk = l => { const s = M.create({ seed: 3, level: l }); return s; }, out = {};
    for (const l of ['easy', 'normal', 'hard']) out['pass ' + l] = time(() => { const s = mk(l); M.passTiles(s, M.choosePass(s, 0, 3)); }, 3);
    const s = mk('hard'); s.phase = 'courtesy'; s.pass.max = 0; out.courtesy = time(() => { const c = JSON.parse(JSON.stringify(s)); M.courtesyCount(c, 2); M.courtesy(c, []); }, 3); out.rank = time(() => M.closest(s, 0, true)); out.discard = time(() => M.chooseDiscard(s, 1)); return out; })));
  console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
