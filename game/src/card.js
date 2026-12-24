/* ---------- The house card ----------
   An original card of hands written for this game. Hands you add yourself use the same
   patterns: see cards.js.

   How a pattern reads:
     a b c     three different suits (which one is which is up to the player)
     1111a     four of a number in suit a
     DDDa      dragons that go with suit a (Green=Bam, Red=Crak, Soap=Dot)
     F  N E W S   flowers and winds
     w         any one wind, the same one throughout
     0         soap, used as a zero
     DDD       with no letter: any one dragon
     #         one more number that varies on its own (x: 'any' 'even' 'odd' '369', or 'in'
               for one of the numbers already in the hand)
     A mixed group such as 246a or NEWS is a set of single tiles.
   rel: 'fix'  the digits are the real numbers
        'run'  1 2 3... means any numbers in a row
        'like' 1 means any one number ('even', 'odd' and '369' narrow it down)
   up: true  = sets may be exposed (X on the card)
       false = keep it concealed (C on the card)                              */
const HOUSE = { name: 'House card', sections: ['2027', 'Evens', 'Odds', 'Runs', 'Match-ups', '3-6-9', 'Winds & dragons', 'Quints', 'Singles & pairs'],
lines: [
  // 2027
  { s: 0, name: 'Midnight Toast', p: 'FFFF 222a 000 7777a', rel: 'fix', up: true, v: 25, note: 'One suit. Soap is the zero.' },
  { s: 0, name: 'Auld Lang Syne', p: 'FFF 2027a 222b 7777c', rel: 'fix', up: true, v: 30, note: 'Three suits. 2027 is four single tiles.' },
  { s: 0, name: 'New Year’s Eve', p: 'NN EEE 222a 000 777b', rel: 'fix', up: true, v: 30, note: 'Two suits. N and E are for New and Eve.' },
  // Evens
  { s: 1, name: 'Even Steven', p: 'FF 222a 444a 666b 888b', rel: 'fix', up: true, v: 25, note: 'Two suits.' },
  { s: 1, name: 'Carpool', p: '22a 22b 4444c 666c 888c', rel: 'fix', up: true, v: 35, note: 'Three suits. Two pairs of 2s ride along.' },
  { s: 1, name: 'Suspension Bridge', p: 'FFFF 2222a 46a 8888a', rel: 'fix', up: true, v: 35, note: 'One suit. The 4 and the 6 are singles.' },
  { s: 1, name: 'Pep Squad', p: 'FF 2468a DDDDb DDDDc', rel: 'fix', up: true, v: 40, note: '2, 4, 6, 8 in one suit, dragons of the other two.' },
  { s: 1, name: 'Eight Track', p: '246a 888a 8888b 8888c', rel: 'fix', up: true, v: 40, note: 'Three suits. 2, 4 and 6 are singles.' },
  // Odds
  { s: 2, name: 'Odd Socks', p: '111a 333a 555b 777b 99c', rel: 'fix', up: true, v: 25, note: 'Three suits.' },
  { s: 2, name: 'Nine to Five', p: 'FFFF 9999a 777a 555a', rel: 'fix', up: true, v: 25, note: 'One suit.' },
  { s: 2, name: 'Stepping Stones', p: '1111a 33b 55b 77b 9999a', rel: 'fix', up: true, v: 40, note: 'Two suits, three pairs in the middle.' },
  { s: 2, name: 'Odd Job', p: '13579a 1111b 99b DDDb', rel: 'fix', up: true, v: 30, note: 'Two suits. The dragons match the second one.' },
  { s: 2, name: 'Lucky Sevens', p: 'F 1359a 777a 777b 777c', rel: 'fix', up: true, v: 35, note: 'Three suits. 1, 3, 5 and 9 are singles.' },
  // Runs
  { s: 3, name: 'Leapfrog', p: '111a 3333a 222b 4444b', rel: 'run', up: true, v: 25, note: 'Any four numbers in a row, two suits.' },
  { s: 3, name: 'Rainbow', p: 'FF 1111a 2222b 3333c', rel: 'run', up: true, v: 25, note: 'Any three numbers in a row, three suits.' },
  { s: 3, name: 'Paper Chain', p: '111a 222a 333b 444b 55c', rel: 'run', up: true, v: 25, note: 'Any five numbers in a row, three suits.' },
  { s: 3, name: 'Club Sandwich', p: 'FF 11a 2222a 3333a 44a', rel: 'run', up: true, v: 35, note: 'Any four numbers in a row, one suit.' },
  { s: 3, name: 'Hammock', p: 'FFF 1111a 234a 5555a', rel: 'run', up: true, v: 30, note: 'Any five numbers in a row, one suit. The middle three are singles.' },
  { s: 3, name: 'Bunk Beds', p: 'FF 11a 22a 1111b 2222b', rel: 'run', up: true, v: 30, note: 'Any two numbers in a row, the same two in both suits.' },
  { s: 3, name: 'Seven-Day Week', p: '1234567a DDDb DDDDc', rel: 'run', up: true, v: 30, note: 'Any seven in a row, dragons of the other two suits.' },
  // Match-ups
  { s: 4, name: 'Copycats', p: 'FF 1111a 1111b wwww', rel: 'like', up: true, v: 25, note: 'Any one number in two suits, and any one wind.' },
  { s: 4, name: 'Pen Pals', p: 'FFFF 111a DDDa 1111b', rel: 'like', up: true, v: 25, note: 'Any one number in two suits. The dragons match the set of three.' },
  { s: 4, name: 'Triplets', p: '1111a 1111b 1111c DDa', rel: 'like', up: true, v: 40, note: 'Any one number in all three suits, any pair of dragons.' },
  { s: 4, name: 'Matchmaker', p: '11a DDa 111b DDDb 1111c', rel: 'like', up: true, v: 35, note: 'Any one number in three suits, dragons to match two of them.' },
  { s: 4, name: 'Same Old News', p: 'F 111a 111b 111c NEWS', rel: 'like', up: false, v: 35, note: 'Any one number in all three suits. NEWS is four singles. Keep it all hidden.' },
  // 3-6-9
  { s: 5, name: 'Waltz', p: 'FFFF 333a 6666b 999a', rel: 'fix', up: true, v: 25, note: 'Two suits. The 6s are the odd one out.' },
  { s: 5, name: 'Times Table', p: '33a 33b 666c 999c DDDDc', rel: 'fix', up: true, v: 40, note: 'Three suits. The dragons match the 6s and 9s.' },
  { s: 5, name: 'Hat Trick', p: '333a 333b 333c 66a 999a', rel: 'fix', up: true, v: 35, note: 'Three suits. Every 3 set, with 6s and 9s to match one of them.' },
  { s: 5, name: 'Cloud Nine', p: 'FF 36a 999a 9999b 999c', rel: 'fix', up: true, v: 35, note: 'Three suits. The 3 and the 6 are singles.' },
  // Winds & dragons
  { s: 6, name: 'Weathervane', p: 'www 1111a 222a 3333a', rel: 'run', up: true, v: 25, note: 'Any one wind, any three numbers in a row, one suit.' },
  { s: 6, name: 'Four Corners', p: 'FF NNN EEE WWW SSS', rel: 'fix', up: true, v: 30, note: 'All four winds.' },
  { s: 6, name: 'Dragon Parade', p: 'FF DDDa DDDb DDDc www', rel: 'fix', up: true, v: 30, note: 'All three dragons and any one wind.' },
  { s: 6, name: 'Compass Rose', p: 'FFFF NEWS DDDa DDDb', rel: 'fix', up: true, v: 30, note: 'Any two dragons. NEWS is four singles.' },
  { s: 6, name: 'Nor’easter', p: 'NNN EEE DDa DDDb DDDc', rel: 'fix', up: true, v: 35, note: 'North, East and all three dragons.' },
  { s: 6, name: 'Windmill', p: 'NN EE WW SS 111a 111b', rel: 'like', up: true, v: 45, note: 'A pair of every wind, any one number in two suits.' },
  // Quints
  { s: 7, name: 'Countdown', p: '11111a 1111b 111c FF', rel: 'like', up: true, v: 40, note: 'Any one number: five, four, three, then two flowers.' },
  { s: 7, name: 'High Five', p: 'FFFFF 555a 555b 555c', rel: 'fix', up: true, v: 40, note: 'Five flowers and only 5s, in all three suits.' },
  { s: 7, name: 'Standing Room Only', p: '11111a 222a 333a DDDa', rel: 'run', up: true, v: 45, note: 'Any three numbers in a row, one suit, matching dragons.' },
  { s: 7, name: 'Five Alarm', p: 'NEWS 11111a 11111b', rel: 'like', up: true, v: 50, note: 'Any one number in two suits. NEWS is four singles.' },
  // Singles & pairs
  { s: 8, name: 'Noah’s Ark', p: 'FF 11a 22a 33a 44a 55a DDa', rel: 'run', up: false, v: 50, note: 'Any five numbers in a row, one suit, matching dragons.' },
  { s: 8, name: 'Odd Couples', p: 'FF 11a 11b 11c DDa DDb DDc', rel: 'like', up: false, v: 50, note: 'Any one number in all three suits, each with its dragon.' },
  { s: 8, name: 'Double Dates', p: 'FF 11a 22a 33a 11b 22b 33b', rel: 'run', up: false, v: 50, note: 'Any three numbers in a row, the same three in two suits.' },
  { s: 8, name: 'The Whole Nine Yards', p: 'F 123456789a NEWS', rel: 'fix', up: false, v: 50, note: 'One suit. Fourteen different tiles.' },
  { s: 8, name: 'Extra! Extra!', p: 'FF NEWS 2027a 2027b', rel: 'fix', up: false, v: 60, note: 'Two suits. Soap is the zero.' },
] };
