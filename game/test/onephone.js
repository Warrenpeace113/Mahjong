// One phone, passed around: whole hands for two people with two computer players, two alone, three and four.
// node test/onephone.js W H outPrefix [seed]
const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const [, , W = 393, H = 760, out = '/tmp/op', seed = 1] = process.argv, root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), errs = []; let r = seed * 7919 + 1; const rand = k => (r = (r * 1103515245 + 12345) & 0x7fffffff, (r >> 8) % k);
  const GAMES = [['two', ['Ana', 'Bob'], 4], ['duel', ['Ana', 'Bob'], 2], ['three', ['Ana', '', 'Christopherson'], 3], ['four', ['Ana', 'Bob', 'Cy', 'Di'], 4], ['mixed', ['Ana', 'Bob'], 3]].filter(x => !process.env.ONLY || process.env.ONLY === x[0]);
  for (const [game, names, seats] of GAMES) {
    const c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: +W < 700, deviceScaleFactor: 1.5 }), p = await c.newPage(); p.on('pageerror', e => errs.push(game + ': ' + e.message + (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
    await p.addInitScript(s => { let r = s; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const o = window.setTimeout; window.setTimeout = (f, ms, ...a) => o(f, (ms || 0) * (window.rush || 1), ...a); }, +seed * 31 + names.length);
    await p.goto('file://' + path.resolve('dist/index.html')); await p.evaluate(() => localStorage.setItem('american-mahjong-1', JSON.stringify({ prefs: { speed: 'fast', sound: false, calm: true }, stats: { hands: 4 } }))); await p.reload(); await p.waitForTimeout(250);
    const seen = {}, few = (k, n = 1) => (seen[k] = (seen[k] || 0) + 1) <= n, shot = n => p.screenshot({ path: `${out}-${game}-${n}.png` }), full = names.map((n, i) => n || `Player ${i + 1}`);
    await menu(p, 'multi'); await p.waitForTimeout(250); assert(await p.isVisible('#fkMe')); if (game === 'two') await shot('names0'); await p.evaluate(n => document.querySelector('#m-mseats-' + n).click(), seats); await p.waitForTimeout(100);
    for (let i = 2; i < names.length; i++) { await p.tap('[data-tb=more]'); await p.waitForTimeout(60); }
    for (let i = 0; i < names.length; i++) if (names[i]) await p.fill(i ? '#fk' + i : '#fkMe', names[i]); await p.waitForTimeout(100); await shot('names'); assert(names.length < seats || !await p.locator('[data-tb=more]').count()); assert.strictEqual(await p.isVisible('#gBots'), names.length < seats);
    assert.strictEqual(await p.locator('#m-party-phone').isChecked(), true); await p.tap('[data-tb=phone]'); await p.waitForTimeout(1000);
    const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s);
    const look = () => p.evaluate(() => { const s = JSON.parse(localStorage['american-mahjong-1']), hid = new Set(s.g.hands.flat()); return { g: s.g, me: s.me, folk: s.folk, kind: s.kind, stats: s.stats, acts: [...document.querySelectorAll('#acts .btn')].map(b => b.getAttribute('aria-label') || b.textContent), msg: document.querySelector('#msg').textContent, sign: document.querySelector('#sign').hidden ? '' : document.querySelector('#sign').textContent, slip: document.querySelector('#slip').textContent, call: getComputedStyle(document.querySelector('#call')).display === 'none' ? '' : document.querySelector('#call').className, end: document.querySelector('#dEnd').open, shut: document.querySelector('#app').classList.contains('shut'), hint: getComputedStyle(document.querySelector('#bHint')).display !== 'none',
      faces: [...document.querySelectorAll('.t')].filter(e => hid.has(+e.dataset.id) && !e.classList.contains('back')).map(e => +e.dataset.id), told: [...document.querySelectorAll('.t.back[aria-label]')].length, wide: document.documentElement.scrollWidth > innerWidth }; });
    let done = 0, idle = 0, turns = {}, last = '', i = 0; const holder = {}, want = +process.env.HANDS || 1; await p.evaluate(k => { window.rush = k; }, +process.env.RUSH || .25);
    while (done < want && i++ < 6000) {
      const s = await look(), all = s.acts.join('|'), over = s.g.phase === 'over'; assert.strictEqual(s.kind, 'phone'); assert.deepStrictEqual(s.folk.filter(x => x).slice().sort(), full.slice().sort()); assert(!s.wide);
      if (!over) { // what this screen gives away: nothing while it is covered, and only one person's tiles after that
        if (s.shut) { assert.deepStrictEqual(s.faces, [], 'covered tiles show nothing'); assert.strictEqual(s.told, 0); assert(!s.hint); assert(!/away|Best bet/.test(s.slip)); } else assert(s.faces.every(id => s.g.hands[s.me].includes(id)), 'only the tiles of the one who holds the phone');
      }
      if (s.end) { await p.waitForTimeout(400); await shot('end' + (s.g.result.type === 'wall' ? 'wall' : '')); assert.strictEqual(s.stats.hands, 4, 'one phone keeps no record'); done++; const no = s.g.no; if (done < want) { await press('#bNext'); await p.waitForTimeout(400); assert.strictEqual((await look()).g.no, no + 1); } continue; }
      if (over) { await p.waitForTimeout(40); if (idle++ > 300) throw new Error('no results'); continue; }
      if (!s.acts.length) { await p.waitForTimeout(15); if (idle++ > 1500) throw new Error('stuck: ' + s.msg + ' in ' + s.g.phase); continue; } idle = 0;
      if (s.shut) {
        const me = /^I’m (.*)\. Show my tiles$/.exec(all);
        if (me) { assert.strictEqual(me[1], s.folk[s.me]); if (s.g.phase === 'claim' && s.g.in.length > 2) assert.strictEqual((s.g.ans[s.me] || {}).type, 'hold', 'only someone who called looks at their tiles now'); if (few(early(s) ? 'cover0' : 'cover')) { await p.waitForTimeout(300); await shot(early(s) ? 'cover0' : 'cover'); } await press('#acts .btn'); await p.waitForTimeout(30); const t = await look(); assert(!t.shut); assert(t.faces.length >= 1); turns[me[1]] = (turns[me[1]] || 0) + 1; if (few('open' + (t.g.phase === 'claim' ? 'claim' : early(s) ? '0' : ''))) { await p.waitForTimeout(300); await shot('open' + (t.g.phase === 'claim' ? 'claim' : early(s) ? '0' : '')); } }
        else { // a thrown tile, open to everyone else
          assert(s.acts.every(x => /: call!$/.test(x)), all); assert.strictEqual(s.g.phase, 'claim'); assert(seats > 2); const by = s.folk[s.g.cur.by]; if (s.g.who[s.g.cur.by]) assert(!s.acts.includes(by + ': call!'));
          const key = s.g.no + '.' + s.g.discards.length; if (few('window')) await shot('window'); if (key !== last && rand(3) === 0) { last = key; const n = rand(s.acts.length), who = s.acts[n].replace(': call!', ''); await press(`#acts .btn:nth-child(${n + 1})`); const both = s.acts.length > 1 && rand(2); if (both) { await press('#acts .btn'); few('two at once'); } await p.waitForTimeout(20); { const t = await look(); if (t.g.phase === 'claim' && Object.values(t.g.ans).some(x => x.type === 'hold')) { assert(/called/.test(t.msg) || !t.shut || /^I’m/.test(t.acts.join()), t.msg); few('tapped a name'); } } }
          await p.waitForTimeout(10);
        }
        continue;
      }
      if (/Uhh/.test(all)) { if (few('confirm')) { await p.waitForTimeout(200); await shot('confirm'); } const take = s.acts.find(x => /Take it|Mahjong/.test(x)); if (take && rand(4)) { few('took'); await press(/Mahjong/.test(take) ? '#acts .mahj' : '#acts .btn:not(.soft)'); } else { few('nevermind'); await press('#acts .never'); } await p.waitForTimeout(40); continue; }
      if (/Draw a tile/.test(all)) { assert.strictEqual(game, 'duel'); assert.strictEqual(s.call, 'wait'); assert(/Want it\?/.test(s.msg)); if (rand(3) === 0) { few('called'); await press('#call'); await p.waitForTimeout(40); } else { await press('#acts .btn'); few('drew'); await p.waitForTimeout(60); const t = await look(); if (t.g.phase === 'play') assert(!t.shut, 'the phone stays with whoever draws'); } continue; }
      if (/^Stop here/.test(all)) { few('vote'); await press(rand(2) ? '#acts .btn' : '#acts .btn:nth-child(2)'); await p.waitForTimeout(40); continue; }
      if (/Mahjong!/.test(all)) { await press('#acts .mahj'); await p.waitForTimeout(100); continue; }
      if (/Trade for joker/.test(all)) { few('joker'); await press('.t.hot'); await p.waitForTimeout(60); continue; }
      const sorts = early(s) && rand(6) === 0; if (sorts) { await press('#bSort'); few('sorted'); }
      await press('#bHint'); await press('#acts .btn:not(.soft)'); if (/Joker/.test((await look()).acts.join())) await press('#acts .btn:not(.soft)'); await p.waitForTimeout(25);
      if (s.g.phase === 'play') { const t = await look(); if (t.g.phase === 'claim') assert(t.shut, 'covered as soon as the tile is thrown'); }
    }
    assert.strictEqual(done, want, 'did not finish'); console.log(game.padEnd(6), JSON.stringify(turns), JSON.stringify(seen));
    // reload: covered again, same hand
    if (game === 'two' || game === 'duel') { await press('#bNext'); await p.waitForTimeout(600); const a = await look(); await p.reload(); await p.waitForTimeout(500); const z = await look(); assert(z.shut); assert.deepStrictEqual(z.g.hands, a.g.hands); assert.deepStrictEqual(z.folk, a.folk); assert.deepStrictEqual(z.g.scores, a.g.scores); assert(/^I’m/.test(z.acts[0]));
      await p.tap('#bMenu'); await p.waitForTimeout(300); await p.tap('#bHome'); await p.waitForTimeout(400); assert(/Back to your match/.test(await p.textContent('#bGoOn'))); await shot('left'); await p.tap('#bGoOn'); await p.waitForTimeout(500); const y = await look(); assert(y.shut); assert.deepStrictEqual(y.g.hands, a.g.hands); assert.deepStrictEqual(y.folk, a.folk); assert.strictEqual(y.kind, 'phone'); await p.tap('#bMenu'); await p.waitForTimeout(300); await p.tap('#bQuit'); await p.tap('#bQuit'); await p.waitForTimeout(400); assert(await p.isVisible('#home')); assert(await p.locator('#bGoOn').isHidden()); }
    await c.close();
  }
  function early(s) { return ['pass', 'vote', 'courtesy'].includes(s.g.phase); }
  console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors'); await b.close(); if (errs.length) process.exit(1);
})().catch(e => { console.error('FAILED', e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); process.exit(1); });
