/* ---------- What the sets of tiles are drawn with ----------
   Every file in src/sets adds one set to Sets: its name, its colors (look) and its drawings (draw). A drawing is SVG on a
   60 x 80 tile. Kit.make puts a set's few drawings in the places the Bams and Dots have, so that every set has the same
   36 kinds, every suit its own color, and every tile its number: a hand reads the same way in all of them. */
const Sets = {};
const Kit = (() => {
  const n1 = v => +(+v).toFixed(2), mid = 'text-anchor="middle"', small = mid + ' class="tn"';
  const glyph = (ch, x, y, size, fill) => `<path transform="translate(${x} ${y}) scale(${size / 100})" fill="${fill}" d="${GLYPHS[ch]}"/>`;
  const text = (s, x, y, size, fill, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${s}</text>`;
  /* Shapes: a filled path, a line, a circle, an ellipse, a box */
  const P = (d, f, m = '') => `<path d="${d}" fill="${f}" ${m}/>`;
  const L = (d, c, w = 1.5, m = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${m}/>`;
  const C = (x, y, r, f, m = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}" ${m}/>`;
  const O = (x, y, r, c, w = 1.5) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const E = (x, y, rx, ry, f, a = 0) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}"${a ? ` transform="rotate(${a} ${n1(x)} ${n1(y)})"` : ''}/>`;
  const R = (x, y, w, h, f, r = 0, m = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${f}" ${m}/>`;
  /* A drawing put at x, y: s times as large, turned by a degrees, mirrored if back */
  const at = (x, y, s, body, a = 0, back = false) => `<g transform="translate(${n1(x)} ${n1(y)})${a ? ` rotate(${a})` : ''}${s !== 1 || back ? ` scale(${back ? n1(-s) + ' ' : ''}${n1(s)})` : ''}">${body}</g>`;
  /* n copies around 0, 0 */
  const around = (n, body, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${n1(360 / n * i + off)})">${typeof body === 'function' ? body(i) : body}</g>`).join('');
  const poly = (n, r, k, a = 0) => Array.from({ length: n * 2 }, (_, i) => { const t = Math.PI * i / n - Math.PI / 2 + a * Math.PI / 180, q = i % 2 ? r * k : r; return (i ? 'L' : 'M') + n1(Math.cos(t) * q) + ' ' + n1(Math.sin(t) * q); }).join('') + 'z';
  const star = (x, y, r, f, n = 5, k = .45, a = 0) => `<path transform="translate(${n1(x)} ${n1(y)})" d="${poly(n, r, k, a)}" fill="${f}" stroke="${f}" stroke-width="${n1(r * .14)}" stroke-linejoin="round"/>`;
  const spark = (x, y, r, f) => `<path transform="translate(${n1(x)} ${n1(y)}) scale(${n1(r)})" d="M0-1C.12-.25.25-.12 1 0 .25.12.12.25 0 1-.12.25-.25.12-1 0-.25-.12-.12-.25 0-1z" fill="${f}"/>`;
  const heart = (x, y, r, f, a = 0) => `<path transform="translate(${n1(x)} ${n1(y)}) rotate(${a}) scale(${n1(r)})" d="M0 .95C-.55.5-1.05.1-1.05-.38-1.05-.75-.78-.95-.5-.95-.27-.95-.09-.82 0-.6.09-.82.27-.95.5-.95.78-.95 1.050-.75 1.050-.38 1.050.1.55.5 0 .95z" fill="${f}"/>`;
  /* A leaf from 0, 0 up: l long, w wide */
  const leaf = (l, w, f, vein) => `<path d="M0 0C${n1(-w * .75)} ${n1(-l * .28)} ${n1(-w * .7)} ${n1(-l * .68)} 0 ${n1(-l)} ${n1(w * .7)} ${n1(-l * .68)} ${n1(w * .75)} ${n1(-l * .28)} 0 0z" fill="${f}"/>` + (vein ? `<path d="M0 ${n1(-l * .1)}V${n1(-l * .74)}" stroke="${vein}" stroke-width="${n1(Math.max(.7, w * .13))}" stroke-linecap="round"/>` : '');
  /* n petals around 0, 0: r out, w wide; point: how sharp (0 round, 1 pointed) */
  const petals = (n, r, w, f, point = 0, off = 0, from = 0) => around(n, `<path d="M0 ${n1(-from)}C${n1(-w)} ${n1(-from - (r - from) * .3)} ${n1(-w * (1 - point * .55))} ${n1(-r * (1 - point * .22))} 0 ${n1(-r)} ${n1(w * (1 - point * .55))} ${n1(-r * (1 - point * .22))} ${n1(w)} ${n1(-from - (r - from) * .3)} 0 ${n1(-from)}z" fill="${f}"/>`, off);
  /* A letter with a rim around it */
  const letter = (l, x, y, size, fill, rim, w = 3) => (rim ? `<text x="${x}" y="${y}" font-size="${size}" ${mid} fill="${rim}" stroke="${rim}" stroke-width="${w}" stroke-linejoin="round">${l}</text>` : '') + text(l, x, y, size, fill, mid);
  /* The joker's cap with three points: the colors of its four parts, three bells (left, right, top), its band */
  const jester = (l, a, b, r, bells, band, more = '') => P('M13 50C6 44 1 33 7 21c5 6 11 9 16 9z', l) + P('M47 50c7-6 12-17 6-29-5 6-11 9-16 9z', r) + P('M11 50C14 32 22 20 30 11c8 9 16 21 19 39z', a) + P('M30 11c8 9 16 21 19 39H30z', b) + more + at(7, 19.5, 1, bells[0]) + at(53, 19.5, 1, bells[1]) + at(30, 9.5, 1.1, bells[2]) + band;
  /* A picture for the back of a tile, as a CSS background */
  const back = (color, body) => body.length ? `linear-gradient(${color},${color})` : `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80" preserveAspectRatio="none">${body}</svg>`).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%2F/g, '/').replace(/%3A/g, ':').replace(/%2C/g, ',')}") 0 0/100% 100% ${color}`;

  /* Where they go: x, y, height or radius, and which suit's color. s.bams and s.dots change some of the pictures. */
  const BAMS = [null,
    [[19.5, 48, 48, 0], [43, 48, 48, 2]],
    [[31, 31, 27, 2], [17, 62, 27, 0], [45, 62, 27, 0]],
    [[19, 35.5, 26, 2], [45, 35.5, 26, 0], [19, 63.5, 26, 0], [45, 63.5, 26, 2]],
    [[14, 38, 23.5, 0], [48, 38, 23.5, 2], [31, 51, 25, 1], [14, 65, 23.5, 2], [48, 65, 23.5, 0]],
    [0, 1].flatMap(r => [0, 1, 2].map(i => [14 + i * 16.5, 37 + r * 27.5, 24.5, r * 2])),
    [[31, 23, 19, 1], ...[0, 1].flatMap(r => [0, 1, 2].map(i => [14 + i * 16.5, 45 + r * 21.7, 19.5, i % 2 * 2]))],
    [0, 1].flatMap(r => [0, 1, 2, 3].map(i => [11 + i * 12.7, 37.5 + r * 26.5, 23.5, r * 2])),
    [0, 1, 2].flatMap(r => [0, 1, 2].map(i => [14 + i * 16.5, 31 + r * 18.6, 16.8, [1, 2, 0][i]])),
  ];
  const DOTS = [null,
    [[31, 33, 11, 0], [31, 62, 11, 2]],
    [[17, 34, 9, 2], [31.5, 50, 9, 1], [46, 66, 9, 0]],
    [[18, 36, 9.8, 2], [44, 36, 9.8, 0], [18, 63.5, 9.8, 0], [44, 63.5, 9.8, 2]],
    [[14.5, 35, 8.3, 2], [47, 35, 8.3, 0], [30.7, 50.5, 8.3, 1], [14.5, 66, 8.3, 0], [47, 66, 8.3, 2]],
    [0, 1, 2].flatMap(r => [0, 1].map(i => [18 + i * 26, 31.5 + r * 18.4, 8.1, r ? 1 : 0])),
    [[28.5, 13.5, 6.3, 0], [39, 24.3, 6.3, 0], [49.5, 35, 6.3, 0], [18, 50, 7.4, 1], [39.5, 50, 7.4, 1], [18, 67.5, 7.4, 1], [39.5, 67.5, 7.4, 1]],
    [0, 1, 2, 3].flatMap(r => [0, 1].map(i => [22.5 + i * 23, 26.8 + r * 14.8, 6.5, 2])),
    [0, 1, 2].flatMap(r => [0, 1, 2].map(i => [13 + i * 17.6, 32 + r * 17.9, 7.5, r])),
  ];
  const WIDE = [0, 23.5, 28, 26, 23, 16.2, 16.2, 12.6, 16.2, 14.6]; // the room from one Bam to the next: s.wide, how wide the set's Bam is when it's 24 high, keeps them apart
  const NUM = '一二三四五六七八九', WCH = '北東西南', LET = 'NEWS';
  /* Each face is only put together when it's asked for: the menu shows four of every set, and only one set is in play */
  function make(s) {
    const { ink, suits } = s, index = (t, c) => text(t, 5, 19.5, 20, c), full = [], mini = [], big = (t, c) => text(t, 30, 41, 46, c, mid), put = (l, get) => Object.defineProperty(l, l.length, { get, enumerable: true, configurable: true });
    const bam = (x, y, h, c, i, n = 5) => at(x, y, Math.min(h / 24, WIDE[n] / (s.wide || 1)), s.bam(suits[c], c, i)), dot = (x, y, r, c, i) => at(x, y, r / 10, s.dot(suits[c], c, i));
    const wind = s.wind || ((l, x, y, z) => letter(l, x, y, z, ink)), crak = s.crak;
    for (let i = 0; i < 9; i++) put(full, () => (i ? (s.bams || {})[i + 1] || BAMS[i].map((b, j) => bam(...b, j, i)).join('') : s.bird) + index(i + 1, suits[0]));
    for (let i = 0; i < 9; i++) put(full, () => (s.craks ? s.craks(i, NUM[i]) : glyph(NUM[i], 36, 20, 25, s.num || ink) + crak(i)) + index(i + 1, suits[1]));
    for (let i = 0; i < 9; i++) put(full, () => ((s.dots || {})[i + 1] || DOTS[i].map((d, j) => dot(...d, j)).join('')) + index(i + 1, suits[2]));
    for (let i = 0; i < 4; i++) put(full, () => wind(LET[i], 30, 38, 37, false) + glyph(WCH[i], 30, s.windY || 61, 25, s.windInk || ink));
    const name = (t, y, z, c) => text(t, 30, y, z, c, small);
    full.push(s.green + name('Green', s.greenY || 74.5, 13, s.greenInk || suits[0]), s.red + name('Red', s.redY || 74.5, 13, s.redInk || suits[1]), s.soap + name('Soap', s.soapY || 45, s.soapZ || 14, s.soapInk || suits[2]), '');
    full.push(s.cap + text('JOKER', 30, 73.5, 14.5, s.jokerInk || ink, mid + ' textLength="46" lengthAdjust="spacingAndGlyphs"'));
    const SUIT = [() => s.bamSm || [15, 30, 45].map((x, i) => bam(x, 61.5, 27, 0, i, 9)).join(''), () => s.crakSm || crak(0), () => s.dotSm || dot(30, 61, 13, 2, 0)];
    for (let q = 0; q < 3; q++) for (let i = 0; i < 9; i++) put(mini, () => big(i + 1, suits[q]) + SUIT[q]());
    for (let i = 0; i < 4; i++) put(mini, () => wind(LET[i], 30, 41, 43, true) + glyph(WCH[i], 30, 63, 25, s.windInk || ink));
    mini.push(s.greenSm || at(30, 40, 1.1, at(-30, -37, 1, s.green)), s.redSm || at(30, 40, 1.1, at(-30, -37, 1, s.red)), s.soapSm || s.soap, '');
    mini.push(`<rect width="60" height="80" fill="${s.jokerSm || '#ffdc7d'}"/>` + at(3, -2, .9, s.cap) + text('J', 30, 76, 28, s.jokerInkSm || s.jokerInk || ink, mid));
    return { full, mini, BLOOMS: s.blooms, CAP: s.cap, BIRD: s.bird, flower: b => at(32, 45, 1.12, b) + index('F', s.F), miniFlower: b => at(30, 40, 1.2, b) };
  }
  return { n1, mid, small, glyph, text, P, L, C, O, E, R, at, around, poly, star, spark, heart, leaf, petals, letter, jester, back, make };
})();
