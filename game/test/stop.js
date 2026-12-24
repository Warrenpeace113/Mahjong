// The two switches: stopping when you can call (off unless you turn it on), and hints.
// Uses real moments from simulated games: a computer player is about to throw the very tile you need.
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), assert = require('assert');
const { M, T } = (() => { const src = ['card.js', 'engine.js', 'table.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n'), m = { exports: {} }; new Function('module', src)(m); return { M: m.exports.Mahj, T: m.exports.Table }; })();
function moments() { // { win, good, bad }: the game just before the throw
  const out = {};
  for (let seed = 1; seed < 4000 && !(out.win && out.good && out.bad); seed++) {
    const s = M.create({ seed, level: 'normal' }); let was = '';
    for (let i = 0; i < 900 && s.phase !== 'over'; i++) {
      if (s.phase === 'play' && s.turn && s.step === 'act') was = JSON.stringify(s);
      const e = T.advance(s);
      if (e && e.type === 'discard') { const a = M.asks(s, 0), k = a && (a.win ? 'win' : a.good ? 'good' : 'bad'); if (k && !out[k] && s.wall.length > 20) { const c = JSON.parse(was); c.level = 'normal'; const again = T.advance(c); if (again.type === 'discard' && again.id === e.id) out[k] = JSON.parse(was); } }
      if (e) continue; const g = T.view(s, 0);
      if (s.phase === 'pass') T.act(s, 0, { a: 'pass', n: g.pass.n, ids: M.choosePass(g, 0, 3) }); else if (s.phase === 'vote') T.act(s, 0, { a: 'vote', yes: false }); else if (s.phase === 'courtesy') T.act(s, 0, { a: 'trade', ids: [] });
      else if (s.phase === 'claim') { const n = M.asks(g, 0) ? M.botCall(g, 0, M.KIND[g.cur.id]) : 0; T.act(s, 0, n ? { a: 'call', n } : { a: 'let' }); } else if (M.findWin(g.hands[0], g.melds[0]) >= 0) break; else T.act(s, 0, { a: 'throw', id: M.chooseDiscard(g, 0) });
    }
  }
  return out;
}
(async () => {
  const [, , W = 393, H = 760, out = '/tmp/st'] = process.argv, root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), errs = [], at = moments(); assert(at.win && at.good && at.bad);
  async function page(g, prefs) {
    const c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: +W < 700, deviceScaleFactor: 1.5 }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1]));
    await p.goto('file://' + path.resolve('dist/index.html')); await p.evaluate(s => { localStorage.setItem('american-mahjong-1', s); }, JSON.stringify({ g, order: [], sortBy: 'suit', prefs: { sound: false, ...prefs }, stats: {} })); await p.reload();
    p.look = () => p.evaluate(() => ({ g: JSON.parse(localStorage['american-mahjong-1']).g, call: document.querySelector('#call').className, msg: document.querySelector('#msg').textContent, acts: [...document.querySelectorAll('#acts .btn')].map(b => b.textContent), hint: getComputedStyle(document.querySelector('#bHint')).display !== 'none' }));
    p.thrown = async n => { for (let i = 0; i < 300; i++) { const s = await p.look(); if (s.g.phase === 'claim' && s.g.discards.length > n) return s; await p.waitForTimeout(20); } throw new Error('nobody threw anything'); }; p.done = () => c.close(); return p;
  }
  for (const k of ['win', 'good', 'bad']) for (const [name, prefs] of [['off', {}], ['on', { stop: true }], ['on, for every legal call', { stop: true, askAll: true }]]) {
    const p = await page(at[k], prefs), n = at[k].discards.length, s = await p.thrown(n), stops = !!prefs.stop && (k !== 'bad' || !!prefs.askAll); await p.waitForTimeout(700); let t = await p.look();
    if (stops) { assert.strictEqual(t.call, 'wait'); assert(/Want it\?|your last tile/.test(t.msg), t.msg); assert.strictEqual(/Mahjong!/.test(t.acts.join()), k === 'win'); await p.waitForTimeout(3000); t = await p.look(); assert.strictEqual(t.g.discards.length, n + 1); assert.strictEqual(t.g.phase, 'claim', 'it waits as long as you like'); if (k === 'win' && name === 'on') await p.screenshot({ path: out + '-stopped.png' }); }
    else { assert.strictEqual(t.call, 'open'); assert(!t.acts.length); assert(!/your|Want/.test(t.msg), 'and says nothing about it: ' + t.msg); await p.waitForTimeout(1700); t = await p.look(); assert(t.g.phase !== 'claim' || t.g.discards.length > n + 1, 'the game moved on'); }
    console.log(`ok  ${k === 'win' ? 'your last tile' : k === 'good' ? 'a call that helps' : 'a call that doesn’t help'}, stopping ${name}: ${stops ? 'the game waits' : 'the game goes on'}`); await p.done();
  }
  { // switched off in the menu while the game is stopped, and on again
    const p = await page(at.good, { stop: true }), n = at.good.discards.length; await p.thrown(n); await p.waitForTimeout(600); assert.strictEqual((await p.look()).call, 'wait');
    await p.tap('#bMenu'); await p.waitForTimeout(350); assert(await p.isVisible('#f-askAll')); await p.screenshot({ path: out + '-menu.png' }); await p.tap('#f-stop'); await p.waitForTimeout(80); assert.strictEqual(await p.locator('#f-askAll').count(), 0); assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'f-stop');
    await p.tap('#dMenu [data-close]'); await p.waitForTimeout(150); assert.strictEqual((await p.look()).call, 'open'); await p.waitForTimeout(1900); const t = await p.look(); assert(t.g.phase !== 'claim' || t.g.discards.length > n + 1); console.log('ok  switching it off lets go of the tile on the table, after the usual time'); await p.done();
  }
  { // you can still win on it by pressing Call in time
    const p = await page(at.win, {}), n = at.win.discards.length; await p.thrown(n); await p.tap('#call'); await p.waitForTimeout(150); const t = await p.look(); assert(/Mahjong on/.test(t.msg)); await p.waitForTimeout(2500); assert.strictEqual((await p.look()).g.discards.length, n + 1); await p.tap('#acts .mahj'); await p.waitForTimeout(300); const u = await p.look(); assert.strictEqual(u.g.result.p, 0); console.log('ok  with stopping off, Call still takes your last tile'); await p.done();
  }
  { // hints
    const s = M.create({ seed: 5 }), p = await page(s, { hints: false }); await p.waitForTimeout(500); assert(!(await p.look()).hint); assert(!/Hint/.test(await p.textContent('#stage'))); assert(/away/.test(await p.textContent('#slip')), 'the coach is a switch of its own'); await p.screenshot({ path: out + '-nohints.png' });
    await p.tap('#bMenu'); await p.waitForTimeout(350); await p.tap('#f-hints'); await p.tap('#f-coach'); await p.tap('#dMenu [data-close]'); await p.waitForTimeout(200); assert((await p.look()).hint); assert(/Tap Hint/.test(await p.textContent('#sign'))); assert(!/away/.test(await p.textContent('#slip'))); assert.strictEqual(await p.locator('.t.keep').count(), 0);
    await p.reload(); await p.waitForTimeout(500); assert((await p.look()).hint); assert(!/away/.test(await p.textContent('#slip'))); console.log('ok  Hints and Coach switch separately and are remembered'); await p.done();
  }
  console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors'); await b.close(); if (errs.length) process.exit(1);
})().catch(e => { console.error('FAILED', e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); process.exit(1); });
