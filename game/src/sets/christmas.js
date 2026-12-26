/* Christmas: Bams are candy canes, Craks are presents, Dots are ornaments. The first set after the classic one, drawn before the kit was. */
Sets.christmas = { name: 'Christmas', says: 'Bams are candy canes, Craks are presents and Dots are ornaments.',
  falls: () => [], how: 'snow', // what drifts over the menus
  look: { face: '#fbfcf8', rim: '#17693f', lining: '#fbfcf8', gloss: '#ffffff2e', hair: '#17693f33', table: '#1f5b41', deep: '#123b2a', well: '#0b281c', teal: '#7fd8cf',
  back: () => Kit.back('#1d7146', '<linearGradient id="g" x2="1" y2="1"><stop stop-color="#2a8a58"/><stop offset="1" stop-color="#17693f"/></linearGradient><path fill="url(#g)" d="M0 0h60v80H0z"/><path fill="#d92b3a" d="M23.4 0h13.2v80H23.4zM0 32.8h60v14.4H0z"/>') },
  drawn({ glyph, text, mid, small }) {
  const around = (n, f) => Array.from({ length: n }, (_, i) => f(360 / n * i)).join('');
  const SNOW = '#fbfcf8', PINE = '#17693f', NIGHT = '#0f4a2c', BERRY = '#c31f30', WINE = '#8f1222', ICE = '#2a6fb0', FROST = '#cfe4f2', GOLD = '#e2a32c', INK = '#2b1722', COOKIE = '#b5703a', CRUST = '#85481c', LIME = '#6aa05a';
  const index = (s, fill) => text(s, 5, 19.5, 20, fill), n1 = v => +v.toFixed(2);

  /* A candy cane around x, y. k: how thick. lean: turned by so many degrees. back: the hook to the left */
  const cane = (x, y, h, c, k = 1, lean = 0, back = false) => {
    const w = 4.5 * k, r = 4.1 * k, t = r * .62, up = h - w - r, long = up + Math.PI * r + t, bit = (long / (2 * Math.round(long / (w * .74) / 2) + 1) + .03).toFixed(2), d = `d="M${n1(-r)} ${n1(h / 2 - w / 2)}v${n1(-up)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(2 * r)} 0v${n1(t)}" fill="none"`; // bit: one stripe, so that both ends are colored
    return `<g transform="translate(${x} ${y}) rotate(${lean})${back ? ' scale(-1 1)' : ''}"><path ${d} stroke="${c}" stroke-width="${n1(w + 1.6)}" stroke-linecap="round"/><path ${d} stroke="${SNOW}" stroke-width="${n1(w)}" stroke-dasharray="${bit}" stroke-dashoffset="${bit}"/></g>`;
  };
  const cross = (x, y, h, k, a, b) => cane(x + 1.500 * k, y, h, a, k, 30, false) + cane(x - 1.500 * k, y, h, b, k, -30, true);
  const heart = (x, y, h, k, a, b) => cane(x - 4.4 * k, y, h, a, k, -35) + cane(x + 4.4 * k, y, h, b, k, 35, true); // two canes face to face
  const bow = (x, y, s, c, dark) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1 1l-6 8 4-.5 2 3 3-9zM1 1l6 8-4-.5-2 3-3-9z" fill="${dark}"/><path d="M0 0C-3-7-12-8-12-2.500S-4 4 0 0zM0 0C3-7 12-8 12-2.500S4 4 0 0z" fill="${c}"/><path d="M-3-1.500C-5-3.500-8-4-9-2.500M3-1.500C5-3.500 8-4 9-2.500" stroke="${dark}" stroke-width="1.200" fill="none" stroke-linecap="round"/><circle r="2.800" fill="${dark}"/></g>`;
  const flat = (x, y, s, c, dark) => bow(x, y, s, c, dark).replace(/<path d="M-1 1l[^>]*>/, ''); // a bow without its tails
  const flake = (r, w, c) => around(6, a => `<path transform="rotate(${a})" d="M0 0V${-r}M0 ${n1(-r * .5)}l${n1(-r * .26)} ${n1(-r * .24)}M0 ${n1(-r * .5)}l${n1(r * .26)} ${n1(-r * .24)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`);

  /* 1 Bam: a partridge on a pear branch */
  const LEAF = (x, y, a, s = 1, c = PINE) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0C-5-3-6-9 0-15 6-9 5-3 0 0z" fill="${c}"/>`;
  const BIRD = `<path d="M5 65C19 61.500 41 61.500 55 66" stroke="${CRUST}" stroke-width="3.400" fill="none" stroke-linecap="round"/>${LEAF(12, 63, -38, .8)}${LEAF(50, 64.500, 34, .9)}${LEAF(45, 65.500, 122, .8)}
<path d="M15 64v4" stroke="${CRUST}" stroke-width="1.600"/><path d="M15 66.500c-2.500 1-2 3-3.600 4.300-3 2.300-1.700 6.400 3.600 6.400s6.600-4.100 3.600-6.400c-1.600-1.300-1.100-3.300-3.600-4.300z" fill="${GOLD}"/>
<path d="M17 48C9 48 5 51 3 56c6 1.500 12 .5 17-2.500z" fill="${CRUST}"/><path d="M14 48c0-11 9-18 18-19l3-7c2-4 6-6 10-5 5 1 7 6 6 11-1 5-1 8-1 12 0 13-9 21-20 21-9 0-16-5-16-13z" fill="${COOKIE}"/>
<path d="M50 39c0 13-9 21-19 22 7-5 10-12 11-23 3-1 6-1 8 1z" fill="#e9c391"/><path d="M38.500 24c0-3.500 3-5.500 6.500-5.500 4 0 6 3 5.500 7-.5 4.500-3 7-6.300 7-3.500 0-5.700-4-5.700-8.500z" fill="${SNOW}"/><path d="M50 24.500c-4-2-9-1.500-11 1.500-1.500 3 .5 7 5 7.500" stroke="${INK}" stroke-width="1.700" fill="none" stroke-linecap="round"/><circle cx="45" cy="23.500" r="2.200" fill="${INK}"/><circle cx="45.700" cy="22.800" r=".75" fill="${SNOW}"/><path d="M50.500 23l7 2.600-7 2.600z" fill="${BERRY}"/>
<path d="M18 46c5-7 13-9 21-7-1 9-8 15-18 14z" fill="${CRUST}"/><path d="M23 47c4-3 8-4.500 13-4.500M25 50.500c3.500-1.500 6-3 9-5" stroke="#e9c391" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M27 60l-1 3.500M33 60v3.500" stroke="${BERRY}" stroke-width="2" stroke-linecap="round"/>`;
  const three = (y, h, k, cs) => [0, 1, 2].map(i => cane(14 + i * 16.500, y, h, cs[i], k)).join('');
  const BAMS = [
    BIRD,
    cross(31, 47, 52, 1.700, PINE, BERRY),
    cane(31, 31, 27, BERRY, 1.300) + cane(17, 62, 27, PINE, 1.300) + cane(45, 62, 27, PINE, 1.300),
    cane(19, 35, 25.5, PINE, 1.250) + cane(45, 35, 25.5, PINE, 1.250) + cane(19, 63, 25.5, PINE, 1.250) + cane(45, 63, 25.5, PINE, 1.250),
    cane(14, 38, 23, PINE, 1.120) + cane(48, 38, 23, PINE, 1.120) + cane(31, 51, 25, BERRY, 1.200) + cane(14, 65, 23, PINE, 1.120) + cane(48, 65, 23, PINE, 1.120),
    three(37, 24, 1, [PINE, PINE, PINE]) + three(64.500, 24, 1, [PINE, PINE, PINE]),
    cane(31, 23, 19, BERRY) + three(45, 18.500, .950, [PINE, PINE, PINE]) + three(66.500, 18.500, .950, [PINE, PINE, PINE]),
    [[16.5, 38], [43.5, 38], [16.5, 64], [43.5, 64]].map(([x, y]) => heart(x, y, 21.5, .8, PINE, BERRY)).join(''),
    three(31, 16, .93, [BERRY, PINE, PINE]) + three(49.500, 16, .93, [PINE, BERRY, PINE]) + three(68, 16, .93, [PINE, PINE, BERRY]),
  ];

  /* Craks: a number above a present with the character on it */
  const present = (y, h, w = 38) => `<rect x="${31 - w / 2}" y="${y}" width="${w}" height="${h}" rx="2.500" fill="${BERRY}"/><rect x="${29 - w / 2}" y="${y - 5}" width="${w + 4}" height="7" rx="2" fill="${WINE}"/><path d="M${31 - w / 2 + 1} ${y - 1.500}h${w - 2}" stroke="${GOLD}" stroke-width="2"/>`;
  const crak = i => glyph('一二三四五六七八九'[i], 36, 20, 25, INK) + present(47, 28.500) + flat(31, 41.500, .72, GOLD, '#b8791a') + glyph('萬', 31, 62, 24, SNOW);

  /* Dots: ornaments, in the places the dots have */
  const ball = (x, y, r, c) => `<g transform="translate(${x} ${n1(y + r * .16)})"><rect x="${n1(-r * .3)}" y="${n1(-r * 1.340)}" width="${n1(r * .6)}" height="${n1(r * .5)}" rx="${n1(r * .1)}" fill="${GOLD}"/><circle r="${r}" fill="${c}"/><path d="M${n1(-r * .975)} ${n1(-r * .18)}h${n1(r * 1.950)}v${n1(r * .42)}h${n1(-r * 1.950)}z" fill="${SNOW}"/><path d="M${n1(-r * .7)} ${n1(r * .03)}h${n1(r * 1.500)}" stroke="${c}" stroke-width="${n1(r * .2)}" stroke-dasharray="${n1(r * .2)} ${n1(r * .25)}"/><ellipse cx="${n1(-r * .42)}" cy="${n1(-r * .52)}" rx="${n1(r * .24)}" ry="${n1(r * .13)}" fill="${SNOW}" transform="rotate(-35 ${n1(-r * .42)} ${n1(-r * .52)})"/></g>`;
  const DOTS = [
    `<g transform="translate(31 51)"><path d="M0-25.500a3.200 3.200 0 1 0-.1 0" fill="none" stroke="${GOLD}" stroke-width="2"/><rect x="-6" y="-27" width="12" height="8" rx="2" fill="${GOLD}"/><circle r="22" fill="${ICE}"/><circle r="22" fill="none" stroke="${FROST}" stroke-width="1.600" transform="scale(.86)"/>${flake(15, 2.600, SNOW)}</g>`,
    ball(32, 30, 10.500, PINE) + ball(32, 61, 10.500, ICE),
    ball(17, 35, 8.400, ICE) + ball(32, 50, 8.400, BERRY) + ball(47, 66, 8.400, PINE),
    ball(18, 37, 9.200, ICE) + ball(44, 37, 9.200, PINE) + ball(18, 64, 9.200, PINE) + ball(44, 64, 9.200, ICE),
    ball(14.500, 35, 7.900, ICE) + ball(47, 35, 7.900, PINE) + ball(31, 50, 7.900, BERRY) + ball(14.500, 67, 7.900, PINE) + ball(47, 67, 7.900, ICE),
    [0, 1].map(c => ball(18 + c * 26, 32, 7.300, PINE) + ball(18 + c * 26, 50, 7.300, BERRY) + ball(18 + c * 26, 68, 7.300, BERRY)).join(''),
    ball(28, 13.500, 5.800, PINE) + ball(39, 24.500, 5.800, PINE) + ball(50, 35.500, 5.800, PINE) + ball(18, 50, 6.900, BERRY) + ball(39, 50, 6.900, BERRY) + ball(18, 68, 6.900, BERRY) + ball(39, 68, 6.900, BERRY),
    [0, 1].map(c => [0, 1, 2, 3].map(i => ball(22.500 + c * 23, 25.500 + i * 15, 5.900, ICE)).join('')).join(''),
    [PINE, BERRY, ICE].map((c, r) => [0, 1, 2].map(i => ball(13 + i * 18, 32 + r * 18, 6.900, c)).join('')).join(''),
  ];

  /* Winds: gingerbread letters with icing */
  const cookie = (l, x, y, size, ice) => `<text x="${x}" y="${y}" font-size="${size}" ${mid} fill="${CRUST}" stroke="${CRUST}" stroke-width="${n1(size * .13)}" stroke-linejoin="round">${l}</text><text x="${x}" y="${y}" font-size="${size}" ${mid} fill="${COOKIE}" stroke="${SNOW}" stroke-width="${ice}" stroke-linejoin="round">${l}</text>`;
  /* Dragons: a present tied with a bow, a tree, and a frosty window */
  const star = (x, y, r) => `<path transform="translate(${x} ${y})" d="${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return (i ? 'L' : 'M') + n1(Math.cos(a) * q) + ' ' + n1(Math.sin(a) * q); }).join('')}z" fill="${GOLD}" stroke="${GOLD}" stroke-width="1" stroke-linejoin="round"/>`;
  const TREE = `<rect x="26" y="56" width="8" height="8" fill="${CRUST}"/><path d="M30 8Q33.500 17 41.500 22.500L36.500 23.200Q41 31 49 36.500L43.500 37.200Q47 45 55 52 43 57.500 30 57.500T5 52Q13 45 16.500 37.200L11 36.500Q19 31 23.500 23.200L18.500 22.500Q26.500 17 30 8z" fill="${PINE}"/>`;
  const PANE = `<rect x="9" y="11" width="42" height="58" rx="6" fill="${FROST}" stroke="${ICE}" stroke-width="4"/><path d="M11 58c7-5 12-3 18-1s13-4 20 0v5a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z" fill="${SNOW}"/>`;
  /* The joker's cap, with bells and white fur */
  const bell = (x, y, r = 4.400) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}"/><path d="M${x - r * .5} ${n1(y + r * .25)}h${r}" stroke="${INK}" stroke-width="1.200" stroke-linecap="round"/>`;
  const CAP = `<path d="M13 50C6 44 1 33 7 21c5 6 11 9 16 9z" fill="${PINE}"/><path d="M47 50c7-6 12-17 6-29-5 6-11 9-16 9z" fill="${BERRY}"/><path d="M11 50C14 32 22 20 30 11c8 9 16 21 19 39z" fill="${BERRY}"/><path d="M30 11c8 9 16 21 19 39H30z" fill="${PINE}"/>${bell(7, 20)}${bell(53, 20)}${bell(30, 9.500, 4.600)}<path d="M12 47a4.700 4.700 0 0 1 6.500-1.500 5 5 0 0 1 7.700-.8 5 5 0 0 1 7.600 0 5 5 0 0 1 7.700.8A4.700 4.700 0 0 1 48 47a4.800 4.800 0 0 1 0 8.500 5 5 0 0 1-7 1.500 5 5 0 0 1-7.500.5 5 5 0 0 1-7 0A5 5 0 0 1 19 57a5 5 0 0 1-7-1.500A4.800 4.800 0 0 1 12 47z" fill="${SNOW}" stroke="${ICE}" stroke-width="1.300" stroke-linejoin="round"/>`;

  /* Flowers: poinsettia, holly, mistletoe and a Christmas rose, all around 0, 0 */
  const spike = (n, w, l, c, off = 0) => around(n, a => `<path transform="rotate(${a + off})" d="M0 0C${-w}-${n1(l * .35)}-${n1(w * .8)}-${n1(l * .7)} 0-${l} ${n1(w * .8)}-${n1(l * .7)} ${w}-${n1(l * .35)} 0 0z" fill="${c}"/>`);
  const HOLLY = `<path d="M0 1Q-1.500-3-6.500-3.500-4-7-7.500-10.500-4-12.500-6-17.500-2-18 0-25 2-18 6-17.500 4-12.500 7.500-10.500 4-7 6.500-3.500 1.500-3 0 1z" fill="${PINE}"/><path d="M0-1V-20" stroke="${LIME}" stroke-width="1.300" stroke-linecap="round"/>`;
  const berry = (x, y, r, c = BERRY, rim = WINE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${rim}" stroke-width="1"/><circle cx="${n1(x - r * .3)}" cy="${n1(y - r * .35)}" r="${n1(r * .25)}" fill="${SNOW}"/>`;
  const BLOOMS = [
    spike(5, 6.500, 22, PINE, 36) + spike(6, 7, 20, BERRY) + spike(6, 5, 12.500, '#e5505a', 30) + `<circle r="4.200" fill="${NIGHT}"/>` + around(5, a => `<circle cy="-2.700" r="1.700" fill="${GOLD}" transform="rotate(${a})"/>`) + `<circle r="1.600" fill="${GOLD}"/>`,
    `<g transform="translate(0 3)"><g transform="rotate(-62)">${HOLLY}</g><g transform="rotate(62) scale(-1 1)">${HOLLY}</g><g transform="rotate(4) scale(.92)">${HOLLY}</g></g>` + berry(-5, 5, 5) + berry(5.500, 5, 5) + berry(0, 13, 5),
    `<path d="M0-16V-2M0-8c-5 3-8 8-9 13M0-8c5 3 8 8 9 13M0-4v14" stroke="${LIME}" stroke-width="2" fill="none" stroke-linecap="round"/>${[[-9, 4, 200, 1.150], [9, 4, 160, 1.150], [-7, -1, 250, 1.050], [7, -1, 110, 1.050], [0, 8, 180, 1.100]].map(([x, y, a, s]) => LEAF(x, y, a, s, LIME)).join('')}${berry(-5.500, 1, 3.300, SNOW, '#8fae9a')}${berry(5.500, 1, 3.300, SNOW, '#8fae9a')}${berry(0, 6.500, 3.600, SNOW, '#8fae9a')}` + bow(0, -15, .82, BERRY, WINE),
    LEAF(-9, 9, -128, 1.150, PINE) + LEAF(9, 9, 128, 1.150, PINE) + LEAF(0, 12, 180, .9, PINE) + around(5, a => `<path transform="rotate(${a})" d="M0 0C-9-4-11-15-4.500-18.500-2-19.500 2-19.500 4.500-18.500 11-15 9-4 0 0z" fill="#fff" stroke="#d98aa4" stroke-width="1.300"/><path transform="rotate(${a})" d="M0-4v-7" stroke="#eeb5c6" stroke-width="1.600" stroke-linecap="round"/>`) + around(8, a => `<circle cy="-5" r="1.500" fill="${GOLD}" transform="rotate(${a})"/>`) + `<circle r="3" fill="${LIME}"/>`,
  ];

  const full = [];
  for (let i = 0; i < 9; i++) full.push(BAMS[i] + index(i + 1, PINE));
  for (let i = 0; i < 9; i++) full.push(crak(i) + index(i + 1, BERRY));
  for (let i = 0; i < 9; i++) full.push(DOTS[i] + index(i + 1, ICE));
  for (let i = 0; i < 4; i++) full.push(cookie('NEWS'[i], 30, 37.500, 36, 1.500) + glyph('北東西南'[i], 30, 62, 25, CRUST));
  full.push(TREE + star(30, 9.500, 6.200) + glyph('發', 30, 43.500, 20, SNOW) + text('Green', 30, 75.500, 12.500, PINE, small));
  full.push(glyph('中', 30, 37, 42, BERRY) + bow(30, 15.500, .95, GOLD, '#b8791a') + text('Red', 30, 73, 13.500, BERRY, small));
  full.push(PANE + `<g transform="translate(30 26)">${flake(9, 1.900, ICE)}</g>` + text('Soap', 30, 48.500, 14, ICE, small));
  full.push('');
  full.push(CAP + text('JOKER', 30, 73.500, 14.500, INK, mid + ' textLength="46" lengthAdjust="spacingAndGlyphs"'));

  /* The simpler faces for small tiles */
  const mini = [], big = (s, c) => text(s, 30, 41, 46, c, mid);
  const SUIT = [[14.500, 30, 45.500].map(x => cane(x, 61, 26, PINE, 1.100)).join(''), `<rect x="14" y="56" width="32" height="19" rx="2.500" fill="${BERRY}"/><rect x="11.500" y="51" width="37" height="7.500" rx="2" fill="${BERRY}"/><path d="M14 59.200h32" stroke="${WINE}" stroke-width="1.600"/><path d="M30 51v24" stroke="${GOLD}" stroke-width="6"/>` + flat(30, 49, .95, GOLD, '#b8791a'), ball(30, 60, 12.500, ICE)];
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) mini.push(big(i + 1, [PINE, BERRY, ICE][s]) + SUIT[s]);
  for (let i = 0; i < 4; i++) mini.push(cookie('NEWS'[i], 30, 41, 42, 2) + glyph('北東西南'[i], 30, 63, 25, CRUST));
  mini.push(`<g transform="translate(-3.300 3.500) scale(1.110 1.150)">${TREE}${star(30, 8, 7.500)}</g>`, glyph('中', 30, 46, 52, BERRY) + flat(30, 17, 1.250, GOLD, '#b8791a'), `<rect x="10" y="12" width="40" height="56" rx="6" fill="${FROST}" stroke="${ICE}" stroke-width="7"/><g transform="translate(30 40)">${flake(14, 3.400, ICE)}</g>`);
  mini.push('', `<rect width="60" height="80" fill="#ffe08a"/><g transform="translate(3 -2) scale(.9)">${CAP}</g>` + text('J', 30, 76, 28, INK, mid));
  const F = '#b47a12', flower = b => `<g transform="translate(32 45) scale(1.120)">${b}</g>` + index('F', F), miniFlower = b => `<g transform="translate(30 40) scale(1.200)">${b}</g>`;
  return { full, mini, BLOOMS, flower, miniFlower, CAP, BIRD };
  } };
