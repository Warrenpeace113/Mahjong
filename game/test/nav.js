// The way through the menus, for the other checks
const at = p => p.evaluate(() => { const e = document.querySelector('.page:not([hidden])'); return document.querySelector('#home').hidden ? 'table' : e ? e.id.slice(2) : ''; });
const calm = p => p.waitForFunction(() => document.querySelector('#flip').hidden && (document.querySelector('#home').hidden || document.querySelectorAll('.page:not([hidden])').length === 1), null, { timeout: 9000 });
const click = (p, s) => p.evaluate(s => document.querySelector(s).click(), s);
/* From the title screen, or any menu, to this one */
async function menu(p, id = 'main') {
  await p.waitForFunction(() => !document.querySelector('#home').hidden && document.querySelector('.page:not([hidden])'), null, { timeout: 9000 }); await calm(p);
  if (await at(p) === 'title') { await click(p, '#bPlay'); await p.waitForFunction(() => document.querySelector('#p-title').hidden, null, { timeout: 9000 }); await calm(p); }
  for (let i = 0; i < 6 && ![id, 'main'].includes(await at(p)); i++) { await click(p, '.page:not([hidden]) [data-back]'); await p.waitForTimeout(60); await calm(p); }
  if (await at(p) !== id) { await click(p, `#p-main [data-go="${id}"]`); await p.waitForFunction(id => !document.querySelector('#p-' + id).hidden, id, { timeout: 9000 }); await calm(p); }
}
async function start(p) { await menu(p, 'solo'); await click(p, '#bStart'); await p.waitForFunction(() => document.querySelector('#home').hidden, null, { timeout: 9000 }); await calm(p); }
/* Settings or Customize, out of a match, and back to it */
async function over(p, id) { if (!await p.evaluate(() => document.querySelector('#dMenu').open)) await click(p, '#bMenu'); await click(p, `#menu [data-over=${id}]`); await p.waitForFunction(id => !document.querySelector('#p-' + id).hidden, id, { timeout: 9000 }); await calm(p); }
async function back(p) { await click(p, '.page:not([hidden]) [data-back]'); await p.waitForFunction(() => document.querySelector('#dMenu').open, null, { timeout: 9000 }); await click(p, '#menu [data-close]'); await p.waitForTimeout(80); }
module.exports = { at, menu, start, over, back, click, calm };
