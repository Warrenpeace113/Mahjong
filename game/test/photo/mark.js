// Compares a reading with the right answer: node test/photo/mark.js TRUTH.txt READING.txt
const fs = require('fs'), path = require('path');
const { Cards } = (() => { const src = ['card.js', 'engine.js', 'cards.js'].map(f => fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8')).join('\n'), m = { exports: {} }; new Function('module', src)(m); return m.exports; })();
global.Cards = Cards; const Photo = new Function('Cards', fs.readFileSync(path.join(__dirname, '../../src/photo.js'), 'utf8') + '; return Photo;')(Cards);
const truth = Cards.read(fs.readFileSync(process.argv[2], 'utf8')).lines, got = Photo.parse(fs.readFileSync(process.argv[3], 'utf8')), good = got.filter(x => x.line).map(x => x.line), bad = got.filter(x => !x.line);
const id = l => [l.p, l.rel, /#/.test(l.p) ? l.x : '', l.up, l.v].join('|'), T = new Set(truth.map(id)), G = new Set(good.map(id));
console.log(`${truth.length} hands on the card. Read right: ${truth.filter(l => G.has(id(l))).length}. Flagged by the game: ${bad.length}. Wrong and not flagged: ${good.filter(l => !T.has(id(l))).length}. Headings right: ${truth.filter(l => good.some(g => id(g) === id(l) && g.sec.toLowerCase() === l.sec.toLowerCase())).length}`);
for (const l of truth) if (!G.has(id(l))) console.log('  missed ', l.sec, '|', id(l)); for (const l of good) if (!T.has(id(l))) console.log('  wrong  ', l.sec, '|', id(l)); for (const b of bad) console.log('  flagged', b.text, '->', b.why);
