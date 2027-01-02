/* ---------- The shop ----------
   Tile sets and mats that are sold. Each one is bought once and belongs to the profile from then on, on every device. To sell
   another one, add a line to GOODS, and its drawing in src/sets or its colors in MATS. In Google Play and the App Store it needs
   a product with the same id, and that is where its price is set: cost is only what the test version shows.                  */
const MATS = {
  onyx: { name: 'Onyx and gold', says: 'Black felt with fans in gold thread.', table: '#26262f', deep: '#16161d', well: '#0d0d12', teal: '#f0cd78', size: 52, weave: (L, c = '#d9b25f') => [[26, 52], [0, 26], [52, 26]].map(([x, y]) => [24, 18, 12, 6].map((r, i) => L(`M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}`, c, i ? .8 : 1.3, .34)).join('') + [-60, -30, 0, 30, 60].map(a => { const t = (a - 90) * Math.PI / 180; return L(`M${x} ${y}L${(x + 24 * Math.cos(t)).toFixed(1)} ${(y + 24 * Math.sin(t)).toFixed(1)}`, c, .7, .26); }).join('')).join('') },
  rose: { name: 'Rose garden', says: 'Soft pink with roses woven into it.', table: '#a84468', deep: '#7b2a49', well: '#54192f', teal: '#ffe0b8', size: 76, weave: L => [[19, 19, 1], [57, 57, -1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s} 1)">` + L('M0 2.500C-3 2-3-2 0-2.500 4-3 5 2 2 4-3 6-8 2-6-3-4-8 4-8 7-3 9 3 4 9-2 9-9 9-12 1-9-5-6-12 5-12 10-6', '#ffd3de', 1.5, .42) + L('M9 9c6 1 9 5 10 10-6 0-10-4-10-10zM12 12l4 4M-9 9c-6 1-9 5-10 10 6 0 10-4 10-10zM-12 12l-4 4', '#ffd3de', 1.1, .32) + '</g>').join('') + [[57, 19], [19, 57]].map(([x, y]) => L(`M${x} ${y - 3}v6M${x - 3} ${y}h6`, '#ffd3de', 1.2, .3)).join('') },
  damask: { name: 'Royal damask', says: 'Deep blue, with a pattern fit for a palace.', table: '#26479a', deep: '#193270', well: '#10214c', teal: '#ffd98a', size: 64, weave: L => [[16, 32], [48, 0], [48, 64]].map(([x, y]) => `<g transform="translate(${x} ${y})">` + L('M0-27C7-19 12-13 12-5 12 3 5 6 0 13-5 6-12 3-12-5-12-13-7-19 0-27z', '#a9c2ff', 1.3, .36) + L('M0-17c4 4 6 7 6 11 0 4-3 6-6 9-3-3-6-5-6-9 0-4 2-7 6-11zM0 13v12M0 19c-5 0-8-2-9-6M0 19c5 0 8-2 9-6M0-27v-4', '#a9c2ff', 1.1, .32) + '</g>').join('') },
  jade: { name: 'Jade silk', says: 'Green silk with drifting clouds.', table: '#2b7764', deep: '#1a5345', well: '#10382e', teal: '#ffdf9a', size: 84, weave: L => [[21, 25, 1], [63, 67, -1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s} 1)">` + L('M-17 8H15a6 6 0 0 0 1-12 9 9 0 0 0-16-4 7 7 0 0 0-12 4 6 6 0 0 0-5 12zM-3 2a4 4 0 1 1 4 4M9 3a3 3 0 1 1 3 2M-12 13h20M-4 17.500h16', '#c9f5e2', 1.3, .36) + '</g>').join('') },
};
const TEST = /*[claude]*/true/*[/claude]*//*[app]*/false/*[/app]*/;
const Shop = (() => {
  const GOODS = [['tiles', 'deco', '$1.99'], ['tiles', 'jade', '$1.99'], ['mat', 'onyx', '$0.99'], ['mat', 'rose', '$0.99'], ['mat', 'damask', '$0.99'], ['mat', 'jade', '$0.99']].map(([kind, of, cost]) => ({ id: kind + '_' + of, kind, of, cost }));
  const KEY = 'american-mahjong-bought'; let have = {}, rev = 0, tell = () => {}; // have: id -> { at, by: which shop it came from, proof }
  try { const h = JSON.parse(Store.get(KEY)); if (h && typeof h === 'object') have = h; } catch { /* nothing bought yet */ }
  const real = x => !!x && typeof x === 'object' && (x.by === 'test') === TEST, item = (kind, of) => GOODS.find(g => g.kind === kind && g.of === of) || null, known = id => GOODS.find(g => g.id === id) || null;
  const keep = () => { rev++; Store.set(KEY, JSON.stringify(have)); tell(); }, owns = id => real(have[id]), give = (id, x) => { if (!known(id) || owns(id)) return false; have[id] = x; return true; };
  /* What the profile has bought on other devices */
  function take(list) { let news = false; for (const [id, x] of Object.entries(list)) if (real(x) && give(id, x)) news = true; if (news) keep(); return news; }
  const clear = () => { have = {}; keep(); };
/*[claude]*/  /* The test version has a shop of its own, where nothing costs anything. Like the real ones it remembers what was bought on this device */
  const TILL = 'american-mahjong-test-shop', till = () => { try { return JSON.parse(Store.get(TILL)) || {}; } catch { return {}; } }, price = id => known(id).cost, on = () => true; let desk = async () => false; // desk: asks whether to pay
  async function buy(id) { if (!await desk(known(id))) return 'no'; await new Promise(r => setTimeout(r, 500)); const t = till(); t[id] = Date.now(); Store.set(TILL, JSON.stringify(t)); give(id, { at: t[id], by: 'test' }); keep(); return 'ok'; }
  async function restore() { let n = 0; for (const [id, at] of Object.entries(till())) if (give(id, { at, by: 'test' })) n++; if (n) keep(); return n; }
/*[/claude]*//*[app]*/  /* Google Play or the App Store: the phone asks them (Phone.goods, buy and restore), and what they say comes back through App.fromShop.
     Without them, as in an app that came from somewhere else, nothing is for sale and nothing is shown that could be. */
  const costs = {}, price = id => costs[id] || '', on = () => Object.keys(costs).length > 0; let waiting = null, back = null;
  const buy = id => new Promise(r => { if (waiting) waiting[1]('no'); waiting = [id, r]; App.shop('buy', id); }), restore = () => new Promise(r => { back = r; App.shop('restore'); setTimeout(() => { if (back === r) { back = null; r(-1); } }, 20000); });
  App.onShop(x => {
    const was = JSON.stringify(costs); if (x.goods) for (const g of x.goods) if (known(g.id) && g.price) costs[g.id] = String(g.price); let n = 0; for (const o of x.owned || []) if (give(o.id, { at: o.at || Date.now(), by: x.by, proof: o.proof })) n++;
    if (n) keep(); else if (was !== JSON.stringify(costs)) tell(); if (back && /^(restored|unreached)$/.test(x.state)) { back(x.state === 'restored' ? n : -1); back = null; } if (waiting && x.id === waiting[0]) { const r = waiting[1]; waiting = null; r({ bought: 'ok', later: 'later', cancelled: 'no' }[x.state] || 'failed'); }
  });
  setTimeout(() => App.shop('goods', JSON.stringify(GOODS.map(g => g.id))), 0);
/*[/app]*/  /* The colors of the mats, and the pattern in them */
  const css = () => Object.entries(MATS).map(([n, m]) => { const line = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.size} ${m.size}" width="${m.size}" height="${m.size}">${m.weave(line)}</svg>`;
    return `[data-table=${n}]{--table:${m.table};--deep:${m.deep};--well:${m.well};--teal:${m.teal};--weave:url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}") 50% 50%/${m.size}px ${m.size}px}`; }).join('\n');
  return { GOODS, item, known, owns, price, on, buy, restore, take, clear, css, mine: () => JSON.parse(JSON.stringify(have)), any: () => GOODS.some(g => owns(g.id)), rev: () => rev, listen: f => { tell = f; }/*[claude]*/, desk: f => { desk = f; }/*[/claude]*/ };
})();
