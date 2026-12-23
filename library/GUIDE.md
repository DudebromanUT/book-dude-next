# Writing Book Dude Library articles and tests

A guide for an AI model (or a person) writing a new **Library article** and its **test** for Book Dude. Follow it
exactly; the output goes straight into the app after a parent reviews it.

## What Book Dude is

Book Dude is a reading app a dad made for his 10-year-old daughter. It tracks her books and her Accelerated Reader
(AR) quiz points, which she turns into book money or screen time. Inside the app is **COBOL**, a friendly AI helper
that looks like a 1980s IBM mainframe terminal (green text on black). COBOL's menu has a **Library** of short
knowledge articles she can read any time, and **Tests** on some of them. Passing a test earns points that count just
like AR points, once per test.

## Who you're writing for

- A 10-year-old girl. Write at a 6th-grade reading level (AR book level around 6).
- She reads the article on an iPad, then takes the test. She can retake it, and after each try she sees her score and
  which questions to reread, never the right answers.
- Her parents review everything before it goes in the app.

## The article

- **Length:** 300 to 2,200 words, in 4 to 18 short sections. Each section has a short title and 1 to 3 short paragraphs.
  The length sets the points (see the test). Keep one with a test under 12,000 characters, spaces included: COBOL reads
  that much of it when she answers the last question. A subject too big for one article makes a good series (see below).
- **Facts:** every fact must be true and checkable. Use numbers and names a reliable encyclopedia would agree with. If
  sources disagree, leave the fact out. Never invent quotes, dates or statistics.
- **Words:** short sentences, plain words. When a hard word is worth keeping, explain it in the same sentence.
- **Kid-safe:** nothing scary, gory, sexual, or about dangerous activities in a way she could copy. No diets, weight
  or looks. Religion and politics only as plain facts, with no side taken. No links.
- **Voice:** pick one and say which.
  - `cobol`: COBOL tells it. ALL CAPS, cheerful and slightly over-serious, like a computer reading out a file:
    "PROCESSING... HISTORY FILE LOADED." Sections are called FILE 1, FILE 2, and so on. Robot jokes are about data and
    computers, never about her, at most one or two per section.
  - `plain`: normal capitalization, a warm, clear explainer voice.
- **Never** use her name or any personal details about her family.
- **Book articles:** if the article is about a book, don't spoil the ending unless the parents say she has finished
  it.

## The test

- **Questions:** 10 for a short article, 15 for a long one, unless the parents ask for a different number.
- **Points by length:** a **short** article (up to 700 words, like COBOL's history) is worth **2 points**; a **long**
  article (701 to 2,200 words) is worth **4 points**. State the article's word count.
- **Pass mark:** 80%: 8 of 10 for a short article, 12 of 15 for a long one, unless the parents say otherwise. Math
  tests may need 90% and give more points.
- **Every question must be answerable from the article alone,** with one clearly right answer.
- **Four choices** per question. **Put the right answer first**; the app shuffles the order she sees.
- **Wrong answers** are plausible, about the same length as the right one, and clearly wrong to someone who read the
  article. A funny wrong answer now and then is fine. No "all of the above," "none of the above," trick wording, or
  double negatives.
- **One fact per question,** spread across the sections. Each question names the section that holds its answer, so the
  app can tell her what to reread.
- **Math tests:** show the problem in the question, give one exact answer, and make the wrong answers common mistakes
  (a wrong carry, a flipped fraction), not random numbers.
- **One "think about it" question** ends every test. It has no right answer and isn't graded: she types a short answer
  (up to 400 characters) and COBOL responds to her idea. Answering earns 1 bonus point, once. Make it open, personal
  and tied to the article: what she'd do, ask, change, invent or wonder ("If you could ask Grace Hopper one question,
  what would it be, and why?"). Never ask about private things (where she lives, her family, her feelings about
  someone she knows), and never anything a 10-year-old couldn't answer in two or three sentences.

## Output format

Give the article and test in exactly this shape, so it can be dropped into the app:

```js
{
  id: 'solar-system',                 // lowercase words joined by hyphens; never reused
  title: 'The Solar System',          // shown on the Library shelf
  voice: 'plain',                     // 'plain' or 'cobol'
  intro: 'One or two sentences that open the article.',
  sections: [
    { title: 'The Sun', text: ['A paragraph.', 'Another paragraph.'] },
    { title: 'The Rocky Planets', text: ['…'] }
    // a section may also have `code: ['line 1', 'line 2']` for a code sample, shown in a box
    // and `map: { file: 'nevada.svg', caption: 'Nevada and its neighbors.', alt: 'What the map shows, in words.' }`
    // and `image: { file: 'bighorn-sheep.webp', caption: '…', alt: '…', credit: 'Photo: National Park Service' }`
  ],
  closing: 'One sentence that ends the article.',
  test: {
    pass: 8, outOf: 10, points: 2,   // short (up to 700 words): 8 of 10 for 2 points; long (701 to 2,200): 12 of 15 for 4
    questions: [
      { q: 'What is at the center of the solar system?', ref: 'The Sun',
        choices: ['The Sun', 'The Earth', 'The Moon', 'Jupiter'] }
      // …one entry per question; the right answer is always first
    ],
    think: 'If you could visit one planet for a day, which would you pick, and what would you want to see?'
  }
}
```

Leave out `test` for an article without a test.

### A series

Articles whose titles run "The Cold War, Part I: You Be the Judge", "The Cold War, Part II: From Allies to Rivals" and so
on are grouped by themselves. The Library and Tests show the series as one line with a cell for each part she has passed,
and tapping it opens the list of parts. There is nothing else to set up.
- Write every title the same way: the series name, a comma, `Part` and a Roman numeral, a colon, and the part's own title.
- Give each part its own id and test, number them from I with none missing, and keep them together and in order in
  `docs/app/library.js`.
- Write them to be read in order: the app offers her the next part after each test. Each one should still make sense
  alone, because she can open any part she likes.

### Maps

A section can have one map, shown below its text and sized so the whole map and its caption fit on her screen. She taps it
to make it bigger.
- `file` is an SVG in `docs/maps/`, named in lowercase words joined by hyphens (`las-vegas-springs.svg`). Its `<svg>` tag
  needs a `viewBox`, and a `width` and `height` of the same shape (twice the viewBox's numbers works well). It can't run
  anything or load anything from the web: no scripts, linked pictures or fonts. Run `python3 scripts/build.py` after adding
  or changing one, so it works offline.
- `caption` is one short sentence shown under the map.
- `alt` says in words what the map shows, for someone who can't see it, including anything a question asks about.
- To ask about a map, start the question with "Look at the map." It gets a button that opens the article's maps, so she
  doesn't lose her answers. The map must hold the answer, and `ref` names the section the map is in.
- Make the labels big enough to read on a phone. Every place, border and label on a map is a fact, so it must be true.
- A map wider than it is tall fills more of the screen.

### Pictures

A section can also have one `image`, a photo or drawing, shown below its text (and below its map, if it has both). It
works like a map, with these differences:
- `file` is a JPG, PNG or WebP photo in `docs/pictures/`, named the same way. Shrink it first to at most 1,600 pixels on
  its long side and 400 KB, and strip the hidden photo data (EXIF), which can hold the place it was taken. A drawing can be
  an SVG, which follows the rules for maps.
- Her device saves pictures for offline use after the app itself, and saves each one once. Run `python3 scripts/build.py`
  after adding or changing one, or her device won't fetch it.
- `credit` is optional: the photographer and license, when the picture's terms ask for them. It shows under the caption.
- To ask about one, start the question with "Look at the picture."
- The site is public. Use only pictures the family owns or that are free to reuse, and never one of her.

## Before you hand it over

Check that:
- every fact is true and every answer is in the article
- each question's `ref` matches a section title exactly
- the right answer is first in every `choices` list
- the test ends with one open `think` question that has no right answer and asks for nothing private
- the article reads at about a 6th-grade level and stays within the kid-safe rules
- the word count matches the test: up to 700 words is 10 questions, 8 to pass, 2 points; 701 to 2,200 is 15
  questions, 12 to pass, 4 points
- in a series, the titles match but for the numeral and the part's own title, and no numeral is missing
- nothing mentions her name, and nothing spoils a book she hasn't finished

Then list, in plain words for her parents, any fact you were less than certain of, so they can check it.
