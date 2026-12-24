/* ---------- Pictures of a card ----------
   Finds the printing in a photo, cuts it into close-ups that Claude can see sharply, says how to
   write the hands down (the format in cards.js), and turns the answer into hands. The photo stays
   in memory only until it has been read.                                                      */
const Photo = (() => {
  const SIDE = 1568, AREA = 1.2e6; // a picture bigger than this is shrunk on its way to Claude

  /* The file as something to draw from, whichever way up the phone held it */
  async function open(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return createImageBitmap(file); }
  }
  /* Part of a picture as a canvas. turn = quarter turns clockwise; the box is measured on the turned picture. */
  function cut(pic, turn, box, area = AREA, side = SIDE) {
    const W = turn % 2 ? pic.height : pic.width, H = turn % 2 ? pic.width : pic.height, [x, y, w, h] = box || [0, 0, W, H];
    const s = Math.min(1, side / Math.max(w, h), Math.sqrt(area / (w * h))), c = document.createElement('canvas'), k = c.getContext('2d');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    k.imageSmoothingQuality = 'high'; k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height);
    k.scale(s, s); k.translate(-x, -y);
    if (turn === 1) k.translate(W, 0); if (turn === 2) k.translate(W, H); if (turn === 3) k.translate(0, H);
    k.rotate(turn * Math.PI / 2); k.drawImage(pic, 0, 0);
    return c;
  }

  /* Where the printing is, and whether it stands in columns. Print flips between dark and light every
     few pixels both across and down. Wood grain, checked cloth, folds and shadows only do it one way.
     Returns fractions of the picture: { box: [x, y, w, h], cols: [[x, w], ...] or null } */
  function find(c) {
    const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data, L = new Float32Array(W * H), sum = new Float64Array((W + 1) * (H + 1)), ink = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0, row = 0; x < W; x++) { const i = y * W + x; row += L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row; }
    const R = 6, C = 10, gw = Math.floor(W / C), gh = Math.floor(H / C), across = new Uint16Array(gw * gh), down = new Uint16Array(gw * gh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // darker than the paper around it?
      const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      if (L[y * W + x] < (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)) * .9 - 3) ink[y * W + x] = 1;
    }
    for (let y = 1; y < gh * C; y++) for (let x = 1; x < gw * C; x++) { const i = y * W + x, g = Math.floor(y / C) * gw + Math.floor(x / C); if (ink[i] !== ink[i - 1]) across[g]++; if (ink[i] !== ink[i - W]) down[g]++; }
    const text = across.map((n, i) => n >= 9 && down[i] >= 7 ? 1 : 0), groups = [], seen = new Uint8Array(gw * gh);
    for (let i = 0; i < text.length; i++) if (text[i] && !seen[i]) { // clusters of printed cells, bridging small gaps
      const q = [i], g = { n: 0, x0: gw, y0: gh, x1: 0, y1: 0 }; seen[i] = 1;
      while (q.length) {
        const j = q.pop(), x = j % gw, y = (j - x) / gw; g.n++; g.x0 = Math.min(g.x0, x); g.x1 = Math.max(g.x1, x + 1); g.y0 = Math.min(g.y0, y); g.y1 = Math.max(g.y1, y + 1);
        for (let v = Math.max(0, y - 3); v <= Math.min(gh - 1, y + 3); v++) for (let u = Math.max(0, x - 4); u <= Math.min(gw - 1, x + 4); u++) { const n = v * gw + u; if (text[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
      }
      groups.push(g);
    }
    const all = { box: [0, 0, 1, 1], cols: null }, most = Math.max(0, ...groups.map(g => g.n)), around = l => ({ x0: Math.min(...l.map(g => g.x0)), x1: Math.max(...l.map(g => g.x1)), y0: Math.min(...l.map(g => g.y0)), y1: Math.max(...l.map(g => g.y1)) });
    if (most < 12) return all;
    const core = around(groups.filter(g => g.n >= most * .1)), ex = (core.x1 - core.x0) * .3, ey = (core.y1 - core.y0) * .2; // then what stands close by, like the points at the end of each line
    const { x0, x1, y0, y1 } = around(groups.filter(g => g.n > 1 && g.x0 >= core.x0 - ex && g.x1 <= core.x1 + ex && g.y0 >= core.y0 - ey && g.y1 <= core.y1 + ey).concat(core)), w = x1 - x0, h = y1 - y0;
    if (w * h < gw * gh * .05) return all;
    // how much print stands above each other, tried at a few slants in case the card lies crooked
    let best = null;
    for (let s = -8; s <= 8; s++) {
      const p = new Float32Array(w); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (text[y * gw + x]) { const u = Math.round(x - x0 + s / 80 * (y - (y0 + y1) / 2)); if (u >= 0 && u < w) p[u]++; }
      const v = p.reduce((a, n) => a + n * n, 0); if (!best || v > best.v) best = { v, p, s: s / 80 };
    }
    const { p, s } = best, total = p.reduce((a, n) => a + n, 0), low = Math.max(1, total / w * .15);
    let cols = null;
    for (const k of [3, 4, 2]) { // folded cards have even panels, so look for the empty gutter nearest each fold
      if (w / k / h < .42 || w / k / h > 1.6) continue;
      const at = [0];
      for (let i = 1; i < k; i++) {
        const fold = i * w / k - .5, a = Math.round(fold - .22 * w / k), b = Math.round(fold + .22 * w / k); let near = 1e9, mid = 0;
        for (let u = a; u <= b; u++) if (p[u] <= low) { let e = u; while (e < b && p[e + 1] <= low) e++; const off = Math.max(0, u - fold, fold - e); if (off < near) { near = off; mid = (u + e) / 2 + .5; } u = e; }
        if (mid) at.push(mid); else break;
      }
      if (at.length < k) continue;
      at.push(w); const share = at.slice(1).map((b, i) => p.slice(Math.round(at[i]), Math.round(b)).reduce((a, n) => a + n, 0));
      if (Math.min(...share) < total / k * .45) continue; // a column of points alone is no panel
      const lean = Math.abs(s) * h / 2 + w * .02; cols = share.map((_, i) => { const a = Math.max(0, x0 + at[i] - lean), b = Math.min(gw, x0 + at[i + 1] + lean); return [a / gw, (b - a) / gw]; });
      break;
    }
    const mx = 2 + w * .02, my = 2 + h * .02, l = Math.max(0, x0 - mx), t = Math.max(0, y0 - my);
    return { box: [l / gw, t / gh, Math.min(gw, x1 + mx) / gw - l / gw, Math.min(gh, y1 + my) / gh - t / gh], cols };
  }

  /* The pictures to send for one photo: all of it, then close-ups. Fewer when it is small anyway. */
  function pieces(pic, turn, most) {
    const W = turn % 2 ? pic.height : pic.width, H = turn % 2 ? pic.width : pic.height, whole = cut(pic, turn);
    if (whole.width * 1.05 >= W || most < 3) return { how: 'one', list: [whole] };
    const f = find(cut(pic, turn, null, 1e6, 1100)), [x, y, w, h] = [f.box[0] * W, f.box[1] * H, f.box[2] * W, f.box[3] * H];
    if (f.cols && f.cols.length <= most) { const list = f.cols.map(([a, b]) => cut(pic, turn, [a * W, y, b * W, h])); return { how: 'across', list: list.length < most ? [whole, ...list] : list, all: list.length < most }; }
    const size = n => Math.min(1, SIDE / w, Math.sqrt(AREA / (w * (h / (n - (n - 1) * .14))))); // each strip overlaps the next, so no line is cut in both
    let n = 1; while (n < Math.min(3, most - 1) && size(n) < .95 * size(Math.min(3, most - 1))) n++;
    const sh = h / (n - (n - 1) * .14), list = Array.from({ length: n }, (_, i) => cut(pic, turn, [x, y + i * sh * .86, w, sh]));
    return { how: 'down', list: [whole, ...list], all: true };
  }
  const blobs = list => Promise.all(list.map(c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png')))); // png: jpeg would smear thin colored print

  /* ---------- What Claude is asked ---------- */
  function ask({ how, list, all }) {
    const n = list.length - (all ? 1 : 0), close = n === 1 ? 'a close-up of it' : `close-ups of it, from ${how === 'across' ? 'left to right' : 'top to bottom'}`;
    const seen = list.length === 1 ? 'There is one picture.' : `${all ? `The first picture is the whole photo. The ${n === 1 ? 'second is' : `other ${n} are`} ${close}.` : `The ${n} pictures are ${close.replace(' of it', ' of one photo')}.`} The close-ups overlap a little, so write each hand once, and use whichever picture shows it best.`;
    return `A player took this photo of their own American mahjong card. They want its hands in their private copy of a mahjong game without typing them in. Copy out every hand in the photo, in the format below.

THE PICTURES
${seen} Read each column of the card from top to bottom, and the columns from left to right.

WHAT TO COPY
Write only what is printed in the photo. Never add, complete or correct a hand from memory, even if you know the card. If part of a hand is blurred, hidden or cut off in every picture, start its line with ? and write the part you can read.

HOW TO WRITE A HAND
One line for each hand: the tiles, then a word if its numbers can change, then X or C and the points.

Tiles. Copy the groups as printed, with a space between groups. 1 to 9 are numbers, F is a flower, N E W S are winds, D is a dragon and 0 is soap (the white dragon). Leave out signs like + and =.

Suits. The color of the ink tells the suits apart. Put a letter after every group of numbers and every group of D: a for the first color used in that hand, b for the second, c for the third. Groups in the same color get the same letter, and every line starts again at a. F, N, E, W, S and 0 never get a letter, so ignore their color. If the card marks its suits some other way, such as underlines, go by that.

Numbers. The small print by a hand says whether its numbers can change. After the tiles, write
run if they can be any consecutive numbers
like if it can be any one number, the same all through the hand
even, odd or 369 if it can be any one even number, any one odd number, or any one of 3, 6 and 9
and nothing if the numbers are exactly the ones printed, or if the small print only talks about suits, dragons or winds.

Special groups.
A group of dragons that can be any dragon has no letter: DDD. When the small print says matching or opposite dragons, go by the color as usual.
A group of winds that can be any one wind is written with w: www.
If one group has a number of its own that changes separately from the rest, write # for each of its tiles, with its letter, and add after the tiles #any, #even, #odd or #369, or #in if it has to be one of the other numbers in the hand.
If a hand is printed in two versions with “or”, or its small print gives a choice that these words can’t say, write a line for each version, with the same points. If a hand can’t be put into this format at all, start its line with ? and write it as printed.

Headings. Write each heading of the card on its own line in square brackets, above its hands, in ordinary capitals: [Winds and dragons]. If the photo starts in the middle of a section, start without a heading.

EXAMPLES, made up to show the format
FF, then 111 and 3333 in green, then 222 and 44 in red, “any 4 consecutive numbers”, X 35:
FF 111a 3333a 222b 44b run X 35
NN, 66 in blue, 66 in red, DDDD in blue, SSSS, “any like numbers, any wind for the kong”, concealed, 40 points:
NN 66a 66b DDDDa wwww like C 40
222 in red, 0000 in blue, 7777 in red, FFF, no small print, X 30:
222a 0000 7777a FFF X 30

BEFORE YOU ANSWER
Every hand has exactly 14 tiles. Count the tiles of each line, and look at the picture again if there are more or fewer. Where the small print names a number of suits, check that the numbers use as many letters.

Answer with the lines and nothing else: no introduction, no remarks, no code block. If there is no mahjong card in the photo, answer NONE.`;
  }

  /* The answer, or the part of it that has arrived, as [{ line } or { text, why, part, sec }] */
  function parse(text, sec = '') {
    const out = [];
    for (const raw of String(text || '').split('\n')) {
      const t = raw.replace(/[`*]/g, '').replace(/^\s*(?:[-•–]|\d+[.)])\s+/, '').trim(), h = /^\[(.*)\]$/.exec(t);
      if (h) { sec = Cards.clean(h[1]); continue; }
      const doubt = t.startsWith('?'), hand = t.replace(/^\?\s*/, '');
      if (doubt ? !hand : !/\d/.test(t) || hand.split(/[\s,+=]+/).filter(w => /^[FNEWSDw0-9#]+[abc]?$/.test(w)).length < 2) continue; // a remark, not a hand
      const got = Cards.one(hand, sec);
      out.push(got.line && !doubt ? { line: got.line } : { text: hand.slice(0, 90), why: doubt ? 'Part of this one was hard to read.' : got.why, part: got.line || got.part || null, sec });
    }
    return out;
  }
  return { open, cut, find, pieces, blobs, ask, parse };
})();
