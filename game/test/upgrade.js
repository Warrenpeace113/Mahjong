// A match started in either earlier version carries on in this one, with its cards.
const { menu } = require('./nav.js');
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const root = '/opt/pw-browsers', dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d));
  const exe = ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome';
  const b = await chromium.launch({ executablePath: exe });
  for (const [file, own] of [['/tmp/v1.html', false], ['/tmp/v2.html', false], ['/tmp/v2.html', true], ['/tmp/v3.html', false], ['/tmp/v3.html', 'custom'], ['/tmp/v4.html', false], ['/tmp/v4.html', 'custom']]) {
    const p = await (await b.newContext({ viewport: { width: 393, height: 760 }, isMobile: true, hasTouch: true })).newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s);
    await p.goto('file://' + file); if (own === 'custom') await p.evaluate(t => { localStorage.setItem('american-mahjong-cards', JSON.stringify({ cards: [{ id: 'card', name: 'National', text: t.split('\n').slice(0, 12).join('\n'), at: 5, sent: 5 }, { id: 'cabc', name: 'Thursday', text: t, at: 9, sent: 0 }], gone: {} })); localStorage.setItem('american-mahjong-1', JSON.stringify({ prefs: { card: 'custom', custom: 'cabc', speed: 'fast' }, stats: { hands: 3 } })); }, fs.readFileSync(__dirname + '/own.txt', 'utf8')); else if (own) await p.evaluate(t => { localStorage.setItem('american-mahjong-card', JSON.stringify({ text: t, at: 123 })); localStorage.setItem('american-mahjong-1', JSON.stringify({ prefs: { card: 'mine', speed: 'fast' }, stats: { hands: 7, wins: 2 } })); }, fs.readFileSync(__dirname + '/own.txt', 'utf8')); await p.reload(); await p.waitForTimeout(250); await p.tap('#bStart'); await p.waitForTimeout(1200); let turns = 0;
    for (let i = 0; i < 700 && turns < 3; i++) { const t = await p.textContent('#acts'); if (/Let it go|Stop here/.test(t)) await press('#acts .btn'); else if (/tile|Pass|trade|Trade/.test(t) && await press('#bHint')) { if (/a tile/.test(t)) turns++; await press('#acts .btn:not(.soft)'); } await p.waitForTimeout(60); }
    for (let i = 0; i < 300 && !/Pick a tile/.test(await p.textContent('#acts')); i++) { if (/Let it go/.test(await p.textContent('#acts'))) await press('#acts .btn'); await p.waitForTimeout(60); }
    const snap = () => p.evaluate(() => { const g = JSON.parse(localStorage.getItem('american-mahjong-1')).g; return JSON.stringify([g.hands, g.wall, g.discards, g.melds, g.scores, g.turn]); }), a = await snap();
    await p.goto('file://' + path.resolve('dist/index.html')); await menu(p); assert(/Back to your match/.test(await p.textContent('#bGoOn'))); await p.evaluate(() => document.querySelector('#bGoOn').click()); await p.waitForFunction(() => document.querySelector('#home').hidden); await p.waitForTimeout(300); assert.strictEqual(await snap(), a);
    const now = await p.evaluate(() => ({ n: Mahj.CARD.length, card: JSON.parse(localStorage.getItem('american-mahjong-1')).prefs.card, lib: (JSON.parse(localStorage.getItem('american-mahjong-cards') || '{"cards":[]}')).cards.map(c => c.name + ' ' + Library.lines(c.id).length) }));
    if (own === 'custom') { assert.strictEqual(now.card, 'custom'); assert.strictEqual(now.n, 28); assert.strictEqual(now.lib.length, 2); } else if (own) { assert.strictEqual(now.card, 'national'); assert.strictEqual(now.n, 28); assert.deepStrictEqual(now.lib, ['National 28']); } else assert.strictEqual(now.n, 44);
    await press('#bHint'); await press('#acts .btn:not(.soft)'); await p.waitForTimeout(500); assert.notStrictEqual(await snap(), a);
    console.log(path.basename(file), own ? own === 'custom' ? 'with a custom card' : 'with a card of your own' : 'House card', '-> carries on,', JSON.stringify(now), errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await p.close();
  }
  // left at every kind of moment, as the last version saved it
  const old = (() => { const src = ['card.js', 'engine.js'].map(f => fs.readFileSync('/tmp/src-v4/' + f, 'utf8')).join('\n'), m = { exports: {} }; new Function('module', src)(m); return m.exports; })(), at = {};
  for (let seed = 1; seed < 1500 && Object.keys(at).length < 16; seed++) {
    const s = old.create({ seed, level: 'normal' }), keep = k => { if (!at[k]) at[k] = JSON.stringify(s); };
    for (let i = 0; i < 1500; i++) {
      if (s.phase === 'over') { keep(s.result.type === 'wall' ? 'the wall ran out' : s.result.p === 0 ? 'you won' : 'someone won'); break; }
      if (s.phase === 'pass') keep('pass ' + (s.pass.n + 1)); if (s.phase === 'play' && s.step === 'draw') keep('about to draw');
      const e = old.step(s); if (e) { if (e.type === 'discard') keep('a tile was thrown'); continue; }
      if (s.phase === 'pass') old.passTiles(s, old.choosePass(s, 0, 3)); else if (s.phase === 'vote') { keep('vote'); old.vote(s, seed % 2 > 0); }
      else if (s.phase === 'courtesy') { if (s.pass.max) keep('courtesy'); old.courtesy(s, []); } else if (s.phase === 'claim') { keep(s.ask.win ? 'stopped for your last tile' : 'stopped for a call'); old.claims(s, seed % 2 || !s.ask.win ? { type: 'pass' } : { type: 'mahj' }); }
      else { keep('your turn'); const t = old.findWin(s.hands[0], s.melds[0]); if (t >= 0) old.win(s, 0, t, -1); else old.discard(s, 0, old.chooseDiscard(s, 0)); }
    }
  }
  const p = await (await b.newContext({ viewport: { width: 393, height: 760 }, isMobile: true, hasTouch: true })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1]));
  const press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s), now = () => p.evaluate(() => { const s = JSON.parse(localStorage['american-mahjong-1']); return { g: s.g, stats: s.stats, acts: document.querySelector('#acts').textContent, msg: document.querySelector('#msg').textContent, end: document.querySelector('#dEnd').open }; });
  for (const [k, text] of Object.entries(at)) for (const seen of /won|wall/.test(k) ? [false, true] : [false]) {
    const g = JSON.parse(text); if (seen) { g.result.shown = g.result.counted = true; g.result.first = false; } else if (g.result) g.result.counted = true;
    await p.goto('file://' + path.resolve('dist/index.html')); await p.evaluate(s => localStorage.setItem('american-mahjong-1', s), JSON.stringify({ g, order: g.hands[0], sortBy: 'suit', when: Date.now(), prefs: { speed: 'fast', sound: false, coach: true, askAll: false }, stats: { hands: 9, wins: 3, won: {} } })); await p.reload(); await p.waitForTimeout(g.phase === 'over' ? 700 : 250);
    let t = await now(); if (g.phase === 'over') { assert.strictEqual(t.end, !seen, k); assert.strictEqual(t.stats.hands, 9, 'not counted twice'); if (seen) assert(/Next hand/.test(t.acts)); await press(seen ? '#acts .btn:nth-child(2)' : '#bNext'); await p.waitForTimeout(500); t = await now(); assert.strictEqual(t.g.no, g.no + 1); console.log('ok  left when', k + (seen ? ', results seen' : ', results not seen')); continue; }
    assert.deepStrictEqual(t.g.hands.map(h => h.length), g.hands.map(h => h.length)); let moved = false;
    for (let i = 0; i < 200 && !moved; i++) { t = await now(); moved = t.g.phase !== g.phase || t.g.pass.n !== g.pass.n || t.g.discards.length !== g.discards.length || t.g.phase === 'play' && t.g.step !== g.step; if (moved) break; if (/Stop here/.test(t.acts)) await press('#acts .btn'); else if (await press('#bHint')) await press('#acts .btn:not(.soft)'); await p.waitForTimeout(50); }
    assert(moved, 'stuck: ' + k + ' ' + t.acts); console.log('ok  left at:', k);
  }
  console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
