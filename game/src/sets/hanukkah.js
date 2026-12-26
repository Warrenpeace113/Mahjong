/* Hanukkah: Bams are candles (the nine of them stand in a hanukkiah), Craks are dreidels, Dots are jelly doughnuts */
Sets.hanukkah = { name: 'Hanukkah', says: 'Bams are candles, Craks are dreidels and Dots are jelly doughnuts.',
  falls: K => [K.L('M0-8L6.900 4H-6.900zM0 8L-6.900-4H6.900z', '#c9dafa', 1.700), K.spark(0, 0, 8, '#ffd97a'), K.spark(0, 0, 5, '#fafcff')], // what drifts over the menus
  look: { face: '#fafcff', rim: '#2a57b4', lining: '#fafcff', gloss: '#cfe0ff33', hair: '#2a57b41f', table: '#2f4f8c', deep: '#1f3766', well: '#122244', teal: '#ffd97a',
  back: () => Kit.back('#2a57b4', `<defs><pattern id="p" width="20" height="26.667" patternUnits="userSpaceOnUse"><g fill="none" stroke-width="1.700" stroke-linejoin="round"><path stroke="#b9cdf2" d="M10 3.500l5 8.700H5zM10 15.100L5 6.400h10z"/><path stroke="#5f88d8" stroke-width="1.300" d="M0 18.500l3.500 6h-7zM0 26.500l-3.500-6h7zM20 18.500l3.500 6h-7zM20 26.500l-3.500-6h7z"/></g></pattern></defs><rect width="60" height="80" fill="#2a57b4"/><rect width="60" height="80" fill="url(#p)"/>`) },
  draw({ P, L, C, O, E, R, at, around, star, spark, leaf, petals, glyph, letter, jester }) {
    const GREEN = '#1c8067', RED = '#c23350', BLUE = '#2a5bbf', INK = '#1a2f63', CREAM = '#fffdf6', GOLD = '#ecb23a', DARK = '#a8741a', SKY = '#a9c4f2', FIRE = '#f7912b', CLAY = '#b9502f', DOUGH = '#dc9a45';
    const flame = (x, y, s = 1) => at(x, y, s, P('M0-5.500C2.600-2.700 3-1 2 .6 1.200 1.900-1.200 1.900-2 .6-3-1-2.600-2.700 0-5.500z', FIRE) + P('M0-2.600C1.200-1.200 1.300-.3.900.5.500 1.200-.5 1.200-.9.5-1.300-.3-1.200-1.200 0-2.600z', '#ffe28a'));
    const candle = c => flame(0, -7.700, .95) + L('M0-6v1.500', INK, .8) + R(-2.300, -5, 4.600, 17, c, 1) + L('M-1.900 .5l3.800-3M-1.900 5l3.800-3M-1.900 9.500l3.800-3', '#ffffff94', 1.200);
    const six = (x, y, r, c, w) => `<g transform="translate(${x} ${y}) scale(${r})"><path d="M0-1L.866.5H-.866zM0 1L-.866-.5H.866z" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/></g>`;
    /* The hanukkiah: eight candles and, higher up, the one that lights them */
    const lamp = (x, y, s, metal, cs) => at(x, y, s, [6, 12, 18, 24].map(r => L(`M${-r} 0V${2 + (24 - r) * .02}A${r} ${r * .82} 0 0 0 ${r} 2V0`, metal, 2.300)).join('') + L('M0-5V26', metal, 2.900) + P('M-11 30C-11 26-4 26-2 23H2C4 26 11 26 11 30z', metal) + [-24, -18, -12, -6, 0, 6, 12, 18, 24].map((q, i) => R(q - 2.500, i === 4 ? -6 : -1, 5, 2.200, metal, .8) + R(q - 1.600, i === 4 ? -17 : -12, 3.200, 11, cs[i % cs.length], .5) + flame(q, i === 4 ? -20 : -15, .72)).join(''));
    const donut = c => C(0, 0, 10, c) + C(0, 0, 8, DOUGH) + C(0, 0, 5.600, '#f6cf94') + around(9, C(0, -6, .85, CREAM)) + around(6, C(0, -4.200, .6, CREAM), 15) + C(0, 0, 3.300, c);
    const dreidel = R(28.300, 34.500, 5.400, 9, '#8f2039', 1.500) + P('M13 42.500H49V61L31 78 13 61z', RED) + P('M13 61H49L31 78z', '#9f2640');
    const gelt = at(31, 51, 1, around(24, C(0, -20.300, 2.500, DARK)) + C(0, 0, 21, GOLD) + O(0, 0, 17.500, DARK, 1.300) + C(0, 0, 15.500, '#f6cd62') + six(0, 0, 11.500, BLUE, .22) + spark(-12, -12, 4, CREAM));
    const dove = P('M37 45C46 47 54 44 58 38 57 50 48 58 38 58z', '#fff') + L('M37 45C46 47 54 44 58 38 57 50 48 58 38 58', BLUE, 1.500) + P('M8 41C7 34 14 30 20 33 27 37 33 41 41 44 46 48 44 58 34 61 22 64 14 56 13 47 12 44 10 43 8 41z', '#fff') + L('M41 44C46 48 44 58 34 61 22 64 14 56 13 47 12 44 10 43 8 41 7 34 14 30 20 33 27 37 33 41 41 44', BLUE, 1.500) + P('M22 46C22 32 30 19 45 13 46 21 45 26 42 30 45 31 44 36 40 39 41 42 37 47 31 49z', '#e6eefc') + L('M22 46C22 32 30 19 45 13 46 21 45 26 42 30 45 31 44 36 40 39 41 42 37 47 31 49M29 40C32 34 36 29 42 26M30 45C33 41 36 39 40 37', BLUE, 1.500) + P('M8.500 37L3.500 41l5.500.700z', GOLD) + C(14, 37, 1.300, INK) + L('M5 41C6 50 9 57 14 62', GREEN, 1.700) + [[5.600, 45, -60], [6.600, 49.500, 40], [8, 53, -70], [10, 57, 32], [13, 61, -80], [14, 62, 130]].map(([x, y, a]) => at(x, y, 1, leaf(6.500, 3.600, GREEN), a)).join('') + L('M28 62l-1.500 5M33 61.500l.5 5', GOLD, 1.800);
    const wreath = [-1, 1].map(m => at(30, 34, 1, L('M2 27C18 25 27 10 23-9 21-18 15-24 8-27', '#3c6b45', 2) + [[7, 26, 80, 0], [14, 22, 40, 1], [19.500, 16, 74, 0], [23, 8, 14, 1], [24.300, 0, 56, 0], [23, -8, -20, 1], [20, -16, 26, 0], [14.500, -22, -50, 1], [8, -27, -80, 0]].map(([x, y, a, i]) => at(x, y, 1, leaf(10, 4.800, i ? '#3f9a78' : GREEN), a - 10)).join('') + C(17.500, 12, 2.500, INK) + C(18, -6, 2.500, INK) + C(9, 21, 2.300, INK), 0, m < 0)).join('');
    const jug = L('M41 17C53 15 55 31 44 37', CLAY, 4.500) + P('M22 6H38L36 14C36 18 38 20 42 24 52 34 48 58 38 62H22C12 58 8 34 18 24 22 20 24 18 24 14z', CLAY) + R(19.500, 4, 21, 4.500, '#8f3a1f', 2.200) + R(20, 60, 20, 4, '#8f3a1f', 2) + L('M15 29.500C22 27 38 27 45 29.500', '#e8a27a', 1.700) + L('M15.500 54C22 56 38 56 44.500 54', '#e8a27a', 1.700);
    const pane = w => R(9, 11, 42, 58, '#24407f', 7) + spark(16, 19, 2.600, CREAM) + spark(44, 21, 2, CREAM) + spark(23, 16, 1.500, CREAM), rim = w => `<rect x="${7 + w / 2}" y="${9 + w / 2}" width="${46 - w}" height="${62 - w}" rx="7" fill="none" stroke="${BLUE}" stroke-width="${w}"/>`;
    return {
      ink: INK, suits: [GREEN, RED, BLUE], F: '#9d6717',
      bam: candle, dot: donut, bird: dove,
      bams: { 9: lamp(31.500, 45, 1.060, DARK, [GREEN, BLUE, RED, GREEN, BLUE, GREEN, RED, BLUE, GREEN]) },
      crak: () => dreidel + glyph('萬', 31, 52, 20, CREAM), crakSm: at(4.500, 13, .84, dreidel + glyph('萬', 31, 52, 21, CREAM)),
      dots: { 1: gelt },
      wind: (l, x, y, z, sm) => (sm ? letter(l, x, 44, 40, BLUE) + flame(x, 9.500, 1.350) : letter(l, x, 40.500, 34, BLUE) + flame(x, 10.500, 1.300)), windInk: INK,
      green: at(2.700, 2, .91, wreath) + glyph('發', 30, 33.500, 26, GREEN), greenSm: at(30, 40, 1, at(-30, -34, 1, at(2.400, 2.700, .92, wreath) + glyph('發', 30, 34, 28, GREEN))), red: jug + glyph('中', 30, 42, 24, CREAM),
      soap: pane() + lamp(30, 33.500, .62, GOLD, [CREAM]) + rim(4.500), soapY: 63.500, soapZ: 12.500, soapInk: CREAM, soapSm: pane() + lamp(30, 40, .7, GOLD, [CREAM]) + rim(7),
      cap: jester(BLUE, '#5f8be0', BLUE, '#5f8be0', [1, 2, 3].map(() => C(0, 0, 5, GOLD) + six(0, 0, 3.400, INK, .34)), R(9.500, 47.500, 41, 8.500, INK, 4) + [16.500, 25.500, 34.500, 43.500].map(x => C(x, 51.700, 1.700, GOLD)).join(''), six(22.700, 37, 4.200, CREAM, .3) + six(37.300, 37, 4.200, CREAM, .3)),
      jokerSm: '#ffe08a',
      blooms: [
        L('M0 21V4', GREEN, 2.200) + at(0, 21, 1, leaf(22, 4.500, GREEN), -24) + at(0, 21, 1, leaf(22, 4.500, GREEN), 24) + P('M0 3C-9-1-18 2-16 9-13 14-4 9 0 3 4 9 13 14 16 9 18 2 9-1 0 3z', '#4a5fc9') + P('M0 4C-7 0-9-13 0-20 9-13 7 0 0 4z', '#7f8ee6') + P('M0 3C-4 5-6 12 0 17 6 12 4 5 0 3z', '#5b6fd6') + P('M0 4C-1.500 6-1.500 10 0 12 1.500 10 1.500 6 0 4z', GOLD),
        petals(6, 21, 11, RED, .1) + petals(6, 16, 6, '#dc5a72', .1) + C(0, 0, 6, CREAM) + C(0, 0, 4.500, INK) + around(12, C(0, -6, 1, INK)),
        petals(6, 21, 9, '#fff', .75).replace(/fill="[^"]*"/g, `fill="#fff" stroke="${SKY}" stroke-width="1.400"`) + around(6, L('M0-3V-13', SKY, 1.300)) + around(6, L('M0 0V-6.500', GREEN, 1.100) + E(0, -7.500, 2.200, 1.200, GOLD), 30) + C(0, 0, 1.900, GREEN),
        around(5, P('M0 0C-8-4-11-13-5.500-19.500-3-21-1-19.500 0-18 1-19.500 3-21 5.500-19.500 11-13 8-4 0 0z', '#f8c4d6')) + around(5, P('M0 0L-3.500-9 0-12 3.500-9z', '#e8799f')) + around(10, L('M0-2V-8', RED, .9) + C(0, -9, 1.200, GOLD), 18) + C(0, 0, 2.600, RED),
      ],
    };
  } };
