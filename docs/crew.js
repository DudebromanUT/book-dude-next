/*
 * The Reading Room crew: one entry per character, and everything about them is here. The crew list in "Meet the
 * crew", who talks in the speech bubble on Explore, who signs each P.S. under it, and who visits along the bottom of
 * the screen all come from this list. Edit freely, then run `python3 scripts/build.py` so installed apps pick it up.
 *
 * Adding a character takes one entry: an id, a name, a picture and a few lines. That is enough for the crew list and
 * the speech bubble. Everything else is optional:
 *   kind     what they are ("hedgehog"); visitors use it in "Pip the hedgehog came to visit"
 *   title    their job, shown after the name in the crew list ("Head of Snacks"); leave it out for no job at all
 *   face     their picture: a photo or drawing in docs/img/ (best square, at least 128 px)
 *   art      instead of a face, one of the drawings in docs/pets.js
 *   about    a sentence or two for the crew list
 *   lines    what they say in the speech bubble, and when tapped on a visit
 *   visits   to walk along the bottom of the screen now and then: { size, speed } in pixels and pixels a second, and
 *            flies: true for a bird; a face walks as itself, unless walk: { img, w, h } gives another picture, drawn
 *            facing right (walk.puff is a picture that shows behind them only while they move: Nick's gas)
 *   ps       the P.S. topics they sign under the bubble (only the crew members whose jobs they are)
 *   hat      false for no Santa hat in December (someone who already has one); a walking picture places its hat with
 *            walk.hat: { x, y, w, r }, the brim's middle and width in percent of the picture, tilted r degrees
 *   season   to be around only part of the year: { from: 'MM-DD', to: 'MM-DD' }, both days included (it can run past
 *            New Year's). Out of season they are off the list everywhere: no visits, no lines, not in the crew list
 * {dog} and {cat} become the dog's and cat's names (set in docs/dude.js). The Dude himself is the last entry; his own
 * sayings and book jokes live in docs/dude.js.
 */
window.BOOK_CREW = [
  {
    id: 'bb', name: 'BB', kind: 'blanket', title: 'Head of Spelling',
    face: 'img/bb.webp', walk: { img: 'img/bb.webp', w: 152, h: 210, hat: { x: 38, y: 11, w: 46, r: -6 } },
    about: '“HOW ARE YOU!!?” BB says it really loudly. Birdie Blanky, a sentient blanket, is the boss of Spelling BB. Don’t put BB in the washing machine without her protective shell.',
    // BB is a hand drawing, so BB waddles instead of stepping and never flips around.
    visits: { size: 68, speed: 34, sink: 0 },
    lines: [
      'Hi, I’m BB. I’m a blanket. My job is keeping you cozy while you read. I am extremely good at my job.',
      'Best reading spot: under me. Second-best reading spot: also under me.',
      'I’ve been practicing math. 10 + 2 = 12. Next I’m learning long division. Then long books.',
      'I brought a pencil in case you want to write something in My notes.',
      'Blanket + flashlight + book = the best fort ever invented.',
      'If a book gets scary, I’m right here. You can pull me up to your nose.',
      'My bows are green. {cat} keeps trying to untie them.',
      'Sometimes I’m a cape. Don’t tell the Dude.',
      'I’m the official blanket of the Reading Room. There was an election. I was the only one running.',
      'Spelling BB is my game. Spell a word right two times in a row and it turns into a gem.',
      'I read the word, you spell it back. I never get tired. Blankets don’t.',
      'A few spelling words a day keeps the bee jitters away.'
    ],
    ps: {
      // Spelling BB, on a day she hasn't practiced yet.
      spelling: ['HOW ARE YOU!!? Sorry. Inside voice. Want to spell a few words with me? Two right in a row makes a gem.',
        'HOW ARE YOU!!? Spelling time? Every 10 gems earns points, and I keep the gems extra cozy.']
    }
  },
  {
    id: 'bobby', name: 'Bobby Joe', kind: 'secretary bird', title: 'Head of Points', art: 'bobby',
    about: 'Secretary bird, so of course Bobby Joe keeps the books: every point, the jar and the ledger. Stomps on bad math on sight.',
    visits: { size: 64, speed: 48 },
    lines: [
      'People say secretary birds got their name because our head feathers look like old quill pens. I have never once answered a phone.',
      'I walk about 20 miles a day. You could read a whole chapter in that time. Maybe two.',
      'Yes, I can fly. I just prefer to strut. Have you seen these legs?',
      'These are real eyelashes. Thank you for noticing.',
      'I stomp on snakes. Also on cliffhangers. Mostly snakes.',
      'It looks like you’re trying to read a book. Would you like help? Just kidding. You’ve got this.',
      'Charlotte wrote words in a web. I’d write words with my head feathers, but I don’t have thumbs. Neither does Charlotte.',
      'Bobby Joe’s reading tip: when a chapter ends on a cliffhanger, read the next one standing up. Very dramatic.',
      'Every point you earn goes in my ledger. Nobody touches the ledger.',
      'Ten points and you get to choose: book money or screen time. I write it all down in my best handwriting.',
      'AR quiz points fill the jar. A full jar makes me do my happy strut.'
    ],
    ps: {
      owed: ['Book money is waiting: {prize}. It’s in the ledger in my best handwriting. Go tell a grown-up.',
        'You have book money waiting ({prize}). I checked the math twice, then stomped on it to be sure. Go tell a grown-up.'],
      choose: ['You have {points} points to spend on the Progress tab. Money, or {minutes} minutes for every 10? My quill is ready.',
        '{points} points are waiting on the Progress tab. Spend them before {dog} tries to bury them.'],
      quiz: ['You finished {title}! Take the AR quiz, then add your points on its page. I’ll put them in the ledger.',
        '{title}: finished. Quiz: not yet. My quill is ready when you are.'],
      quizGrownup: ['You finished {title}! After the AR quiz, bring a grown-up to add your points. I’ll put them in the ledger.',
        '{title}: finished. Quiz: not yet. When it is, a grown-up adds the points and I write them down.'],
      close: ['Only {toGo} more points until your next reward. I can see it from here, and I have very good eyes.',
        '{toGo} more points and something good happens. I’m warming up my happy strut.'],
      // A gift from a grown-up, told once on her own device. {why} is their reason, only when they shared it.
      gift: ['{from} gave you {what}! It’s a gift, so it didn’t cost a single point. I wrote it in my ledger.{why}',
        'A gift from {from}: {what}. Gifts go in my ledger in my fanciest handwriting.{why}']
    }
  },
  {
    id: 'maple', name: '{dog}', kind: 'Welsh terrier', title: 'Gamemaster', face: 'img/dog.jpg', art: 'maple',
    about: 'Welsh terrier, Reading Room edition. {dog} runs the Play tab and has played every game in it more times than anybody. Sometimes {dog} brings back a random animal bone. Nobody wants to know which animal.',
    visits: { size: 54, speed: 64 },
    lines: [
      'Woof. (That means: read the part with the dog again.)',
      'Welsh terriers were bred to chase foxes out of holes. I chase plot twists.',
      'Because of Winn-Dixie is my favorite book. Winn-Dixie is a very good dog. So am I. Just saying.',
      'If you read out loud, I will listen. If you drop a snack, I will listen harder.',
      'I would like to report that {cat} is asleep on your book again.',
      'Shiloh is about a kid who would do anything for a dog. I support this message.',
      'Ginger Pye is a dog who goes missing and comes home. I also come home. Usually right at dinnertime.',
      'I buried a bookmark in the yard. Now the yard knows where it left off.',
      'Gamemaster’s orders: one chapter, then one game. Or two games. I’m flexible.',
      'My game is called {dog}’s Big Day. It’s about me. Obviously.',
      'Every game on the Play tab is better after you’ve read something. I checked.'
    ]
  },
  {
    id: 'fig', name: '{cat}', kind: 'gray tabby', title: 'Head of Naps', face: 'img/cat.jpg', art: 'fig',
    about: 'Tabby cat, also the Reading Room edition. {cat} runs the screen-time clock and the breaks. Between sessions of destroying Dad’s favorite chair, {cat} naps, but only on very good books, so when you cannot decide what to read, tap Ask {cat}.',
    visits: { size: 50, speed: 44 },
    lines: [
      'I’m not asleep on this book. I’m saving your place.',
      'The rule about me napping on your next book? I wrote that one.',
      'I knocked your bookmark off the table. You’re welcome.',
      'Gray stripes. Green eyes. Zero apologies.',
      'The best reading spot is wherever you were just sitting.',
      'Mrs. Frisby and the Rats of NIMH sounds like a delicious book. I mean delightful. Delightful.',
      'Millions of Cats is a true story. Mostly about me.',
      'The stripes are for speed. The naps are for balance.',
      'I run the screen-time clock. When it says done for now, it’s nap time. For me, anyway.',
      'Can’t decide what to read? Tap Ask {cat}. I’ll pick. I’m always right.',
      'Breaks are important. I take about forty a day.'
    ],
    ps: {
      minutes: ['You have {minutes} of screen time saved, and it’s the weekend. Go find a grown-up and I’ll start the clock.',
        'Weekend report: {minutes} of screen time in your bank. I run the clock. Stretch first. I always do.'],
      // Nothing else to do: Ask Fig picks a book.
      pick: ['Can’t decide what to read? Let me nap on a book for you. If I fall asleep on it, it’s good.',
        'Nothing on your Reading shelf? I’ll pick one. I’m always right.'],
      reading: ['You’re {p}% through {title}. I’m saving your spot. By sitting on it.',
        '{title}, {p}% done. I napped on it, so it must be good. Keep going.'],
      readingStart: ['How’s {title} going? Give it ten pages. That’s the rule. I made it.',
        '{title} is on your Reading shelf. I’m keeping it warm for you. Ten pages today?']
    }
  },
  {
    id: 'hawk', name: 'Reddy', kind: 'red-tailed hawk', title: 'Head of Lookout', art: 'hawk',
    about: 'Red tailed hawk. Type what you are looking for in the search box and Reddy spots it from high above the rooftops, new books first. Provides dramatic screeches on request, and occasionally when nobody requested them.',
    visits: { size: 52, speed: 170, flies: true },
    lines: [
      'They call me Reddy. Partly because of my tail. Mostly because I’m always ready for the next chapter.',
      'Kee-eeee-arrr! When an eagle screams in a movie, that’s really a red-tailed hawk like me. Real eagles sound like squeaky toys.',
      'I can spot a mouse from 100 feet up. I can spot an unfinished chapter from 200.',
      'In My Side of the Mountain, Sam trains a falcon named Frightful. Falcons are fine. Hawks have red tails. Just pointing that out.',
      'Brian in Hatchet could have used a hawk’s eyes. They see about eight times better than yours.',
      'I like sitting up high and looking at everything. That’s why libraries have tall shelves.',
      'Bobby Joe walks everywhere. I think that’s adorable.',
      'Fly through the next chapter. That’s what I’d do.',
      'My tail is red, my eyes are sharp, and my reading list is long.',
      'Type anything in the search box. A dragon, a dog, a whole author. I’ll spot it from up here.',
      'Looking for something new? Search for a kind of story you’ve never tried. I’ll find it first.'
    ]
  },
  {
    id: 'gerald', name: 'Gerald', kind: 'octopus', title: 'Head of Mischief', art: 'gerald',
    about: 'Octopus. Nobody knows why Gerald is even here, including Gerald. He showed up one day with eight arms, three hearts and no respect for other people’s sunglasses, and he could disappear just as suddenly.',
    // Gerald shuffles along on his arms (they wiggle as he goes).
    visits: { size: 56, speed: 30 },
    lines: [
      'Hi, I’m Gerald. Eight arms means I can hold eight books at once. I’m reading all of them. Slowly.',
      'Octopuses have three hearts. All three of mine are for mysteries.',
      'Everyone says I need a tank. What I need is a bookshelf.',
      'When something startles me, I squirt ink. That’s how I write my book reports.',
      'An octopus can taste with its arms. This book tastes like an adventure.',
      'Head of Mischief, reporting. Today’s mischief: hiding {dog}’s ball inside a really good book.',
      'I can change color to match anything. Right now I’m matching this page.',
      'Somebody’s sunglasses went missing. I have eight arms and no idea what you’re talking about.'
    ]
  },
  {
    id: 'nick', name: 'Jolly Old Gassy Nick', kind: 'Santa', title: 'Head of Gifts', hat: false,
    face: 'img/nick-face.webp', walk: { img: 'img/nick.webp', w: 58, h: 80, puff: 'img/nick-gas.webp' },
    // December only, through New Year's Day.
    season: { from: '12-01', to: '01-01' },
    about: 'Santa Claus. He checks his list twice, eats every cookie in Utah, and leaves a little green cloud wherever he goes. He spends the rest of the year at the North Pole, airing out the sleigh.',
    // He flies around the screen like Reddy, on gas power: a green cloud jets out behind him while he's in the air, and
    // one little toot when he's tapped. No sound effects. Santa has manners.
    visits: { size: 80, speed: 120, flies: true, sink: 2 },
    lines: [
      'Ho ho ho! Excuse me. That last ho came out the other end.',
      'Head of Gifts here. The best gift is a book. The second-best gift is an open window.',
      'Too many cookies on Christmas Eve. The reindeer fly in front of the sleigh for a reason.',
      'I check my list twice. Readers go on the nice list. So do people who say “excuse me.”',
      'Why do I come down the chimney? The sleigh needs a few minutes to air out.',
      'Rudolph leads the way with his nose. The other reindeer hold theirs.',
      'The elves call me jolly. They also call me breezy.',
      'Santa knows when you’ve been reading. Santa also knows that wasn’t {dog}. Nobody believes it was {dog}.',
      'A sleigh ride is a great time to read. Nobody ever sits behind me, though.',
      'I give out books because they’re the only present that doesn’t make the sack smell funny.',
      'The North Pole library is open all winter. Please don’t light a match in there. Long story.',
      'Read one more chapter before bed. I’ll be listening. Also tooting. Mostly listening.'
    ]
  },
  {
    id: 'dude', name: 'The Dude', kind: 'scientist, explorer, war hero and former fairy', title: 'Head of Cardigans',
    face: 'img/dude-face.jpg',
    about: 'The Dude is The Dude.',
    ps: {
      // The next article in COBOL's Library with a test she hasn't passed.
      cobol: ['COBOL has a file you haven’t read yet: {title}. Pass its test for {points} points.',
        'Psst. COBOL’s Library has {title}. Its test is worth {points} points. I read it twice. Once upside down.']
    }
  }
];

// Seasonal crew members are only on the list in their season (by this device's date), so every screen leaves them
// out the rest of the year. The same December season puts Santa hats on everyone (the drawings are in docs/pets.js;
// Nick, with `hat: false`, already has his own).
const SANTA_HATS = { from: '12-01', to: '01-01' };
(function () {
  const d = new Date();
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const inSeason = s => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to);
  window.BOOK_CREW = window.BOOK_CREW.filter(c => !c.season || inSeason(c.season));
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('santa-hats', inSeason(SANTA_HATS));
})();
