/* ---------- Tile faces ----------
   Every face is drawn here as SVG on a 60 x 80 tile. f0-f35 are the full faces,
   m0-m35 the simpler ones used wherever a tile is small.                     */
const Art = (() => {
  const G = '#15784a', R = '#c3262f', B = '#1b55a5', INK = '#2b1722', CREAM = '#fff6df', GOLD = '#e39a2d', TEAL = '#1f8f8a', PINK = '#dd5f86';
  const INKS = [G, R, B];
  const glyph = (ch, x, y, size, fill) => `<path transform="translate(${x} ${y}) scale(${size / 100})" fill="${fill}" d="${GLYPHS[ch]}"/>`;
  const text = (s, x, y, size, fill, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${s}</text>`;
  const index = (s, fill) => text(s, 5, 19.5, 20, fill);

  const ring = (x, y, r, c, d = c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${(r * .7).toFixed(1)}" fill="${CREAM}"/><circle cx="${x}" cy="${y}" r="${(r * .42).toFixed(1)}" fill="${d}"/>`;
  const around = (n, f) => Array.from({ length: n }, (_, i) => f(360 / n * i)).join('');
  const DOTS = [
    `<g transform="translate(31 49)"><circle r="22" fill="${B}"/>${around(12, a => `<circle r="3.4" cy="-17.4" fill="${CREAM}" transform="rotate(${a})"/>`)}<circle r="12.4" fill="${CREAM}"/>${around(6, a => `<ellipse rx="3" ry="5" cy="-5.8" fill="${R}" transform="rotate(${a})"/>`)}<circle r="2.8" fill="${B}"/></g>`,
    ring(31, 33, 11, G) + ring(31, 62, 11, B),
    ring(16, 34, 8.6, B) + ring(31, 50, 8.6, R) + ring(46, 66, 8.6, G),
    ring(18, 36, 9.6, B) + ring(43, 36, 9.6, G) + ring(18, 63, 9.6, G) + ring(43, 63, 9.6, B),
    ring(15, 34, 8.2, B) + ring(46, 34, 8.2, G) + ring(30.5, 50, 8.2, R) + ring(15, 66, 8.2, G) + ring(46, 66, 8.2, B),
    [0, 1].map(c => ring(18 + c * 25, 31, 7.9, G) + ring(18 + c * 25, 49.5, 7.9, R) + ring(18 + c * 25, 68, 7.9, R)).join(''),
    ring(29, 13, 6.2, G) + ring(39, 24, 6.2, G) + ring(49, 35, 6.2, G) + ring(18, 50, 7.2, R) + ring(39, 50, 7.2, R) + ring(18, 67, 7.2, R) + ring(39, 67, 7.2, R),
    [0, 1].map(c => [0, 1, 2, 3].map(i => ring(19 + c * 23, 27.5 + i * 14.4, 6.5, B)).join('')).join(''),
    [G, R, B].map((c, r) => [0, 1, 2].map(i => ring(13 + i * 17, 32 + r * 17.6, 7.2, c)).join('')).join(''),
  ];

  const stick = (x, y, h, c, a = 0, fat = 1) => `<g transform="translate(${x} ${y}) rotate(${a})${fat > 1 ? ` scale(${fat} 1)` : ''}"><rect x="-3.1" y="${-h / 2}" width="6.2" height="${h}" rx="3.1" fill="${c}"/><rect x="-4.3" y="-1.5" width="8.6" height="3" rx="1.5" fill="${c}"/><path d="M0 ${-h / 2 + 3.4}V-3.6M0 3.6V${h / 2 - 3.4}" stroke="${CREAM}" stroke-width="1.5" stroke-linecap="round"/></g>`;
  const BIRD = `<path d="M27 47C17 50 9 57 5 69c7-1 11-4 13-7-1 5-1 9 1 14 5-3 7-7 8-11 1 4 3 7 7 9 3-6 3-12 1-18z" fill="${B}"/>
<circle cx="9.6" cy="64.6" r="2.3" fill="${GOLD}"/><circle cx="20.6" cy="70" r="2.3" fill="${GOLD}"/><circle cx="32" cy="68" r="2.3" fill="${GOLD}"/>
<path d="M20 45c0-12 9-19 18-21l5-9c6-1 11 3 11 9 0 16-6 35-20 35-8 0-14-6-14-14z" fill="${G}"/>
<path d="M53 27c1 12-4 26-13 30 1-9 3-22 13-30z" fill="${R}"/>
<path d="M24 45c5-8 13-9 19-7-1 8-7 14-14 13z" fill="${TEAL}"/><path d="M28 45.500c4-3 8-4.500 12-4.500M29.500 48.500c3.500-1.500 6-3 8.500-5" stroke="${CREAM}" stroke-width="1.300" fill="none" stroke-linecap="round"/>
<path d="M53.500 20l6 2.600-6 2.600z" fill="${GOLD}"/><circle cx="48.600" cy="20.600" r="1.900" fill="${CREAM}"/><circle cx="49" cy="20.600" r="1" fill="${INK}"/>
<path d="M44 14.500l-3-6M47 13.600l-.5-7M50 14.500l2-6" stroke="${R}" stroke-width="1.700" stroke-linecap="round"/>
<path d="M37 58v11M42 56v13" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/><rect x="29" y="69" width="27" height="5" rx="2.500" fill="${G}"/><path d="M42.500 68v7" stroke="${G}" stroke-width="3" stroke-linecap="round"/>`;
  const rows = (ys, h, cs) => ys.map((y, r) => [0, 1, 2].map(i => stick(14 + i * 16.5, y, h, Array.isArray(cs[r]) ? cs[r][i] : cs[r])).join('')).join('');
  const BAMS = [
    BIRD,
    stick(31, 32, 26, G, 0, 1.5) + stick(31, 62, 26, B, 0, 1.5),
    stick(31, 32, 26, B, 0, 1.4) + stick(17, 62, 26, G, 0, 1.4) + stick(45, 62, 26, G, 0, 1.4),
    stick(18, 35, 26, B, 0, 1.3) + stick(44, 35, 26, G, 0, 1.3) + stick(18, 64, 26, G, 0, 1.3) + stick(44, 64, 26, B, 0, 1.3),
    stick(15, 36, 25, G, 0, 1.25) + stick(47, 36, 25, B, 0, 1.25) + stick(31, 50, 26, R, 0, 1.25) + stick(15, 65, 25, B, 0, 1.25) + stick(47, 65, 25, G, 0, 1.25),
    rows([36, 64], 25, [G, B]).replace(/rotate\(0\)/g, 'scale(1.2 1)'),
    stick(31, 24, 18, R) + rows([44.5, 65], 18, [[G, B, G], [G, B, G]]),
    stick(12, 38, 24, G) + stick(24.5, 38, 24, G, -24) + stick(37.5, 38, 24, G, 24) + stick(50, 38, 24, G) + stick(12, 64, 24, B) + stick(24.5, 64, 24, B, 24) + stick(37.5, 64, 24, B, -24) + stick(50, 64, 24, B),
    rows([31, 49, 67], 16, [[R, B, G], [R, B, G], [R, B, G]]),
  ];
  const NUM = '一二三四五六七八九', WCH = '北東西南', LET = 'NEWS';

  const petals = (n, rx, ry, cy, c) => around(n, a => `<ellipse rx="${rx}" ry="${ry}" cy="${-cy}" fill="${c}" transform="rotate(${a})"/>`);
  const BLOOMS = [
    petals(5, 7, 8, 8.2, PINK) + petals(5, 2, 5, 6, '#f3a5bd') + `<circle r="4" fill="${GOLD}"/>`,
    petals(12, 2.9, 7.500, 9.500, GOLD) + petals(12, 2.2, 5, 6, '#f7c65b') + `<circle r="4.300" fill="${R}"/>`,
    petals(6, 5, 9.500, 8, '#7a4fa3') + petals(6, 1.500, 5, 6, '#c9a8e2') + `<circle r="3.600" fill="${GOLD}"/>`,
    petals(8, 4.500, 8.500, 8.500, R) + petals(8, 1.500, 4.500, 6, '#f0909a') + `<circle r="4" fill="${CREAM}"/><circle r="2.200" fill="${GOLD}"/>`,
  ];
  const leaf = `<path d="M0 0C-3 14-1 22-4 32" stroke="${G}" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M-2.500 21c-9 2-13-2-16-8 8-2 14 1 16 8zM-2 27c8 1 13-3 15-9-8-1-13 2-15 9z" fill="${G}"/>`;
  const CAP = `<path d="M13 50C6 44 1 33 7 21c5 6 11 9 16 9z" fill="${R}"/><path d="M47 50c7-6 12-17 6-29-5 6-11 9-16 9z" fill="${B}"/><path d="M11 50C14 32 22 20 30 11c8 9 16 21 19 39z" fill="${GOLD}"/><path d="M30 11c8 9 16 21 19 39H30z" fill="${TEAL}"/><circle cx="7" cy="20" r="4" fill="${INK}"/><circle cx="53" cy="20" r="4" fill="${INK}"/><circle cx="30" cy="10" r="4.200" fill="${INK}"/><rect x="10" y="48" width="40" height="7.500" rx="3.700" fill="${INK}"/><path d="M17 51.700h.1M25.700 51.700h.1M34.400 51.700h.1M43 51.700h.1" stroke="${CREAM}" stroke-width="2.800" stroke-linecap="round"/>`;
  const FRAME = `<rect x="9" y="12" width="42" height="56" rx="6" fill="none" stroke="${B}" stroke-width="4"/><path d="M17 28V20h8M43 28V20h-8M17 52v8h8M43 52v8h-8" fill="none" stroke="${B}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>${[[9, 12], [51, 12], [9, 68], [51, 68]].map(([x, y]) => `<circle cx="${x + (x < 30 ? 1.500 : -1.500)}" cy="${y + (y < 40 ? 1.500 : -1.500)}" r="4" fill="${B}"/>`).join('')}`;
  const mid = 'text-anchor="middle"', small = 'text-anchor="middle" class="tn"';

  const full = [];
  for (let i = 0; i < 9; i++) full.push(BAMS[i] + index(i + 1, G));
  for (let i = 0; i < 9; i++) full.push(glyph(NUM[i], 35, 24, 27, INK) + glyph('萬', 31, 57, 34, R) + index(i + 1, R));
  for (let i = 0; i < 9; i++) full.push(DOTS[i] + index(i + 1, B));
  for (let i = 0; i < 4; i++) full.push(text(LET[i], 30, 38, 38, INK, mid) + glyph(WCH[i], 30, 59, 26, INK));
  full.push(glyph('發', 30, 33, 42, G) + text('Green', 30, 71, 13.5, G, small));
  full.push(glyph('中', 30, 33, 44, R) + text('Red', 30, 71, 13.5, R, small));
  full.push(FRAME + text('Soap', 30, 44.600, 14, B, small));
  full.push('');
  full.push(CAP + text('JOKER', 30, 72, 14.5, INK, mid + ' textLength="46" lengthAdjust="spacingAndGlyphs"'));
  const flower = b => `<g transform="translate(35 32)"><g transform="translate(-1 8)">${leaf}</g>${b}</g>` + index('F', PINK);

  const mini = [], big = (s, c) => text(s, 30, 41, 46, c, mid);
  const SUIT = [
    [16, 30, 44].map(x => `<rect x="${x - 4}" y="50" width="8" height="24" rx="4" fill="${G}"/><rect x="${x - 5.5}" y="60.500" width="11" height="3.500" fill="${G}"/>`).join(''),
    glyph('萬', 30, 61, 31, R),
    `<circle cx="30" cy="62" r="12.500" fill="${B}"/><circle cx="30" cy="62" r="7.800" fill="${CREAM}"/><circle cx="30" cy="62" r="4" fill="${B}"/>`,
  ];
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) mini.push(big(i + 1, INKS[s]) + SUIT[s]);
  for (let i = 0; i < 4; i++) mini.push(big(LET[i], INK) + glyph(WCH[i], 30, 61, 27, INK));
  mini.push(glyph('發', 30, 40, 54, G), glyph('中', 30, 40, 56, R), `<rect x="11" y="13" width="38" height="54" rx="6" fill="none" stroke="${B}" stroke-width="7"/>`);
  mini.push('', `<rect width="60" height="80" fill="#ffdc7d"/>` + `<g transform="translate(3 -2) scale(.9)">${CAP}</g>` + text('J', 30, 76, 28, INK, mid));
  const miniFlower = b => `<g transform="translate(30 31) scale(1.450)">${b}</g><path d="M30 76c-12 0-17-5-19-13 11 0 18 4 19 13zM30 76c12 0 17-5 19-13-11 0-18 4-19 13z" fill="${G}"/>`;

  const sym = (id, body) => `<symbol id="${id}" viewBox="0 0 60 80">${body}</symbol>`;
  const DRAWN = { classic: { full, mini, BLOOMS, flower, miniFlower, CAP, BIRD } }, set = n => DRAWN[n] || (Sets[n] ? DRAWN[n] = Sets[n].drawn ? Sets[n].drawn(Kit) : Kit.make(Sets[n].draw(Kit)) : DRAWN.classic);
  /* The colors of every set, as CSS: its tiles anywhere, and the table that goes with it */
  const css = () => Object.entries(Sets).map(([n, { look: l }]) => `[data-faces=${n}]{--face:${l.face};--rim:${l.rim};--back:${l.back()};--lining:${l.lining};--gloss:${l.gloss};--hair:${l.hair};--print:${l.print || 'var(--ink)'}}:root[data-table=match][data-faces=${n}]{--table:${l.table};--deep:${l.deep};--well:${l.well};--teal:${l.teal}}`).join('\n');
  /* Every face of a set, under the same names, so that putting in another set changes the tiles on the screen too */
  const defs = name => { const { full, mini, BLOOMS, flower, miniFlower, CAP, BIRD } = set(name);
    return full.map((b, k) => k === 34 ? BLOOMS.map((x, i) => sym('f34' + 'abcd'[i], flower(x))).join('') : sym('f' + k, b)).join('') +
      mini.map((b, k) => k === 34 ? BLOOMS.map((x, i) => sym('m34' + 'abcd'[i], miniFlower(x))).join('') : sym('m' + k, b)).join('') + sym('cap', CAP) + sym('bird', BIRD) + BLOOMS.map((x, i) => `<symbol id="b${'abcd'[i]}" viewBox="-20 -20 40 40">${x}</symbol>`).join(''); };
  /* One face of any set, to show it before it's chosen */
  const one = (name, k) => { const { full, BLOOMS, flower } = set(name); return `<svg viewBox="0 0 60 80">${k === 34 ? flower(BLOOMS[0]) : full[k]}</svg>`; };
  const any = (name, k, small, i = 0) => { const S = set(name); return k === 34 ? (small ? S.miniFlower : S.flower)(S.BLOOMS[i]) : (small ? S.mini : S.full)[k]; };
  const ref = (kind, mini, id = 0) => '#' + (mini ? 'm' : 'f') + kind + (kind === 34 ? 'abcd'[id % 4] : '');

  /* The three other players */
  const FACES = [null,
    `<circle cx="20" cy="20" r="20" fill="#5fb9b2"/><path d="M8 24C6 10 13 5 20 5s14 5 12 19c0 4-3 7-5 7H13c-2 0-5-3-5-7z" fill="#e9e4ee"/><path d="M4 42c1-9 8-11 16-11s15 2 16 11z" fill="#3f3a7a"/><ellipse cx="20" cy="20.500" rx="8.600" ry="10" fill="#f3c9a8"/><path d="M11.500 17c2-6 13-7 17-1-5 1-11-1-13-2-1 2-2 3-4 3z" fill="#e9e4ee"/><path d="M10.500 18.500l8 .8c0 5-7.500 5-8 -.8zM29.500 18.500l-8 .8c0 5 7.500 5 8 -.8z" fill="#fff" stroke="${INK}" stroke-width="1.300"/><path d="M17 26.500q3 2 6 0" stroke="#a03344" stroke-width="1.500" fill="none" stroke-linecap="round"/>${[12.5, 16, 20, 24, 27.5].map((x, i) => `<circle cx="${x}" cy="${[32, 33.6, 34.2, 33.6, 32][i]}" r="1.700" fill="#fff"/>`).join('')}`,
    `<circle cx="20" cy="20" r="20" fill="#f0a93f"/><path d="M3 42c1-9 8-11 17-11s16 2 17 11z" fill="#8a2a46"/><circle cx="10.500" cy="21" r="2.600" fill="#c98a63"/><circle cx="29.500" cy="21" r="2.600" fill="#c98a63"/><ellipse cx="20" cy="19" rx="9.600" ry="11.500" fill="#d99c74"/><path d="M10.500 17c0-3 1-5 2-6v5zM29.500 17c0-3-1-5-2-6v5z" fill="#6b4a3a"/><path d="M12 24.500c3-4 6-3 8-1.500 2-1.500 5-2.500 8 1.500-3 2.500-6 2-8 .5-2 1.500-5 2-8-.5z" fill="#6b4a3a"/><circle cx="16" cy="17.500" r="1.200" fill="${INK}"/><circle cx="24" cy="17.500" r="1.200" fill="${INK}"/><path d="M13.500 14.500q2.500-1.500 4.500 0M22 14.500q2-1.500 4.500 0" stroke="#6b4a3a" stroke-width="1.500" fill="none" stroke-linecap="round"/>`,
    `<circle cx="20" cy="20" r="20" fill="#f28d7c"/>${[[20, 8, 7], [11, 11, 6.500], [29, 11, 6.500], [7.500, 19, 6], [32.500, 19, 6], [9, 27, 5.500], [31, 27, 5.500]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4a2333"/>`).join('')}<path d="M4 42c1-9 8-11 16-11s15 2 16 11z" fill="#1f8f8a"/><ellipse cx="20" cy="20.500" rx="8.500" ry="9.800" fill="#9b6246"/><path d="M12 16c3-5 13-5 16 0-3-1-5-1.500-8-1.500s-5 .5-8 1.500z" fill="#4a2333"/><circle cx="16.500" cy="19.800" r="1.200" fill="${INK}"/><circle cx="23.500" cy="19.800" r="1.200" fill="${INK}"/><path d="M15.500 24.500q4.500 4.500 9 0z" fill="#fff"/><circle cx="11" cy="26" r="1.800" fill="#ffd36b"/><circle cx="29" cy="26" r="1.800" fill="#ffd36b"/>`,
  ];
  const face = p => `<svg viewBox="0 0 40 40" class="face" aria-hidden="true">${FACES[p]}</svg>`;
  return { defs, ref, face, one, any, css };
})();
