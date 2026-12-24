// The Call button in real play: calls that work, calls that can't, "Uhh... Nevermind", pausing, quitting, and the three speeds.
const { menu, start, over, back } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const [, , W = 393, H = 760, out = '/tmp/c'] = process.argv, root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe }), errs = [], seen = {}; const tally = k => { seen[k] = (seen[k] || 0) + 1; return seen[k]; };
  for (const speed of ['fast', 'normal', 'slow']) {
    const c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: +W < 700, deviceScaleFactor: 1.5 }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1]));
    await p.addInitScript(s => { let r = s; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }, { fast: 505, normal: 99, slow: 7 }[speed]);
    await p.goto('file://' + path.resolve('dist/index.html')); await p.evaluate(s => localStorage.setItem('american-mahjong-1', JSON.stringify({ prefs: { speed: s, sound: false, level: 'normal', calm: true, stop: s !== 'normal' }, stats: {} })), speed); await p.reload(); await p.waitForTimeout(250);
    const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s), g = () => p.evaluate(() => JSON.parse(localStorage.getItem('american-mahjong-1')).g);
    const look = () => p.evaluate(() => ({ acts: [...document.querySelectorAll('#acts .btn')].map(b => b.getAttribute('aria-label') || b.textContent), msg: document.querySelector('#msg').textContent, call: document.querySelector('#call').className, off: document.querySelector('#call').disabled, shown: getComputedStyle(document.querySelector('#call')).display !== 'none', bub: document.querySelector('#bub').textContent, end: document.querySelector('#dEnd').open }));
    const shot = n => p.screenshot({ path: `${out}-${n}.png` });
    await start(p); await p.waitForTimeout(900); assert(!(await look()).shown, 'no Call button before play starts');
    const gaps = []; let lastLen = -1, lastAt = 0, turns = 0, last = '', limit = speed === 'normal' ? 90000 : speed === 'fast' ? 50000 : 40000; const t0 = Date.now();
    while (Date.now() - t0 < limit) {
      const s = await look(), names = s.acts.join('|'); if (s.end) { await press('#bNext'); lastLen = -1; await p.waitForTimeout(900); continue; }
      if (/Uhh/.test(names)) throw new Error('left in the confirm step');
      if (/Mahjong!/.test(names) && !/Let it go/.test(names)) { await press('#acts .mahj'); continue; }
      if (/Pick 3|Pass|trade|Trade \d/.test(names) && !s.shown) { await press('#bHint'); await press('#acts .btn:not(.soft)'); await p.waitForTimeout(60); lastLen = -1; continue; }
      if (/joker/.test(names)) { await press('.t.hot'); lastLen = -1; continue; }
      if (/Pick a tile|Throw/.test(names)) { await press('#bHint'); await press('#acts .btn:not(.soft)'); lastLen = -1; turns++; await p.waitForTimeout(50); continue; }
      if (!s.off) {
        const now = await g(); if (!now || !now.cur) { await p.waitForTimeout(15); continue; } const key = now.no + ':' + now.discards.length;
        if (key !== last) { last = key; if (s.call === 'open' && tally(speed + '-window') === 2 && speed !== 'fast') await shot('window-' + speed);
          const roll = tally('tile') % 3;
          if (s.call === 'wait') { assert(speed !== 'normal', 'it must not stop when that is switched off'); tally('game waited'); if (seen['game waited'] === 1) await shot('wait'); }
          if (roll === 0 || s.call === 'wait') {
            await press('#call'); await p.waitForTimeout(90); const t = await look(); assert(/^Uhh... Nevermind/.test(t.acts[0]), t.acts.join('|')); assert.strictEqual(t.call, 'said'); assert(t.off);
            const before = await g(), takes = t.acts.filter(x => /Take it/.test(x)); await p.waitForTimeout(speed === 'fast' ? 1400 : 300); assert.strictEqual((await g()).discards.length, before.discards.length, 'the game waits while you decide');
            if (/Mahjong/.test(t.acts.join())) { tally('mahjong offered'); await shot('mahjong'); await press('#acts .mahj'); await p.waitForTimeout(400); continue; }
            if (!takes.length) { tally('cannot use it'); if (seen['cannot use it'] < 3) await shot('cannot' + seen['cannot use it']); assert(/need two more|No hand on the card/.test(t.msg), t.msg); }
            else if (tally('legal call') < 3 || seen['legal call'] === 6) await shot('confirm' + seen['legal call']);
            if (takes.length && (s.call === 'wait' || seen['legal call'] % 2)) { await press('#acts .btn:not(.soft)'); await p.waitForTimeout(120); const a = await g(); const got = a.melds[0].length > before.melds[0].length; tally(got ? 'took it' : 'someone had priority'); if (got && speed === 'normal') tally('took it without being stopped'); const m = (await look()).msg; if (!got) { console.log('   ', m); assert(/next in turn|beats a call/.test(m), m); } }
            else { await press('#acts .never'); await p.waitForTimeout(250); const u = await look(); tally('nevermind'); assert.strictEqual(u.bub, 'Uhh... Nevermind'); assert(u.off, 'no second call on the same tile'); if (seen.nevermind === 1) await shot('nevermind'); await p.waitForTimeout(1250); if (seen.nevermind === 1) { await shot('quip'); console.log('    they said:', (await look()).bub); } }
            lastLen = -1; continue;
          }
          if (roll === 1 && tally('menu') === 1) { await press('#bMenu'); await p.waitForTimeout(3600); const w = await g(); assert.strictEqual(w.discards.length, now.discards.length, 'the menu pauses the game'); await press('#dMenu [data-close]'); await p.waitForTimeout(120); assert.strictEqual((await look()).call, 'open'); tally('pause ok'); lastLen = -1; continue; }
          // left alone: how long until the next player moves?
          if (s.call === 'open') { const at = Date.now(); for (;;) { await p.waitForTimeout(12); const q = await look(); if (q.off || Date.now() - at > 6000) break; } gaps.push(Date.now() - at); }
        } else if (s.call === 'wait') { await press('#acts .btn'); }
      }
      await p.waitForTimeout(12);
    }
    const mid = gaps.sort((a, b) => a - b)[gaps.length >> 1]; console.log(`${speed}: a thrown tile stays open about ${(mid / 1000).toFixed(2)} s (${gaps.length} timed), ${turns} turns`);
    assert(Math.abs(mid - { fast: 950, normal: 1650, slow: 3300 }[speed]) < 260, 'timing ' + mid);
    if (speed === 'slow') { await press('#bMenu'); await p.waitForTimeout(300); await p.evaluate(() => { document.querySelector('#menu').scrollTop = 9999; }); await p.waitForTimeout(100); await shot('quit'); await p.tap('#bQuit'); await p.waitForTimeout(60); assert.strictEqual(await p.textContent('#bQuit'), 'Tap again to quit'); await p.tap('#bQuit'); await p.waitForTimeout(400); assert(!(await p.evaluate(() => document.querySelector('#home').hidden))); assert.strictEqual(await g(), null); await p.reload(); await p.waitForTimeout(300); assert(!(await p.evaluate(() => document.querySelector('#home').hidden))); await start(p); await p.waitForTimeout(300); assert.deepStrictEqual((await g()).scores, [0, 0, 0, 0]); console.log('quit match: back to the start, and a new match deals fresh'); }
    await c.close();
  }
  console.log(JSON.stringify(seen)); console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors'); await b.close();
})().catch(e => { console.error('FAILED', e.message, (e.stack || '').split('\n').slice(1, 3).join('\n')); process.exit(1); });
