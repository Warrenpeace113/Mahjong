/* ---------- Hands as text ----------
   Hands you add yourself, on the National card or a custom one. They are kept as plain text, one hand per line under [headings]:

     [Runs]
     FF 1111a 2222b 3333c run X 25 | A name if you like

   a b c are the suits. A word after the tiles says how to read the numbers: nothing means
   exactly these, run = any in a row, like = any one number, even / odd / 369 = any one even
   number, odd number, or 3, 6 or 9. # is a number that varies on its own: #any #even #odd
   #369, or #in for one of the numbers already in the hand. www is any one wind, DDD without
   a letter is any one dragon, 0 is soap. X or C, then the points.                          */
const Cards = (() => {
  const RULES = [['fix', 'Exactly these numbers'], ['run', 'Any numbers in a row'], ['like', 'Any one number'], ['even', 'Any one even number'], ['odd', 'Any one odd number'], ['369', '3, 6 or 9']];
  const FREE = [['any', 'Any number'], ['even', 'Any even number'], ['odd', 'Any odd number'], ['369', '3, 6 or 9'], ['in', 'A number already in this hand']];
  const digit = c => /[1-9]/.test(c), num = c => /[1-9#]/.test(c), same = l => ['like', 'even', 'odd', '369'].includes(l.rel);

  /* A pattern as single tiles, {c: symbol, s: suit 0-2 or -1}, and back again */
  const unpack = p => p ? Mahj.parse(p).flatMap(t => [...t.syms].map(c => ({ c, s: num(c) || c === 'D' ? t.suit : -1 }))) : [];
  function pack(cells) {
    const runs = [], toks = [];
    for (const x of cells) { const l = runs[runs.length - 1]; if (l && l.c === x.c && l.s === x.s) l.n++; else runs.push({ c: x.c, s: x.s, n: 1 }); }
    for (const r of runs) { // neighbouring singles print as one group: 2027, NEWS, 246
      const l = toks[toks.length - 1], kind = /[NEWS]/.test(r.c) ? 'wind' : num(r.c) || r.c === '0' ? 'num' : '';
      if (l && l.open && r.n === 1 && kind && l.kind === kind && (kind === 'wind' || r.c === '0' || l.s < 0 || l.s === r.s)) { l.t += r.c; if (r.s >= 0) l.s = r.s; }
      else toks.push({ t: r.c.repeat(r.n), s: r.s, kind, open: r.n === 1 && !!kind });
    }
    return toks.map(t => t.t + (t.s >= 0 ? 'abc'[t.s] : '')).join(' ');
  }

  /* Suits in order of appearance, runs starting at 1, "any one number" written as 1 */
  function neat(l) {
    const cells = unpack(l.p), seen = [], low = Math.min(...cells.filter(x => digit(x.c)).map(x => +x.c), 9);
    for (const x of cells) {
      if (x.s >= 0) { if (!seen.includes(x.s)) seen.push(x.s); x.s = seen.indexOf(x.s); }
      if (digit(x.c)) { if (l.rel === 'run') x.c = String(+x.c - low + 1); else if (same(l)) x.c = '1'; }
    }
    return { ...l, p: pack(cells) };
  }

  /* '' if the hand can be played, or what is wrong with it */
  function problem(l) {
    const cells = unpack(l.p), n = cells.length, nums = new Set(cells.filter(x => digit(x.c)).map(x => x.c));
    if (n !== 14) return `That’s ${n} ${n === 1 ? 'tile' : 'tiles'}. A hand needs 14.`;
    if (same(l) && nums.size > 1) return 'For “any one number”, use the same number all the way through.';
    if (l.rel !== 'fix' && !nums.size) return 'There are no numbers here. Choose “Exactly these numbers”.';
    if (/#/.test(l.p) && l.x === 'in' && !nums.size) return 'There’s no other number for # to copy.';
    if (cells.some(x => num(x.c) && x.s < 0)) return 'Every number needs a suit.';
    if (/(\S)\1{6}/.test(pack(cells))) return 'A set has six tiles at most.';
    if (!(l.v > 0 && l.v < 1000)) return 'Add the points, such as X 25.';
    if (!Mahj.expand(neat(l)).length) return 'No real set of tiles fits this. Check for the same tile used twice.';
    return '';
  }

  function note(l) {
    const cells = unpack(l.p), suits = new Set(cells.map(x => x.s).filter(s => s >= 0)).size, top = Math.max(0, ...cells.filter(x => digit(x.c)).map(x => +x.c)), out = [];
    if (suits) out.push(['', 'One suit.', 'Two suits.', 'Three suits.'][suits]);
    if (l.rel === 'run') out.push(top > 1 ? `Any ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][top]} numbers in a row.` : 'Any one number.');
    else if (same(l)) out.push(RULES.find(r => r[0] === l.rel)[1] + '.');
    if (/#/.test(l.p)) out.push(`# is ${FREE.find(f => f[0] === l.x)[1].replace(/^A/, 'a')}.`);
    if (/w/.test(l.p)) out.push('Dotted N is any one wind.');
    if (cells.some(x => x.c === 'D' && x.s < 0)) out.push('Dotted D is any one dragon.');
    return out.join(' ');
  }

  const lineText = l => `${l.p}${l.rel !== 'fix' ? ' ' + l.rel : ''}${/#/.test(l.p) ? ' #' + l.x : ''} ${l.up ? 'X' : 'C'} ${l.v}${l.name ? ' | ' + l.name : ''}`;
  function write(lines) { let sec = null; return groups(lines).map(l => { const h = l.sec !== sec ? (sec === null ? '' : '\n') + `[${l.sec || 'Hands'}]\n` : ''; sec = l.sec; return h + lineText(l); }).join('\n'); }
  /* Keep each heading's hands together, headings in the order they first appear */
  function groups(lines) { const by = new Map(); lines.forEach(l => { if (!by.has(l.sec)) by.set(l.sec, []); by.get(l.sec).push(l); }); return [...by.values()].flat(); }

  const clean = s => s.replace(/[|\[\]<>\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  /* One line: { line }, or { why } and, when its tiles could be made out, { part } to start fixing from */
  function readLine(raw, sec) {
    const [main, ...rest] = raw.split('|'), l = { p: '', rel: 'fix', x: 'any', up: true, v: 0, sec, name: clean(rest.join(' ')) }, toks = [];
    let pays = false;
    for (let w of main.trim().split(/[\s,+=]+/)) {
      if (!w) continue;
      const low = w.toLowerCase(); let m;
      if ((m = /^([xc])(\d*)$/i.exec(w)) && toks.length) { l.up = m[1].toLowerCase() === 'x'; if (m[2]) l.v = +m[2]; pays = true; continue; }
      if (pays && /^\d+$/.test(w)) { l.v = +w; continue; }
      if (RULES.some(r => r[0] === low)) { l.rel = low; continue; }
      if ((m = /^#(any|even|odd|369|in)$/.exec(low))) { l.x = m[1]; continue; }
      if (/^(f+|n+|e+|s+|news|d+[abc]?)$/.test(w)) w = w.replace(/^[a-z]+?(?=[abc]?$)/, s => s.toUpperCase());
      if (!(m = /^([FNEWSDw0-9#]+)([abc])?$/.exec(w))) return { why: `I can’t read “${w.slice(0, 20)}”.` };
      toks.push(m[1] + (m[2] || (/[1-9#]/.test(m[1]) ? 'a' : '')));
    }
    if (!toks.length) return { why: 'There are no tiles on this line.' };
    l.p = toks.join(' ');
    const why = problem(l); if (why) return { why, part: l };
    return { line: neat({ ...l, p: pack(unpack(l.p)) }) };
  }
  /* Many hands at once. Lines that don't work come back with the reason. */
  function read(text) {
    const lines = [], bad = []; let sec = '';
    for (const raw of String(text || '').split(/\n/)) {
      const t = raw.trim(), h = /^\[(.*)\]$/.exec(t);
      if (!t) continue;
      if (h) { sec = clean(h[1]); continue; }
      const got = readLine(t, sec);
      if (got.line) lines.push(got.line); else bad.push({ text: t, why: got.why, sec });
    }
    return { lines, bad };
  }

  /* What the game plays from */
  function deck(lines, name) {
    const sections = [], count = {};
    return { name: name || 'My card', sections, lines: groups(lines).map(l => {
      let s = sections.indexOf(l.sec || 'Hands'); if (s < 0) s = sections.push(l.sec || 'Hands') - 1;
      count[s] = (count[s] || 0) + 1;
      return { ...l, mine: true, s, name: l.name || `${sections[s]} ${count[s]}`, note: note(l) };
    }) };
  }
  return { RULES, FREE, unpack, pack, neat, problem, note, one: readLine, read, write, deck, clean };
})();
if (typeof module !== 'undefined') module.exports = { Mahj, Cards, HOUSE };
