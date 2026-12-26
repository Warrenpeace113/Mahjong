/* Nature: Bams are leaves, Craks are toadstools, Dots are berries */
Sets.nature = { name: 'Nature', says: 'Bams are leaves, Craks are toadstools and Dots are berries.',
  falls: K => ['#8fbf5a', '#d9a441', '#6d9a35'].map(c => K.at(0, 9, 1, K.leaf(18, 9, c, '#ffffff66'))), // what drifts over the menus
  look: { face: '#f8f6e4', rim: '#7d5231', lining: '#f8f6e4', gloss: '#ffe7c033', hair: '#0000', table: '#4d6b35', deep: '#334923', well: '#1f2f14', teal: '#ffd98a',
  back: () => Kit.back('#a8713f', `<rect width="60" height="80" fill="#a8713f"/><g fill="none" stroke="#7d5231">${[5, 10, 16, 21, 27, 34, 40, 47, 55, 63].map((r, i) => `<ellipse cx="${25 + i * .5}" cy="${36 - i * .3}" rx="${r}" ry="${(r * 1.15).toFixed(1)}" stroke-width="${i % 3 ? 1.5 : 2.6}"/>`).join('')}</g><circle cx="25" cy="36" r="2" fill="#7d5231"/><path d="M27 39L47 61M23 32L15 20" stroke="#5f3b20" stroke-width="1.600" stroke-linecap="round"/>`) },
  draw({ P, L, C, O, E, R, at, around, star, leaf, petals, glyph, letter, jester }) {
    const GREEN = '#3c7d2c', RED = '#c6382a', BERRY = '#3b5fae', INK = '#4a2f1c', CREAM = '#fffaea', BARK = '#7d5231', MOSS = '#86ad4e', SUN = '#f2b32f', DARK = '#255a1f', TAN = '#ecd6ac';
    const LEAVES = [GREEN, '#d9622b', '#6d9a35'], blade = (c, k) => at(0, 9, 1, leaf(21, 10.500, LEAVES[k])) + L('M0 12V-8M0 4L-3.200 .6M0 4L3.200 .6M0-1L-3-4.400M0-1L3-4.400', CREAM, .9) + L('M0 9.500V12', LEAVES[k], 1.6);
    const berry = c => C(0, 0, 10, c) + E(-4.500, -4.500, 2.600, 1.500, '#ffffff8c', -40) + star(0, 1, 5.200, '#2a1f38', 5, .5) + star(0, 1, 2.600, c, 5, .5);
    const shroom = P('M23 57h16c0 7 1.500 13 4.500 19h-25C21.500 70 23 64 23 57z', TAN) + P('M23.500 60C27 63 35 63 38.500 60l.4 4c-4 2.500-11.500 2.500-15.800 0z', '#d4b57e') + P('M6 59C5 45 17 38 31 38S57 45 56 59C46 63.500 16 63.500 6 59z', RED) + [[13, 51, 3], [49, 51, 3], [19.500, 43.500, 2.300], [42.500, 43.500, 2.300], [15, 58, 1.800], [47, 58, 1.800]].map(([x, y, r]) => C(x, y, r, CREAM)).join('') + L('M12 76c0-3-1-5-2.500-6.500M15 76c0-4 1-6 2-7.500M46 76c0-4 .5-6 1.500-7.500M49.500 76c0-3 1-5 2.500-6', GREEN, 1.8);
    const nest = at(31, 51, 1, E(0, 3, 22, 18, '#6a4325') + [[-10, 2, -14], [10, 2, 14], [0, -3, 0], [-1, 9, 0]].map(([x, y, a]) => E(x, y, 6.600, 8.800, '#6fb4dd', a) + C(x - 2, y - 4, .9, BERRY) + C(x + 2, y - 1, .8, BERRY) + C(x - 1, y + 2, .7, BERRY)).join('') + L('M-22 2C-20 18-8 22 0 21.500S20 18 22 2M-21 6C-16 17-8 19 0 18S16 17 21 6M-19 12C-10 21 10 21 19 12M-20-2C-22 8-12 15-4 17M20-2C22 8 12 15 4 17M-15 17L-24 13M14 18l10-3M-22-1L-26-5M22-1l3-5', '#a87442', 1.7) + L('M-20 9C-12 17 12 17 20 9M-12 18.500l6 4M9 19l8 2', '#c99a63', 1.3));
    const humming = P('M28 40C21 33 17 22 21 8 29 14 34 25 34 37z', '#9fcfc3') + P('M31 38C27 28 29 16 39 6c6 10 6 21 0 32z', '#2f8f7c') + L('M32.500 33C31.500 25 34 17 38 11M36 33C38 26 39.500 19 39 11', '#9fcfc3', 1) + P('M14 54L3 70l7-1 1 6 9-14z', DARK) + P('M43 35C41 28 32 28 29 34 26 43 20 51 10 60 24 60 37 54 41 45 43 41 44 38 43 35z', '#2f8f7c') + P('M43 36c1 6-2 12-6 15-4-2-5-8-2-13 2-3 6-4 8-2z', CREAM) + P('M43.500 36c0 4-2 7-5 8-3-2-3-6-1-8.500z', RED) + C(38, 33.500, 1.700, INK) + C(38.500, 33, .6, CREAM) + L('M43 34L53 28.500', INK, 1.700);
    const bloom = at(55, 26.500, 1, P('M-3 3C-6-3-3-9 4-13L8 1C5 6 0 6-3 3z', '#e8643c') + P('M-3 3c-4-1-6-5-4-7 2 0 5 2 4 7zM-3 3c-3 3-3 6 0 7 2-2 3-4 0-7z', '#f28a5f')) + L('M58 14C59 9 57 4 53 3', GREEN, 2) + at(54, 4, .8, leaf(12, 7, GREEN, MOSS), -100);
    const crown = [[30, 24, 17], [15, 30, 10], [45, 30, 10], [19, 17, 10], [41, 17, 10], [23, 41, 9], [37, 41, 9]];
    const land = (y = 0) => R(9, 11, 42, 58, '#d7ecf7', 7) + P('M9 52L22 33 29 42 38 27 51 46V60H9z', '#7f9fc0') + P('M38 27l5.500 8-3 2-2.500-2.200-3 2.400-3.300-1.600zM22 33l4 5.200-2.200 1.400L22 38l-2.600 1.500-1.300-1z', CREAM) + P('M9 53C18 49 25 54 33 52S46 49 51 52V62a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7z', '#5c9bd0') + L('M15 59h9M29 63h10M37 57.500h7', '#b8dcf0', 1.5), pines = P('M11 56l3.500-10L18 56zM15 58l3-8 3 8zM42 57l3-9 3 9z', DARK);
    const rim = w => `<rect x="${7 + w / 2}" y="${9 + w / 2}" width="${46 - w}" height="${62 - w}" rx="7" fill="none" stroke="${BERRY}" stroke-width="${w}"/>`;
    return {
      ink: INK, suits: [GREEN, RED, BERRY], F: '#a8571f',
      bam: blade, dot: berry, bird: bloom + humming,
      crak: () => shroom + glyph('萬', 31, 50.500, 20, CREAM), crakSm: at(4.500, 15, .82, shroom + glyph('萬', 31, 50.500, 20, CREAM)),
      dots: { 1: nest },
      wind: (l, x, y, z) => at(x, y, z / 37, letter(l, 0, 0, 37, BARK) + at(13, -24.500, 1, leaf(10, 6, GREEN, MOSS), 50) + at(13, -24.500, 1, leaf(8, 5, MOSS), -8)),
      green: R(26, 45, 8, 19, BARK, 2) + L('M30 52l7-6M30 55l-7-5', BARK, 3) + crown.map(([x, y, r]) => C(x, y, r, GREEN)).join('') + [[12, 26], [20, 11], [47, 25], [41, 11], [17, 41], [44, 40]].map(([x, y]) => L(`M${x} ${y}q2.500-2 5 0`, MOSS, 1.7)).join('') + glyph('發', 30, 27, 26, CREAM),
      red: L('M12 27L4 22M9 39H2M12 50l-7 6M48 27l8-5M51 39h7M48 50l7 6M25 9L20 3M35 9l5-6', INK, 2) + E(30, 14, 11, 9, INK) + C(24.500, 11, 1.800, CREAM) + C(35.500, 11, 1.800, CREAM) + E(30, 38, 21, 24.500, RED) + [[16, 25], [44, 25], [12, 41], [48, 41], [20.500, 54.500], [39.500, 54.500]].map(([x, y]) => C(x, y, 3.400, INK)).join('') + glyph('中', 30, 39, 29, CREAM),
      soap: land() + pines + rim(4.500), soapY: 26.500, soapSm: land() + pines + rim(7),
      cap: jester(GREEN, '#5d9636', GREEN, '#5d9636', [1, 2, 3].map(() => C(0, 1.500, 4, '#c98b46') + P('M-5 .8C-5-4.500 5-4.500 5 .8z', BARK) + L('M0-3.500V-5.500', BARK, 1.600)), R(9, 47, 42, 9, BARK, 4.500) + L('M15 50.500h9M30 53h12M20 53.500h4M38 50h7', '#a8713f', 1.300), L('M10 27C12 34 14 41 17 46M50 27C48 34 46 41 43 46M30 18V46M30 26l-5 4M30 26l5 4M30 34l-7 5M30 34l7 5', '#b8d58a', 1.200)),
      jokerSm: '#ffdf8c',
      blooms: [
        petals(13, 21, 3.600, '#fff', .1).replace(/fill="#fff"/g, 'fill="#fff" stroke="#c9b98e" stroke-width="1"') + C(0, 0, 7, SUN) + around(7, C(0, -4.300, 1, '#c97f15')) + C(0, 0, 1.300, '#c97f15'),
        petals(4, 21, 17, '#e4572e') + petals(4, 18, 9, '#f07a4c', 0, 45) + C(0, 0, 5.500, INK) + around(10, C(0, -7.300, 1.100, INK)) + around(6, L('M0 0V-4', '#b8d58a', 1)),
        at(0, 1, 1, P('M-1 0C-6-4-15-10-13-17-9-22-1-17 0-8 1-17 9-22 13-17 15-10 6-4 1 0z', '#7450ae') + P('M0-1C-9-5-19-2-19 5-17 11-6 9 0 1 6 9 17 11 19 5 19-2 9-5 0-1z', '#9675cc') + P('M0-1C-8 4-11 14-6 19-2 21 2 21 6 19 11 14 8 4 0-1z', '#8a63c4') + L('M0 2V13M-3 3L-6 12M3 3L6 12M-5 0L-13 3M5 0L13 3', '#4c2f80', 1.200) + C(0, 0, 3, SUN)),
        at(0, -4, 1, L('M0 0V24', GREEN, 2.200) + around(18, L('M0-3V-16', '#9aa7a0', .8) + L('M0-16L-2.600-19M0-16V-20M0-16L2.600-19', '#8fa0a8', 1)) + around(12, L('M0-3V-10', '#9aa7a0', .8) + C(0, -11, 1.300, '#c3cdd0'), 10) + C(0, 0, 3.600, BARK)) + at(0, 20, 1, leaf(14, 6, GREEN), 60) + at(0, 20, 1, leaf(14, 6, GREEN), -60),
      ],
    };
  } };
