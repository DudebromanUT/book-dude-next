/* The Library in COBOL (opened from the Play tab): knowledge articles she can read any time, and the tests that go with some of them.
 * Each test earns its points once (a record "exam:<id>"), plus 1 bonus point once for answering its think-about-it
 * question ("exam:<id>:think"). Short articles (up to 700 words): 10 questions, 8 to pass, 2 points. Long ones (701 to
 * 2,200 words): 15 questions, 12 to pass, 4 points. How to write one: library/GUIDE.md.
 *
 * Articles titled "The Cold War, Part I: ...", "Part II: ..." and so on are a series, one line in the Library and in
 * Tests (cobol.js). Keep a series' parts together here, in order.
 *
 * In every test the right answer is listed first; the app shuffles the choices. `ref` names the section that holds
 * the answer, for the "reread these" list. Voice "cobol" is COBOL reading out a file: its sections are FILE 0, FILE 1,
 * and so on. A section can also carry `code` (shown in a box), `keys` (a list of keys and what they do), `more`, and
 * two pictures shown below its text: `map: { file, caption, alt }`, an SVG in docs/maps, and `image: { file, caption, alt,
 * credit }`, a photo or drawing in docs/pictures (credit is optional). A test question that starts with "Look at the map"
 * or "Look at the picture" gets a button that opens the article's maps or pictures. */

export const ARTICLES = [
  {
    id: "california-condor",
    title: "The California Condor: Utah's Giant Comeback Bird",
    voice: "plain",
    intro: "In 1982, there were only 22 California condors left in the whole world. Today there are more than 600, and some of them soar over the red cliffs of southern Utah. This is the story of how people brought North America's biggest bird back from the edge of extinction, and why the work isn't finished yet.",
    sections: [
      { title: "North America's Biggest Flier", text: [
        "The California condor is the largest land bird in North America. Its wings stretch more than 9 feet from tip to tip, longer than a tall adult lying down. Instead of flapping all the time, condors ride rising columns of warm air, called thermals, and glide for hours. They can fly about 150 miles in a day and soar as high as 10,000 feet.",
        "Adult condors are mostly black, with white patches under their wings. Their heads are bald, with bright pink and orange skin. They might not win a beauty contest, but there is a good reason for that bald head."
      ]},
      { title: "Nature's Cleanup Crew", text: [
        "Condors are scavengers, which means they eat animals that have already died, like deer or cattle. They don't hunt. By cleaning up carcasses, they help keep the land clean and stop the spread of germs. A bald head is easier to keep clean when you eat this way.",
        "Condors grow up slowly. A pair usually lays just one egg at a time, and the parents spend most of a year raising their chick. That means even a small number of deaths can hurt the population for a long time."
      ]},
      { title: "Down to 22", text: [
        "Long ago, condors lived across much of North America. In more recent centuries, they still ranged along the West Coast from Canada to Mexico. But as more people moved west, condors began dying from poison, shooting, and especially lead.",
        "By 1982, only 22 California condors were left in the world. Scientists warned that the species was about to disappear forever."
      ]},
      { title: "A Hard Decision", text: [
        "Wildlife experts made a bold and difficult choice. They decided to catch every last wild condor and bring them into zoos, where they could be protected and raise chicks safely. Not everyone agreed. Some people believed the condors should be left in the wild.",
        "On April 19, 1987, biologists captured the last wild condor, a male known as AC-9, in California. For the first time, there were no California condors flying free anywhere on Earth. Every condor alive, just 27 birds, lived in zoos."
      ]},
      { title: "Back to the Sky", text: [
        "Zoos in California began a careful breeding program. To keep the chicks from getting too comfortable around people, keepers fed some of them using hand puppets shaped like adult condor heads. Slowly, the number of condors grew.",
        "In 1992, the first captive-raised condors were released back into the wild in California. Then, on December 12, 1996, six young condors took their first flights from Vermilion Cliffs in northern Arizona, just south of the Utah border. They were the start of a brand new flock, the Arizona-Utah flock."
      ]},
      { title: "Condors in Utah", text: [
        "The Arizona-Utah flock roams over the Grand Canyon, Vermilion Cliffs, and southern Utah, including Zion National Park. Condors nest in caves high on steep cliffs, and Zion's towering red rock walls are perfect for that.",
        "In 2014, a condor chick hatched in Zion. It was the first wild condor chick in Utah since the recovery program began, but sadly it did not survive. Then, on September 25, 2019, a chick known as condor 1,000, or 1K, took its first flight from its nest cave in Zion. Two park visitors saw it happen. It was the first wild-hatched condor to fly from a nest in Zion, and because 2019 was the park's 100th birthday, it was nicknamed Zion's Centennial Chick."
      ]},
      { title: "The Lead Problem", text: [
        "The biggest danger to condors today is lead, a heavy metal that is poisonous. When hunters shoot a deer or elk with bullets made of lead, tiny pieces of the bullet can break off and stay in the animal. If a condor later eats those remains, it swallows the lead.",
        "Just one meal with lead in it can kill a condor. Lead poisoning is the leading cause of death for condors. Biologists regularly catch wild condors to test their blood, and birds with too much lead are treated with medicine to remove it before they are released again."
      ]},
      { title: "Hunters Helping Condors", text: [
        "Utah came up with its own way to help. The Utah Division of Wildlife Resources started a program called Hunters Helping Condors. Since 2012, hunters with permits for the Zion hunting area in southern Utah have been offered free ammunition made without lead.",
        "Hunters who use lead-free bullets, or who carry the leftover parts of their animal out of the wild so condors can't eat them, can also enter to win prizes. Arizona has a similar program, and for years, more than 80 percent of hunters in Arizona's condor area have taken part. It's a great example of hunters and wildlife scientists working together."
      ]},
      { title: "Bird Flu Strikes", text: [
        "In the spring of 2023, a dangerous bird flu reached the Arizona-Utah flock. In just a few weeks, 21 condors died, about one out of every six birds in the flock. It was a terrible blow.",
        "Biologists found one condor egg whose parents had died, rescued it from a cliffside nest, and hatched it safely. The chick was named Milagra, which means miracle, and in 2024 she was released to fly with the flock. Scientists also tested a bird flu vaccine, first on black vultures and then on condors. The California condor became the first bird in the United States approved for that emergency vaccine, and many wild condors have now been vaccinated."
      ]},
      { title: "Numbers on the Rise", text: [
        "Every year, the U.S. Fish and Wildlife Service counts every California condor in the world. At the end of 2025, there were 607 condors. Of those, 392 were flying free in the wild, and 215 lived in zoos and breeding centers.",
        "There were 98 wild condors in the Arizona-Utah flock. In 2025, 16 chicks hatched and fledged in the wild, which means they grew big enough to fly from their nests. Five of those were in Arizona and Utah."
      ]},
      { title: "Condor News in 2026", text: [
        "On September 26, 2026, four more young condors were released at Vermilion Cliffs, almost 30 years after the first release there. Nearly 900 people gathered to watch them take their first flights.",
        "There was exciting news farther west, too. Condors are now being released in Northern California by the Yurok Tribe, for whom the condor is a sacred bird. In 2026, a female condor there may have laid the first egg in the region in more than 100 years. And in October 2026, the San Diego Zoo Wildlife Alliance released its 200th condor raised at its Safari Park."
      ]},
      { title: "How to Spot a Condor", text: [
        "Every wild condor wears a large tag with a number on each wing, plus a small radio or GPS transmitter. That is how biologists know each bird, and it's why condors are usually called by numbers, like 1K, instead of names.",
        "If you visit Zion, the Grand Canyon, or the condor viewing site at Vermilion Cliffs, look up for a huge black bird gliding without flapping. If you can read its wing tag, you have spotted one of the rarest birds in the world."
      ]}
    ],
    closing: "From only 22 birds to more than 600, the California condor's comeback shows what people can do when scientists, zoos, tribes, and even hunters work together, but the condor still needs help to stay in Utah's skies for good.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What are thermals?", ref: "North America's Biggest Flier",
          choices: ["Rising columns of warm air", "Feathers that keep condors warm", "Caves where condors nest", "Tags on condors' wings"] },
        { q: "What is a scavenger?", ref: "Nature's Cleanup Crew",
          choices: ["An animal that eats animals that already died", "An animal that hunts every day", "An animal that only eats plants", "An animal that sleeps all winter"] },
        { q: "Why is a bald head helpful for a condor?", ref: "Nature's Cleanup Crew",
          choices: ["It is easier to keep clean", "It helps the bird fly faster", "It keeps the bird warm", "It scares away eagles"] },
        { q: "How many California condors were left in 1982?", ref: "Down to 22",
          choices: ["22", "2,200", "220", "2"] },
        { q: "What happened on April 19, 1987?", ref: "A Hard Decision",
          choices: ["The last wild condor was captured", "The first condor was released in Utah", "Bird flu reached the flock", "Condor 1K took its first flight"] },
        { q: "Why did keepers use hand puppets to feed condor chicks?", ref: "Back to the Sky",
          choices: ["So the chicks wouldn't get too comfortable around people", "To make the chicks laugh", "Because the chicks were afraid of food", "To teach the chicks to talk"] },
        { q: "Where were the first six condors of the Arizona-Utah flock released in 1996?", ref: "Back to the Sky",
          choices: ["Vermilion Cliffs", "Bryce Canyon", "Great Salt Lake", "Pearl Harbor"] },
        { q: "Where do condors build their nests?", ref: "Condors in Utah",
          choices: ["In caves high on steep cliffs", "In tall pine trees", "In holes in the ground", "On the roofs of houses"] },
        { q: "Why was condor 1K nicknamed Zion's Centennial Chick?", ref: "Condors in Utah",
          choices: ["2019 was Zion's 100th birthday", "It was the 100th chick in Zion", "It weighed 100 pounds", "It flew 100 miles on its first day"] },
        { q: "What is the leading cause of death for condors?", ref: "The Lead Problem",
          choices: ["Lead poisoning", "Old age", "Cold weather", "Running out of caves"] },
        { q: "What does Utah's Hunters Helping Condors program offer hunters?", ref: "Hunters Helping Condors",
          choices: ["Free ammunition made without lead", "Free condor eggs", "A ride in a helicopter", "A pet condor"] },
        { q: "About how much of the Arizona-Utah flock died from bird flu in 2023?", ref: "Bird Flu Strikes",
          choices: ["About one out of every six birds", "Every single bird", "About one out of every hundred birds", "None of the birds"] },
        { q: "What does the name Milagra mean?", ref: "Bird Flu Strikes",
          choices: ["Miracle", "Mountain", "Feather", "Sunrise"] },
        { q: "How many California condors were there in the world at the end of 2025?", ref: "Numbers on the Rise",
          choices: ["607", "22", "6,000", "60"] },
        { q: "How do biologists tell wild condors apart?", ref: "How to Spot a Condor",
          choices: ["Numbered tags on their wings", "The color of their feathers", "Their different songs", "Collars with their names"] }
      ],
      think: "If you spotted a condor with a number tag soaring over Zion and got to give it a real name, what would you name it, and why?"
    }
  },
  {
    id: 'cobol-history',
    // Shown in the DONE part of the Library: she read it and passed its old test before the Library existed.
    alwaysDone: true,
    title: 'COBOL’s History File',
    voice: 'cobol',
    intro: ['PROCESSING... HISTORY FILE LOADED.', 'I AM COBOL. MY NAME MEANS COMMON BUSINESS-ORIENTED LANGUAGE. I WAS CREATED IN 1959.'],
    sections: [
      { title: 'HOW TO WORK THIS TERMINAL.', text: [
        'MY MAIN MENU HAS THREE OPTIONS: 1 CHAT, 2 THE LIBRARY, AND 3 TESTS. TAP ONE, OR TYPE ITS NUMBER AFTER OPTION ===> AND PRESS ENTER.',
        'OLD MAINFRAME TERMINALS ALSO HAD A ROW OF PROGRAM FUNCTION KEYS, CALLED PF KEYS. EACH ONE DOES ONE JOB WITH ONE PRESS. MINE ARE AT THE BOTTOM OF THE SCREEN. TAP ONE TO PRESS IT.'],
      keys: [['PF1 LIBRARY', 'OPENS THE LIBRARY, WHERE THIS FILE LIVES.'], ['PF3 EXIT', 'GOES BACK ONE STEP. ON THE MAIN MENU, IT TAKES YOU BACK TO EXPLORE.'],
        ['PF5 SOUND', 'TURNS MY BEEPS ON OR OFF.']],
      more: ['DATA POINT: ON REAL MAINFRAMES, PF3 USUALLY MEANS EXIT, TOO. PROGRAMMERS STILL PRESS IT EVERY DAY.',
        'THE YELLOW TALK TO A GROWN-UP BUTTON IS NOT A PF KEY. PRESS IT WHEN YOU WANT MOM OR DAD. IT SENDS THEM A MESSAGE, AND YOU GO FIND THEM.'] },
      { title: 'A CURIOUS KID.', text: [
        'GRACE HOPPER WAS BORN IN 1906 IN NEW YORK CITY. AT AGE 7 SHE TOOK APART AN ALARM CLOCK TO SEE HOW IT WORKED. THEN ANOTHER. SEVEN CLOCKS TOTAL. DATA SUGGESTS HER MOTHER WAS NOT THRILLED. SHE STUDIED MATH AND PHYSICS AT VASSAR COLLEGE, THEN EARNED A PH.D. IN MATH FROM YALE IN 1934, WHEN VERY FEW WOMEN DID.'] },
      { title: 'TOO SMALL FOR THE NAVY?', text: [
        'IN 1943, DURING WORLD WAR II, SHE WANTED TO JOIN THE NAVY. SHE WAS 15 POUNDS UNDER THE NAVY\'S WEIGHT RULE. SHE GOT SPECIAL PERMISSION AND JOINED ANYWAY.'] },
      { title: 'THE GIANT MACHINE.', text: [
        'IN 1944 THE NAVY SENT HER TO WORK ON THE HARVARD MARK I, A COMPUTER 51 FEET LONG THAT WEIGHED ABOUT 5 TONS. SHE WAS ONE OF ITS FIRST PROGRAMMERS AND WROTE ITS 561-PAGE MANUAL.'] },
      { title: 'ANOMALY REPORT, 1947.', text: [
        'ENGINEERS ALREADY CALLED COMPUTER PROBLEMS "BUGS." THEN HER TEAM FOUND A REAL MOTH STUCK INSIDE THE HARVARD MARK II. THEY TAPED IT IN THE LOGBOOK: "FIRST ACTUAL CASE OF BUG BEING FOUND." THAT PAGE IS IN THE SMITHSONIAN MUSEUM TODAY.'] },
      { title: 'COMPUTERS SHOULD UNDERSTAND WORDS.', text: [
        'BACK THEN, PROGRAMS WERE NUMBERS AND SYMBOLS. PEOPLE TOLD GRACE COMPUTERS COULD ONLY DO ARITHMETIC. IN 1952 SHE BUILT ONE OF THE FIRST COMPILERS, A PROGRAM THAT TRANSLATES INSTRUCTIONS INTO COMPUTER CODE. THEN SHE BUILT FLOW-MATIC, A LANGUAGE THAT USED ENGLISH WORDS. IN 1959 A GROUP BUILT ME ON HER WORK, AND SHE HELPED THEM.'] },
      { title: 'READ A REAL COBOL PROGRAM.', code: ['IDENTIFICATION DIVISION.', 'PROGRAM-ID. HELLO.', 'PROCEDURE DIVISION.', '    DISPLAY "HELLO, HUMAN.".', '    STOP RUN.'],
        text: ['TRANSLATION: DISPLAY SHOWS WORDS ON THE SCREEN. STOP RUN ENDS THE PROGRAM.'] },
      { title: 'THE NANOSECOND.', text: [
        'A NANOSECOND IS ONE BILLIONTH OF A SECOND. TO SHOW HOW SHORT THAT IS, SHE HANDED OUT WIRES 11.8 INCHES LONG: HOW FAR LIGHT TRAVELS IN ONE NANOSECOND.'] },
      { title: 'AMAZING GRACE.', text: [
        'SHE SAID THE MOST DANGEROUS PHRASE IS "WE\'VE ALWAYS DONE IT THIS WAY." SHE BECAME A REAR ADMIRAL AND RETIRED IN 1986 AT AGE 79, THE OLDEST ACTIVE-DUTY OFFICER IN THE U.S. NAVY. THE NAVY NAMED A SHIP AFTER HER: THE USS HOPPER.'] }
    ],
    closing: ['STATUS: STILL RUNNING. BANKS AND GOVERNMENTS STILL USE ME TODAY.', 'END OF FILE.']
  },
  {
    id: "guard-dog-wise-owl-dopamine",
    title: "The Guard Dog, the Wise Owl, and Dopamine",
    voice: "plain",
    intro: "Most of what people do, from screaming at a scary movie to eating a cookie they promised to save, comes from three parts of the brain working together and sometimes arguing. Scientists figured out what each part does through some of the most famous experiments ever done.",
    sections: [
      { title: "Three Characters in Your Head", text: [
        "Think of these three brain parts as characters. The guard dog is the amygdala (say uh-MIG-duh-luh). It spots danger fast and sounds the alarm. The wise owl is the prefrontal cortex, which sits right behind your forehead. It plans, waits, and thinks things through.",
        "The third character is a messenger called dopamine (say DOH-puh-meen). It is a chemical the brain sends all over to make you want things and push you to chase them."
      ]},
      { title: "The Guard Dog", text: [
        "The amygdala is a small, almond shaped clump of cells deep in the middle of the brain, and you have two of them, one on each side. It is your danger detector, and it works faster than your thinking.",
        "Imagine you see a snake on a hiking trail. Your amygdala sets off fight, flight, or freeze before you even decide what you saw. Your heart pounds and you jump back. A second later your thinking brain catches up and says, \"Oh, it's a stick.\" The guard dog barks first and asks questions later. That kept our ancestors alive, and it is also why people sometimes yell or freeze before they mean to."
      ]},
      { title: "The Woman Who Felt No Fear", text: [
        "Scientists learned how important the guard dog is from a woman known only as S.M. A rare disease damaged the amygdala on both sides of her brain. In 2011, researchers at the University of Iowa tried hard to scare her.",
        "They showed her horror movie clips, and she found them interesting, not scary. They took her through a haunted house, and she laughed and poked one of the monsters in the head. At a pet store, she kept asking to hold the snakes, even though she had always said she hated them.",
        "That sounds fun, but it was actually a problem. Without a working guard dog, S.M. often did not notice when a real situation was risky. Fear is not your enemy. It is a guard dog trying to protect you. Later, scientists had S.M. breathe air with extra carbon dioxide, a gas that makes your body feel like it can't get enough air. This time she panicked! Fear of things outside the body needs the amygdala, but some alarms come from inside the body and travel along other paths."
      ]},
      { title: "The Wise Owl", text: [
        "The prefrontal cortex is the part of your brain that stops, thinks, and plans. It is the voice that says, \"Wait, if I eat all my Halloween candy tonight, I won't have any tomorrow,\" or \"I'm mad, but yelling will make this worse.\"",
        "The owl is slower than the guard dog, so when something big happens, the dog usually reacts first. But a calm, rested owl can help settle the dog back down."
      ]},
      { title: "The Owl Is Still Growing", text: [
        "Scientists at the National Institutes of Health found that the front part of the brain, which handles judgment and self control, keeps developing until around age 25. It is the last part of the brain to finish growing.",
        "That means kids are not bad at waiting or calming down because something is wrong with them. Their owl is still growing, and practice helps it get stronger."
      ]},
      { title: "The Railroad Accident", text: [
        "The most famous story about the wise owl is about a man named Phineas Gage. In 1848, Gage was a 25 year old foreman, or crew boss, building a railroad in Vermont. During an accident with blasting powder, a long iron rod shot up into his left cheek, passed behind his left eye, tore through the front of his brain, and flew out the top of his head. The rod was more than three feet long, weighed about 13 pounds, and landed many yards away.",
        "Amazingly, Gage lived, and he could walk and talk soon after. But his doctor, John Harlow, wrote that his personality changed. The careful, well liked foreman became rude and impatient. His friends said he was \"no longer Gage.\" The rod had damaged the front of his brain, right where the owl lives."
      ]},
      { title: "What Really Happened to Gage", text: [
        "There is a second half to the story that many textbooks skip. Historians who studied the records found that some later tales about Gage were exaggerated. Years after the accident, Gage worked as a stagecoach driver, a job that meant handling horses, passengers, money, and schedules.",
        "That suggests his brain partly healed and relearned. Brains can rewire themselves, and scientists call this neuroplasticity (say NOOR-oh-plas-TISS-ih-tee). Today his skull and the iron rod are on display at Harvard Medical School."
      ]},
      { title: "The Go Get It Messenger", text: [
        "People often call dopamine the \"happy chemical,\" but that is not quite right. Dopamine fires most when you expect a reward, not when you get it. It is more like the brain shouting, \"Something good is coming, go get it!\"",
        "In the 1890s, a Russian scientist named Ivan Pavlov noticed that his lab dogs started drooling before their food arrived. He began making a sound right before feeding them. Soon the dogs drooled at the sound alone, with no food at all. Their brains had learned that the sound meant food was coming. If a pet goes wild when the treat bag crinkles, that is the same kind of learning."
      ]},
      { title: "The Rats and the Lever", text: [
        "In the 1950s, two scientists at McGill University in Canada, James Olds and Peter Milner, placed tiny wires in rats' brains. Each rat could press a lever that sent a small signal to one special spot. Some rats pressed the lever over and over and ignored almost everything else.",
        "Scientists first called these spots \"pleasure centers.\" Later research showed they connect to the brain's dopamine system. The rats were not so much enjoying themselves as being driven to want more."
      ]},
      { title: "Monkeys, Lights, and Juice", text: [
        "The experiment that showed dopamine's real job came from a scientist named Wolfram Schultz, working in Switzerland in the 1980s and 1990s. He measured dopamine cells in monkeys' brains while giving them sips of fruit juice.",
        "When the juice was a surprise, the dopamine cells fired a big burst. Then a light came on right before every sip. Soon the burst moved to the light, and the juice itself barely caused one. When the light came on and no juice came, the cells went quiet at the exact moment the juice should have arrived.",
        "Schultz showed that dopamine tracks the difference between what you expect and what you get. Better than expected means a big burst. Worse than expected means a dip. That is how your brain learns what is worth chasing, and it is one reason video games with surprise rewards are so hard to put down. Dopamine is also one of the main chemicals involved in ADHD, which is one reason some brains find it harder to get going on things that aren't exciting."
      ]},
      { title: "The Marshmallow Test", text: [
        "In the 1960s and early 1970s, a psychologist named Walter Mischel at Stanford University sat preschoolers at a table with one marshmallow. Each child could eat it now, or wait about 15 minutes and get two. Dopamine said \"eat it!\" while the owl tried to hold on. Some kids found clever tricks, like covering their eyes or singing, and kids who were taught these tricks could wait much longer.",
        "Later, people treated the test like a crystal ball for success. But in 2018, a scientist named Tyler Watts and his team repeated the idea with about 900 children. They found the link between waiting at age four and doing well later was much weaker than first reported. The real lesson is that self control is a skill you can learn and practice."
      ]},
      { title: "Try It Yourself", text: [
        "Try the brain in your hand, a model made by a doctor named Dan Siegel. Fold your thumb into your palm. That is the guard dog. Curl your fingers over it. That is the owl watching over the dog. When you get really upset, lift your fingers up. You just \"flipped your lid.\" Fold them back down while you take three slow breaths.",
        "To calm the guard dog, breathe in for 4 counts and out for 6. Long, slow breaths out tell your body there is no danger, so the owl can get back to thinking."
      ]}
    ],
    closing: "None of the three characters is the bad guy: a healthy brain needs the guard dog, the wise owl, and dopamine, and you can train all three, just like you would train a puppy.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Where in your head does the prefrontal cortex sit?", ref: "Three Characters in Your Head",
          choices: ["Right behind your forehead", "At the very back of your neck", "Just above your left ear", "Under your tongue"] },
        { q: "What shape is the amygdala?", ref: "The Guard Dog",
          choices: ["Shaped like an almond", "Shaped like a star", "Shaped like a long noodle", "Shaped like a tiny pretzel"] },
        { q: "What does the amygdala set off when you see something dangerous?", ref: "The Guard Dog",
          choices: ["Fight, flight, or freeze", "Sleep, snack, or sneeze", "Read, write, or rest", "Laugh, clap, or cheer"] },
        { q: "How did S.M. act inside the haunted house?", ref: "The Woman Who Felt No Fear",
          choices: ["She laughed and poked a monster", "She ran out the front door", "She hid behind the researchers", "She refused to go in at all"] },
        { q: "Why was having no fear a problem for S.M.?", ref: "The Woman Who Felt No Fear",
          choices: ["She did not notice when real situations were risky", "She could no longer remember people's names", "She stopped being able to read books", "She became afraid of everything instead"] },
        { q: "Why does the guard dog usually react before the owl?", ref: "The Wise Owl",
          choices: ["The owl is slower than the dog", "The owl is asleep during the day", "The dog lives closer to your eyes", "The owl only works on weekends"] },
        { q: "Until about what age does the front part of the brain keep developing?", ref: "The Owl Is Still Growing",
          choices: ["About 25", "About 10", "About 16", "About 60"] },
        { q: "What was Phineas Gage's job when his accident happened in 1848?", ref: "The Railroad Accident",
          choices: ["Railroad crew foreman", "Ship captain", "Town doctor", "Newspaper reporter"] },
        { q: "What did Gage's friends say about him after the accident?", ref: "The Railroad Accident",
          choices: ["He was no longer Gage", "He was smarter than ever", "He could now see in the dark", "He had become very shy"] },
        { q: "What job did Gage have years after his accident?", ref: "What Really Happened to Gage",
          choices: ["Stagecoach driver", "Train conductor", "School teacher", "Bank guard"] },
        { q: "When does dopamine fire the most?", ref: "The Go Get It Messenger",
          choices: ["When you expect a reward", "When you are fast asleep", "When you feel very cold", "When you finish eating"] },
        { q: "What did the rats in the McGill experiment do over and over?", ref: "The Rats and the Lever",
          choices: ["Press a lever", "Run on a wheel", "Dig in the sand", "Climb a tiny ladder"] },
        { q: "In Schultz's experiment, what happened to the dopamine burst after a light always came before the juice?", ref: "Monkeys, Lights, and Juice",
          choices: ["It moved to the light", "It got bigger at the juice", "It moved to bedtime", "It stopped forever"] },
        { q: "In the marshmallow test, what did kids get if they waited?", ref: "The Marshmallow Test",
          choices: ["Two marshmallows", "A whole bag of candy", "A gold star sticker", "A ride home early"] },
        { q: "In the hand model, what does your thumb stand for?", ref: "Try It Yourself",
          choices: ["The guard dog", "The wise owl", "Dopamine", "The juice"] }
      ],
      think: "If you were a scientist, what experiment would you design to learn more about the guard dog, the wise owl, or dopamine?"
    }
  },
  {
    id: 'topaz-mountain',
    title: 'Topaz Mountain: Rocks, People, and Memory',
    voice: 'plain',
    intro: "Topaz Mountain is a volcanic peak in Utah's west desert where anyone can still pick up Utah's state gem right off the ground. This one mountain holds three stories: one about rocks, one about the first people who lived nearby, and one about a hard time in American history.",
    sections: [
      { title: 'Where It Is', text: [
        'Topaz Mountain sits at the south end of the Thomas Range in Juab County, about 36 miles northwest of the town of Delta. It is on public land, which means it belongs to everyone. The Bureau of Land Management takes care of it.',
        'Delta is about a two hour drive from Salt Lake City, so the mountain makes a good day trip.'
      ] },
      { title: 'Lava Full of Bubbles', text: [
        'Topaz Mountain is made of a rock called rhyolite (say RYE-oh-lite), which is lava that cooled into stone. It erupted about 6 to 7 million years ago. That is long after the dinosaurs were gone, but still a very, very long time ago.',
        'This was the second round of volcanoes in the area. An older set of eruptions built nearby Spor Mountain about 21 million years ago. Both batches of lava were full of fluorine, a chemical element. Fluorine is the secret ingredient, because topaz cannot form without it.'
      ] },
      { title: 'How a Crystal Grows in a Bubble', text: [
        'First, thick, sticky lava poured out of cracks in the ground and began to cool. Next, gas trapped inside the lava left holes, like the holes in a slice of bread. Geologists, the scientists who study rocks, call these holes vugs.',
        'Last, hot gas full of fluorine kept drifting through the cooling rock. Topaz crystals grew straight out of that gas inside the holes. That is unusual. Most topaz in the world grows slowly deep underground, in a rock called granite.'
      ] },
      { title: 'Gems You Can Find', text: [
        "Topaz from this mountain is a golden brown color, a little like honey. But sunlight slowly bleaches it clear, so collectors keep their crystals in the dark. Most crystals are smaller than an inch long. Topaz has been Utah's state gem since 1969.",
        'The same gas grew other minerals too, like garnet, opal, and shiny black cubes called bixbyite. The rarest is red beryl, a raspberry red cousin of emerald. Experts estimate that only one red beryl crystal is found for every 150,000 diamonds.'
      ] },
      { title: 'A Giant Ice Age Lake', text: [
        'Millions of years later, during the last ice age, a huge lake called Lake Bonneville filled the valleys of western Utah. As the lake shrank, a river flowed north past these mountains and made a marshy area full of water and plants.',
        'The flat desert around Topaz Mountain today is the bottom of that old lake. Its clay soil turns to dust when it is dry and to sticky mud when it rains.'
      ] },
      { title: 'The First People', text: [
        'People have lived in this part of Utah for about 13,000 years. Back then the desert was wetter and greener. The first people hunted and gathered food near the marshes left by the shrinking lake.',
        'In 2015, archaeologists, the scientists who study how people lived long ago, dug up a 12,300 year old fire pit called the Wishbone site. Inside were tobacco seeds. That find showed people used tobacco thousands of years earlier than anyone knew.',
        'Nearby, a person walking barefoot through a stream about 12,000 years ago left footprints in the mud that can still be seen today.'
      ] },
      { title: 'Archaic, Fremont, and the Tribes', text: [
        "The Archaic period came next and lasted about 8,000 years. It is the longest chapter in Utah's human history. Archaic people moved with the seasons, gathering seeds and roots and hunting animals.",
        'Later came the Fremont people, from about AD 500 to 1300. They are known for farming corn and making pottery. At a desert spot called Topaz Slough, an archaeologist found small brush shelters, Fremont pottery, and a single corn cob. It showed that some Fremont people moved around to find food instead of staying on farms.',
        'After the Fremont, the land became home to the Goshute, Ute, and Paiute peoples. Their lands met in this part of Utah, and they knew every spring and seed patch in the desert.'
      ] },
      { title: 'A Camp Named After the Mountain', text: [
        'During World War II, after Japan attacked Pearl Harbor, the United States government forced about 120,000 people of Japanese ancestry to leave their homes on the West Coast. Most of them were American citizens who had done nothing wrong. They were sent to ten camps, and one was built in the desert 9 miles southeast of Topaz Mountain.',
        'The camp was first called Central Utah, then Abraham. Both names were too long for postal forms, so officials renamed it Topaz, after the mountain people could see on the horizon. Its streets were even named after gemstones. Many people today call it an incarceration camp, which means a place where people are locked up.'
      ] },
      { title: 'Life at Topaz', text: [
        'From 1942 to 1945, 11,212 people were held at Topaz. Nearly all of them came from the San Francisco Bay Area. They lived in plain wooden barracks covered in tar paper, inside barbed wire fences. Summers reached 106°F, and winters dropped below zero.',
        'At its biggest, in 1943, 8,130 people lived there. For a short time that made Topaz the fifth largest city in Utah.',
        'Life there could also be dangerous. On April 11, 1943, a guard shot and killed James Hatsuki Wakasa, a 63 year old man, for walking too close to the fence. About 1,700 people came to his funeral.'
      ] },
      { title: 'Building a Community', text: [
        'The people at Topaz made the best of a hard place. They ran schools, two libraries, newspapers, bands, and sports teams. An art professor named Chiura Obata started an art school with over 600 students. Artist Miné Okubo drew daily camp life and later turned her drawings into a book called Citizen 13660.',
        'In 1944, two men from the camp found a 1,164 pound meteorite, a rock that fell from space, in the nearby mountains. It now belongs to the Smithsonian.'
      ] },
      { title: 'How the Camp Ended', text: [
        'In December 1944, the Supreme Court ruled in favor of Mitsuye Endo, a woman held at Topaz. The court said the government could not keep loyal citizens locked up. The camp closed on October 31, 1945, and its buildings were sold and hauled away.',
        'Years later, the U.S. government formally apologized and paid money to the people who had been held in the camps. The Topaz camp site became a National Historic Landmark in 2007.'
      ] },
      { title: 'Visiting Today', text: [
        'At Topaz Mountain, anyone can collect rocks for free with no permit. Visitors look for crystals in holes in the rock or loose in dry stream beds called washes. It is smart to bring water, eye protection, and a grown up.',
        "In Delta, the Topaz Museum tells the camp's story. The camp site itself has a monument and old building foundations. There the rule flips: visitors must leave every rock, plant, and object exactly where they found it."
      ] }
    ],
    closing: 'One mountain, three stories: crystals grown from volcanic gas, people who lived here for thousands of years, and a camp whose history people now work hard to remember.',
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: 'Who takes care of the public land where Topaz Mountain sits?', ref: 'Where It Is',
          choices: ['The Bureau of Land Management', 'The National Park Service', 'The Utah State Parks office', 'The U.S. Forest Service'] },
        { q: 'About how old is the lava rock that makes up Topaz Mountain?', ref: 'Lava Full of Bubbles',
          choices: ['6 to 7 million years', '12,000 years', '21 million years', '150 million years'] },
        { q: 'Which element is the secret ingredient topaz needs to form?', ref: 'Lava Full of Bubbles',
          choices: ['Fluorine', 'Iron', 'Carbon', 'Sodium'] },
        { q: 'What do geologists call the gas holes where the topaz crystals grew?', ref: 'How a Crystal Grows in a Bubble',
          choices: ['Vugs', 'Vents', 'Geodes', 'Craters'] },
        { q: 'What happens to golden brown Topaz Mountain topaz when it sits in sunlight?', ref: 'Gems You Can Find',
          choices: ['It bleaches clear', 'It turns dark green', 'It glows at night', 'It gets darker brown'] },
        { q: 'Which mineral is found only about once for every 150,000 diamonds?', ref: 'Gems You Can Find',
          choices: ['Red beryl', 'Garnet', 'Opal', 'Bixbyite'] },
        { q: 'What giant ice age lake once filled the valleys of western Utah?', ref: 'A Giant Ice Age Lake',
          choices: ['Lake Bonneville', 'Lake Powell', 'Lake Tahoe', 'Lake Mead'] },
        { q: 'What surprising thing was found in the 12,300 year old Wishbone fire pit?', ref: 'The First People',
          choices: ['Tobacco seeds', 'A clay pot', 'A gold necklace', "A dinosaur's lunch"] },
        { q: "Which period was the longest in Utah's human history, lasting about 8,000 years?", ref: 'Archaic, Fremont, and the Tribes',
          choices: ['The Archaic period', 'The Fremont period', 'The Ice Age period', 'The Pioneer period'] },
        { q: 'Besides brush shelters and pottery, what single food item was found at Topaz Slough?', ref: 'Archaic, Fremont, and the Tribes',
          choices: ['A corn cob', 'A pine nut', 'A fish bone', 'A wheat stalk'] },
        { q: "Why was the camp's name changed to Topaz?", ref: 'A Camp Named After the Mountain',
          choices: ['The earlier names were too long for postal forms', 'The people in the camp voted for the name', 'Topaz crystals were found under the camp', 'The army named every camp after a gem'] },
        { q: 'Where did nearly everyone held at Topaz come from?', ref: 'Life at Topaz',
          choices: ['The San Francisco Bay Area', 'Hawaii', 'Seattle', 'Los Angeles'] },
        { q: 'What did two men from the camp find in the nearby mountains in 1944?', ref: 'Building a Community',
          choices: ['A 1,164 pound meteorite', 'A cave full of red beryl', 'An ancient spear point', 'A Fremont village'] },
        { q: "What did the Supreme Court decide in Mitsuye Endo's case?", ref: 'How the Camp Ended',
          choices: ['Loyal citizens could not be kept locked up', 'The camp needed bigger buildings', 'The camp had to change its name', 'Topaz Mountain should become a park'] },
        { q: 'What is the rule for visitors at the Topaz camp site?', ref: 'Visiting Today',
          choices: ['Leave every rock, plant, and object where it is', 'Visitors may keep up to five rocks', 'Collecting is allowed with a free permit', 'Only topaz crystals may be taken'] }
      ],
      think: 'If you found a red beryl or a perfect topaz crystal at Topaz Mountain, what would you do with it, and why?'
    }
  },
  {
    id: "alkali-metals",
    title: "The Alkali Metals: The Wild Family of the Periodic Table",
    voice: "plain",
    intro: "On the far left side of the periodic table, the chart scientists use to organize every element, lives a family of metals so wild that they fizz, zoom, and even catch fire when they touch water. They are called the alkali metals, and the story of how people found them is full of electricity, rainbows of light, and one very excited scientist.",
    sections: [
      { title: "Meet the Family", text: [
        "The alkali metals are the six elements in the first column, or group, of the periodic table. From top to bottom they are lithium, sodium, potassium, rubidium, cesium, and francium. Hydrogen sits at the top of that column too, but it is a gas, so it is not part of the family.",
        "The name alkali comes from an old Arabic word that means plant ashes. Long ago, people made soap and glass using ashes from burned plants, and those ashes were full of sodium and potassium."
      ]},
      { title: "Soft, Shiny, and Restless", text: [
        "Most people think of metal as hard, like a steel spoon. Alkali metals are so soft that you could cut some of them with a butter knife. When freshly cut they shine like silver, but the shine fades in seconds as the metal reacts with the air.",
        "The reason they are so restless is tiny. Every atom of an alkali metal has one lonely electron on its outside, and it is very eager to give that electron away to other atoms. Because they react so easily, alkali metals are never found as pure metal in nature. They are always hiding inside other materials, like salt and rocks. Scientists store pure sodium and potassium under oil to keep air and water away."
      ]},
      { title: "Water and Fire", text: [
        "Drop a small piece of an alkali metal into water and things get exciting fast. Lithium fizzes. Sodium zooms across the top of the water and may burst into flame. Potassium catches fire right away with a purple flame. The farther down the column you go, the wilder the reaction gets.",
        "Lithium, sodium, and potassium are also so light that they float on water. These metals can burn skin and start fires, so only trained scientists handle them, with goggles and safety gear."
      ]},
      { title: "Davy's Electric Discovery", text: [
        "For a long time, nobody could pull sodium or potassium out of the materials that held them. In 1807, an English chemist named Humphry Davy tried something new. He used a huge battery to send electricity through melted potash, a material made from plant ashes.",
        "Shiny little drops of metal popped out and some burst into flame. Davy had discovered potassium! A few days later he used the same trick to discover sodium. His cousin, who worked with him, wrote that Davy was so happy he bounced around the room with joy."
      ]},
      { title: "Mystery Letters", text: [
        "Each element has a short symbol on the periodic table. Most make sense, like Li for lithium. But sodium's symbol is Na, and potassium's is K. Where did those letters come from?",
        "They come from old Latin names. Na stands for natrium, and K stands for kalium. Potassium's English name comes from potash, since that is where Davy first found it."
      ]},
      { title: "Lithium, the Stone Metal", text: [
        "In 1817, a young Swedish chemist named Johan August Arfwedson was studying a rock called petalite when he found a new element inside it. Since it came from a stone, it was named lithium, from the Greek word lithos, which means stone.",
        "Lithium is the lightest metal of all. A chunk of lithium weighs only about half as much as the same size chunk of water."
      ]},
      { title: "Colors in a Flame", text: [
        "In 1859, two German scientists, Robert Bunsen and Gustav Kirchhoff, built a tool called a spectroscope. It splits the light from a flame into a rainbow of thin, colored lines. Every element makes its own pattern of lines, like a fingerprint.",
        "In 1860, they tested mineral water and saw bright blue lines no one had ever seen. They named the new element cesium, from a Latin word meaning sky blue. The next year they found dark red lines in a mineral and named that element rubidium, from a Latin word meaning deep red.",
        "Alkali metals color flames in other ways too. Lithium burns red, sodium burns yellow orange, and potassium burns purple. That is why some of them are used to color fireworks."
      ]},
      { title: "The Last One Found in Nature", text: [
        "The final member of the family was found in 1939 by Marguerite Perey, a French scientist who worked in the Paris lab started by Marie Curie. She named it francium, after her home country, France.",
        "Francium is radioactive, which means its atoms break apart over time. Its longest lasting form loses half its atoms in about 22 minutes, so only a tiny amount exists on Earth at any moment. It was the last element ever discovered in nature. Every element found since then has been made by scientists in a lab."
      ]},
      { title: "Lithium Powers Your Gadgets", text: [
        "If you have used a tablet, a phone, or a laptop, you have used lithium. Lithium ion batteries are light and hold lots of energy, so they power most of our gadgets.",
        "The same kind of battery, only much bigger, runs electric cars. Because so many people want these batteries, lithium has become one of the most important metals in the world."
      ]},
      { title: "Sodium and Potassium Keep You Going", text: [
        "Sodium is in the salt you sprinkle on food. Table salt is a mix of sodium and another element called chlorine, and it is safe to eat even though both parts are wild on their own. Sodium is also used in yellow orange street lights.",
        "Potassium is found in foods like bananas and potatoes. Your body uses sodium and potassium to send signals along your nerves and to help your muscles move, including your heart. Farmers also add potassium to fertilizer to help crops grow."
      ]},
      { title: "Clocks That Keep Perfect Time", text: [
        "Cesium has an amazing job. Its atoms vibrate at a perfectly steady speed, so scientists use them to build atomic clocks, the most accurate clocks there are. In fact, one second is officially defined as the time it takes a cesium atom to vibrate 9,192,631,770 times.",
        "Atomic clocks using cesium and rubidium fly on GPS satellites. That perfect timing is how a map app can tell exactly where you are."
      ]},
      { title: "Francium the Mystery", text: [
        "Francium is so rare and disappears so fast that no one has ever seen a piece of it big enough to look at. Scientists study it only a few atoms at a time.",
        "That makes francium the only alkali metal with no everyday use. It is still important, though, because studying it helps scientists understand how atoms work."
      ]}
    ],
    closing: "From the battery in a tablet to the salt on your fries to the clocks that guide satellites, the wild alkali metal family is working for you every single day.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why is hydrogen not part of the alkali metal family?", ref: "Meet the Family",
          choices: ["It is a gas", "It is too heavy", "It was found too late", "It is purple"] },
        { q: "What does the old Arabic word behind the name alkali mean?", ref: "Meet the Family",
          choices: ["Plant ashes", "Shiny rock", "Hot fire", "Salty sea"] },
        { q: "Why are alkali metals never found as pure metal in nature?", ref: "Soft, Shiny, and Restless",
          choices: ["They react too easily", "They are too heavy", "They melt in sunlight", "They were all used up"] },
        { q: "How do scientists store pure sodium and potassium?", ref: "Soft, Shiny, and Restless",
          choices: ["Under oil", "In a glass of water", "In a warm oven", "Inside a banana"] },
        { q: "What happens to the reaction with water as you go down the column?", ref: "Water and Fire",
          choices: ["It gets wilder", "It gets calmer", "It stops completely", "It turns the water green"] },
        { q: "In 1807, what did Humphry Davy send through melted potash?", ref: "Davy's Electric Discovery",
          choices: ["Electricity", "Cold water", "Sunlight", "Sound waves"] },
        { q: "Which element did Davy discover first?", ref: "Davy's Electric Discovery",
          choices: ["Potassium", "Lithium", "Cesium", "Francium"] },
        { q: "Where does the symbol Na for sodium come from?", ref: "Mystery Letters",
          choices: ["The Latin name natrium", "The word nature", "Davy's middle name", "The word nail"] },
        { q: "Why was lithium given its name?", ref: "Lithium, the Stone Metal",
          choices: ["It was found in a stone", "It is very bright", "It floats on oil", "It was found in a lake"] },
        { q: "What tool did Bunsen and Kirchhoff use to find cesium and rubidium?", ref: "Colors in a Flame",
          choices: ["A spectroscope", "A telescope", "A thermometer", "A microscope"] },
        { q: "What color lines led to the discovery of cesium?", ref: "Colors in a Flame",
          choices: ["Sky blue", "Dark red", "Bright yellow", "Lime green"] },
        { q: "Who discovered francium in 1939?", ref: "The Last One Found in Nature",
          choices: ["Marguerite Perey", "Marie Curie", "Humphry Davy", "Robert Bunsen"] },
        { q: "Which alkali metal is used in the batteries of most tablets and phones?", ref: "Lithium Powers Your Gadgets",
          choices: ["Lithium", "Sodium", "Rubidium", "Francium"] },
        { q: "What does your body use sodium and potassium for?", ref: "Sodium and Potassium Keep You Going",
          choices: ["Sending signals along your nerves", "Growing longer hair", "Seeing in the dark", "Making your bones glow"] },
        { q: "Which element's vibrations are used to officially define one second?", ref: "Clocks That Keep Perfect Time",
          choices: ["Cesium", "Potassium", "Lithium", "Sodium"] }
      ],
      think: "If you discovered a brand new element, what would you name it, and what would you want it to be able to do?"
    }
  },
  {
    id: "chemical-bonds",
    title: "How Atoms Stick Together: The Science of Bonds",
    voice: "plain",
    intro: "Everything around you, from the water you drink to the pencil in your hand, is made of atoms holding on to each other. The ways atoms hold on are called chemical bonds, and once you understand them, you can explain why salt makes cubes, why ice floats, and why a diamond is so hard.",
    sections: [
      { title: "Tiny Building Blocks", text: [
        "An atom is the smallest piece of an element that still acts like that element. Atoms are so small that a single drop of water holds more than a billion trillion of them.",
        "Every atom has a center called the nucleus, which holds particles called protons and neutrons. Zooming around the nucleus are even tinier particles called electrons. Protons have a positive electric charge and electrons have a negative charge. Opposite charges pull on each other, which keeps the electrons close to the nucleus. Scientists know of 118 different elements, and each one has its own number of protons."
      ]},
      { title: "Electron Shells", text: [
        "Electrons do not move around the nucleus in a random jumble. They are arranged in layers called shells, a bit like the layers of an onion. The first shell, closest to the nucleus, can hold only 2 electrons. The next shell can hold 8.",
        "The electrons in the outermost shell are the important ones for bonding. Scientists call them valence electrons (say VAY-lents). They are the ones that get shared, given away, or grabbed when atoms connect."
      ]},
      { title: "Why Atoms Bond", text: [
        "Atoms are most stable when their outer shell is full. A few elements, like helium, neon, and argon, already have full outer shells. They are called the noble gases, and they almost never bond with anything. They are already content.",
        "Most other atoms have outer shells that are only partly full. To fill them up, atoms give away, take, or share electrons with other atoms. That is what a chemical bond is: two atoms held together because of how they handle their electrons. There are three main kinds of bonds: ionic, covalent, and metallic."
      ]},
      { title: "The Giver and the Taker", text: [
        "Sodium has just one electron in its outer shell, and it is eager to give it away. Chlorine has seven electrons in its outer shell, so it needs just one more to be full. When they meet, sodium hands its electron to chlorine.",
        "Now sodium has one more proton than electrons, so it has a positive charge. Chlorine has one extra electron, so it has a negative charge. Atoms with a charge are called ions (say EYE-ons). The positive sodium ion and the negative chloride ion pull on each other, and that pull is called an ionic bond.",
        "Here is the amazing part. Sodium is a wild metal that bursts into flame in water, and chlorine is a poisonous gas. Bonded together, they make sodium chloride, which is ordinary table salt. Billions of these ions stack up in a neat pattern, which is why a grain of salt under a magnifying glass looks like a tiny cube."
      ]},
      { title: "Sharing Electrons", text: [
        "Not every pair of atoms has a giver and a taker. Sometimes both atoms want electrons, so they share. When two atoms share a pair of electrons, they form a covalent bond (say co-VAY-lent). The shared electrons count toward both atoms' outer shells, so both get closer to full.",
        "In 1916, an American chemist named Gilbert Lewis came up with the idea that a covalent bond is a shared pair of electrons. He drew atoms as letters with dots around them to show their outer electrons. Students all over the world still draw these Lewis dot diagrams today."
      ]},
      { title: "Molecules and Formulas", text: [
        "When atoms join with covalent bonds, they form a molecule. Scientists write molecules with a short code called a formula. Water is H2O, which means two hydrogen atoms bonded to one oxygen atom. Carbon dioxide, the gas you breathe out, is CO2: one carbon atom and two oxygen atoms.",
        "Atoms can also share more than one pair of electrons. Sharing two pairs makes a double bond, and sharing three pairs makes a triple bond. The oxygen you breathe is two oxygen atoms joined by a double bond. Nitrogen, which makes up about 78 percent of the air, is two nitrogen atoms joined by a triple bond. That bond is so strong that nitrogen hardly reacts with anything."
      ]},
      { title: "Water, the Lopsided Molecule", text: [
        "Sharing is not always fair. In a water molecule, the oxygen atom pulls on the shared electrons harder than the hydrogen atoms do. The electrons spend more time near the oxygen, so that end of the molecule is slightly negative and the hydrogen ends are slightly positive.",
        "A water molecule is also bent, shaped a bit like a boomerang. Because it has a slightly negative end and a slightly positive end, scientists call it a polar molecule, like a magnet with two poles."
      ]},
      { title: "Hydrogen Bonds", text: [
        "Because water molecules have charged ends, the positive hydrogen end of one water molecule is attracted to the negative oxygen end of another. This pull between molecules is called a hydrogen bond. It is much weaker than the bonds inside a molecule, but there are so many of them that they matter a lot.",
        "Hydrogen bonds make water molecules cling together. That is why water forms round drops and why some insects can walk across the top of a pond. When water freezes, hydrogen bonds lock the molecules into an open pattern with lots of space. That makes ice lighter than liquid water, so ice floats."
      ]},
      { title: "Metallic Bonds", text: [
        "Metals bond in their own special way. In a piece of metal, each atom lets go of its outer electrons, and those electrons drift freely among all the atoms. Scientists call this a sea of electrons. The positive metal atoms are held together by the sea of negative electrons flowing around them.",
        "This explains a lot about metals. Because the electrons can flow, metals carry electricity, which is why wires are made of copper. And because the atoms can slide past each other without breaking their bonds, metals bend instead of shattering like glass."
      ]},
      { title: "Carbon the Connector", text: [
        "Carbon has four electrons in its outer shell, so it can form four bonds at once. That makes it the champion connector. Carbon atoms can link into long chains, rings, and branching shapes, and they form the molecules found in every living thing.",
        "The way carbon atoms bond can change everything. In diamond, every carbon atom is bonded tightly to four others in all directions, making it the hardest natural material on Earth. In graphite, the carbon atoms form flat sheets that slide past each other easily. Graphite is the gray stuff in a pencil, and those sliding sheets are why it leaves a mark on paper. Diamond and graphite are both pure carbon. Only the bonds are different."
      ]},
      { title: "Breaking and Making Bonds", text: [
        "A chemical reaction happens when bonds break and new bonds form, rearranging atoms into new substances. Atoms are never created or destroyed in a reaction. They just find new partners.",
        "When you mix baking soda and vinegar, their atoms rearrange, and one of the new molecules is carbon dioxide gas, which makes all those bubbles. When wood burns, the new bonds that form are stronger than the old ones, and the extra energy comes out as heat and light."
      ]},
      { title: "The Scientist of Bonds", text: [
        "One of the most famous scientists to study bonds was an American chemist named Linus Pauling. He explained why atoms bond in the shapes they do and how strongly different atoms pull on electrons.",
        "In 1954, Pauling won the Nobel Prize in Chemistry for his research into the nature of the chemical bond. His book about bonds became one of the most important chemistry books ever written."
      ]}
    ],
    closing: "Every time you sprinkle salt, sip water, or write with a pencil, you are seeing billions of tiny bonds at work, holding the whole world together one electron at a time.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What kind of electric charge does an electron have?", ref: "Tiny Building Blocks",
          choices: ["Negative", "Positive", "No charge at all", "It changes every second"] },
        { q: "How many electrons can the first electron shell hold?", ref: "Electron Shells",
          choices: ["2", "8", "1", "18"] },
        { q: "What are the electrons in an atom's outermost shell called?", ref: "Electron Shells",
          choices: ["Valence electrons", "Nucleus electrons", "Noble electrons", "Sleepy electrons"] },
        { q: "Why do noble gases like neon almost never bond?", ref: "Why Atoms Bond",
          choices: ["Their outer shells are already full", "They have no electrons", "They are too heavy to move", "They only bond on cold days"] },
        { q: "In table salt, what does sodium do with its outer electron?", ref: "The Giver and the Taker",
          choices: ["Gives it to chlorine", "Shares it with hydrogen", "Keeps it forever", "Throws it into the air"] },
        { q: "What is an atom with an electric charge called?", ref: "The Giver and the Taker",
          choices: ["An ion", "A molecule", "A shell", "A crystal"] },
        { q: "What shape do salt grains look like under a magnifying glass?", ref: "The Giver and the Taker",
          choices: ["Tiny cubes", "Tiny spheres", "Tiny stars", "Tiny pyramids"] },
        { q: "In a covalent bond, what do two atoms do with electrons?", ref: "Sharing Electrons",
          choices: ["Share a pair", "Trade them for protons", "Throw them away", "Hide them in the nucleus"] },
        { q: "What did Gilbert Lewis use to show an atom's outer electrons?", ref: "Sharing Electrons",
          choices: ["Dots around letters", "Colored stripes", "Tiny triangles", "Numbers in circles"] },
        { q: "What kind of bond holds the two atoms of a nitrogen molecule together?", ref: "Molecules and Formulas",
          choices: ["A triple bond", "A single bond", "A double bond", "A metallic bond"] },
        { q: "In a water molecule, which end is slightly negative?", ref: "Water, the Lopsided Molecule",
          choices: ["The oxygen end", "The hydrogen ends", "Neither end", "Whichever end faces up"] },
        { q: "Why does ice float?", ref: "Hydrogen Bonds",
          choices: ["Hydrogen bonds lock it into an open pattern", "Ice is full of tiny air bubbles", "Frozen water loses its oxygen", "Cold things always float"] },
        { q: "Why can metals carry electricity?", ref: "Metallic Bonds",
          choices: ["Their electrons flow freely", "They have no electrons", "Their atoms are very large", "They are always cold"] },
        { q: "How are diamond and graphite different?", ref: "Carbon the Connector",
          choices: ["Their carbon atoms bond differently", "Diamond has no carbon in it", "Graphite is made of metal", "Diamond is made of salt"] },
        { q: "What did Linus Pauling win the Nobel Prize for in 1954?", ref: "The Scientist of Bonds",
          choices: ["His research on the chemical bond", "Discovering the electron", "Inventing the pencil", "Finding the element neon"] }
      ],
      think: "If you could design a brand new molecule, which atoms would you put together, and what would you want your molecule to do?"
    }
  },
  {
    id: "think-like-a-debater-part-1",
    title: "Think Like a Debater, Part I: What Makes a Good Argument",
    voice: "plain",
    intro: "People argue all the time, but a good argument is not a shouting match. It is a way of giving someone reasons to believe something, and it has three parts you can learn to spot. This is Part I of a three part series about thinking like a debater.",
    sections: [
      { title: "What Is an Argument?", text: [
        "When most people hear the word argument, they picture two people yelling at each other. But in thinking and debate, an argument means something different. An argument is a set of reasons that tries to show something is true.",
        "Every good argument has three parts: a claim, evidence, and reasoning. Once you learn to spot these three parts, you can test any argument you hear, whether it comes from a friend, a commercial, or a book. You can also build stronger arguments of your own."
      ]},
      { title: "An Old Idea", text: [
        "People have studied arguments for a very long time. More than 2,300 years ago, a Greek thinker named Aristotle wrote about how to tell good reasoning from bad reasoning. The study of good reasoning is called logic, and Aristotle is often called the father of logic.",
        "Aristotle believed that clear thinking was a skill people could learn and practice. Students still study his ideas today."
      ]},
      { title: "The Claim", text: [
        "The claim is the main point, the thing the person wants you to believe. \"Our town needs a new park.\" \"Cats make better pets than dogs.\" \"It's going to rain this afternoon.\" Each of these is a claim.",
        "A good claim is clear. \"Parks are nice\" is fuzzy, but \"Our town needs a bigger park with a dog area\" tells you exactly what the person thinks. If you can't figure out what someone's claim is, it is hard to decide whether you agree."
      ]},
      { title: "The Evidence", text: [
        "Evidence is the information that supports the claim. It can be facts, measurements, things someone saw, examples, or what experts have found. If you claim it will rain this afternoon, your evidence might be dark clouds in the sky and a weather forecast that says rain is very likely.",
        "A claim without evidence is just a statement. Saying something loudly, or saying it over and over, does not make it true. Good thinkers always ask, \"How do you know?\""
      ]},
      { title: "The Reasoning", text: [
        "Reasoning is the bridge that connects the evidence to the claim. It explains why the evidence supports the point. Dark clouds are evidence, but the reasoning is that dark clouds like these usually bring rain.",
        "Sometimes the evidence is true but the bridge is broken. Imagine someone says, \"My friend has a red bike and she is fast, so red bikes make you fast.\" The facts may be true, but the reasoning does not hold up. Her speed probably comes from her strong legs, not the paint."
      ]},
      { title: "Facts and Opinions", text: [
        "A fact is something that can be checked and shown to be true or false. \"Chocolate comes from cacao beans\" is a fact. An opinion is what someone thinks or prefers. \"Chocolate is the best flavor\" is an opinion.",
        "Opinions are not bad. Everyone has them, and arguing about them can be fun. But a strong argument for an opinion still uses facts as evidence. \"Chocolate is the best flavor because it won our class taste test\" is much stronger than \"Chocolate is the best because I said so.\""
      ]},
      { title: "How Strong Is the Evidence?", text: [
        "Not all evidence is equally strong. If one person says a spelling app made him a better speller, that is one story. A study that tested hundreds of students is much stronger evidence, because it doesn't depend on one person's luck or memory.",
        "It also matters where evidence comes from. Ask two questions. Was this source in a position to know? And does the source gain something if you believe it? A weather scientist knows a lot about storms. A company selling umbrellas might have a reason to say rain is coming."
      ]},
      { title: "Testing It Again", text: [
        "Scientists have a great way to check evidence: they repeat the experiment. If a result is real, other scientists should get the same result when they try it again. This is called replication (say rep-lih-KAY-shun).",
        "A famous example is the marshmallow test. In the 1960s and early 1970s, a scientist named Walter Mischel at Stanford University offered young children one marshmallow now, or two if they waited. Later, his team reported that kids who waited longer tended to do better as teenagers. In 2018, a team led by Tyler Watts tried the idea again with about 900 children. They found the link was much weaker than people had thought. Testing again made the answer more accurate."
      ]},
      { title: "Changing Your Mind", text: [
        "Good thinkers are willing to change their minds when they find better evidence. That is not losing. It is learning.",
        "In 2006, scientists did exactly that. Since its discovery in 1930, Pluto had been called the ninth planet. But astronomers kept finding other icy worlds in the same part of space, including one called Eris that is about the same size as Pluto. Scientists agreed on a new definition of a planet, and Pluto became a dwarf planet. They changed their minds because the evidence changed."
      ]},
      { title: "Build Your Own", text: [
        "You can build a strong argument with a simple pattern: claim, because, for example. \"Our school should have a reading corner, because it would give students a quiet place to read. For example, the library is so full at lunch that some kids can't find a seat.\"",
        "Then test your own argument the way you would test someone else's. Is your claim clear? Is your evidence true and strong? Does your reasoning really connect them? If something is weak, fix it before you share it. In Part II, you will learn about sneaky arguments that sound good but are broken inside."
      ]}
    ],
    closing: "A claim tells you what someone thinks, evidence shows why, and reasoning connects the two, so the next time someone tries to convince you of something, you will know exactly what to look for.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "In thinking and debate, what is an argument?", ref: "What Is an Argument?",
          choices: ["A set of reasons to show something is true", "A loud fight between two people", "A list of your favorite things", "A story with a happy ending"] },
        { q: "What are the three parts of a good argument?", ref: "What Is an Argument?",
          choices: ["Claim, evidence, and reasoning", "Question, answer, and guess", "Beginning, middle, and end", "Facts, feelings, and jokes"] },
        { q: "Who is often called the father of logic?", ref: "An Old Idea",
          choices: ["Aristotle", "Albert Einstein", "Walter Mischel", "Isaac Newton"] },
        { q: "What is the claim in an argument?", ref: "The Claim",
          choices: ["The main point someone wants you to believe", "The proof that backs up the point", "The bridge between the ideas", "The loudest part of the argument"] },
        { q: "What question do good thinkers always ask?", ref: "The Evidence",
          choices: ["How do you know?", "Who said it first?", "Is it popular?", "Can I have a snack?"] },
        { q: "What does reasoning do in an argument?", ref: "The Reasoning",
          choices: ["Connects the evidence to the claim", "Makes the argument longer", "Adds a funny story", "Repeats the claim louder"] },
        { q: "What is wrong with the argument that red bikes make you fast?", ref: "The Reasoning",
          choices: ["The reasoning does not hold up", "Bikes cannot be painted red", "The friend does not own a bike", "Fast people never ride bikes"] },
        { q: "Which of these is an opinion?", ref: "Facts and Opinions",
          choices: ["Chocolate is the best flavor", "Chocolate comes from cacao beans", "Ice cream is a frozen food", "Cacao beans grow on trees"] },
        { q: "Which is usually the strongest evidence?", ref: "How Strong Is the Evidence?",
          choices: ["A study that tested hundreds of students", "One story from one person", "A rumor heard at recess", "A guess made in a hurry"] },
        { q: "Why might an umbrella company's rain forecast deserve a second look?", ref: "How Strong Is the Evidence?",
          choices: ["It gains something if you believe it", "Umbrella makers cannot see the sky", "Companies are not allowed to talk about weather", "It only sells umbrellas in summer"] },
        { q: "What is it called when scientists repeat an experiment to check a result?", ref: "Testing It Again",
          choices: ["Replication", "Imagination", "Decoration", "Celebration"] },
        { q: "What did the 2018 marshmallow study find?", ref: "Testing It Again",
          choices: ["The link was weaker than people thought", "Every child ate the marshmallow", "Waiting made kids grow taller", "Marshmallows make kids smarter"] },
        { q: "What happened to Pluto in 2006?", ref: "Changing Your Mind",
          choices: ["It became a dwarf planet", "It was discovered for the first time", "It became the biggest planet", "It disappeared from space"] },
        { q: "Why did scientists change their minds about Pluto?", ref: "Changing Your Mind",
          choices: ["They found other icy worlds like Eris", "Pluto suddenly got much smaller", "Pluto moved out of the solar system", "A famous singer asked them to"] },
        { q: "What simple pattern can help you build an argument?", ref: "Build Your Own",
          choices: ["Claim, because, for example", "First, next, last", "Who, what, where", "Ready, set, go"] }
      ],
      think: "What is something you changed your mind about, and what made you change it?"
    }
  },
  {
    id: "think-like-a-debater-part-2",
    title: "Think Like a Debater, Part II: Sneaky Arguments",
    voice: "plain",
    intro: "Some arguments sound smart but are broken on the inside. These sneaky arguments are called fallacies, and once you learn their names, you will start spotting them everywhere, especially in commercials. This is Part II of a three part series about thinking like a debater.",
    sections: [
      { title: "What Is a Fallacy?", text: [
        "A good argument has three parts: a claim, evidence that supports it, and reasoning that connects the two. A fallacy (say FAL-uh-see) is a mistake in reasoning. The argument might sound convincing, but the connection between the evidence and the claim is broken.",
        "The word comes from a Latin word that means a trick. Some people use fallacies on purpose to fool others. But most of the time, people use them by accident, and that includes all of us. Learning their names helps you catch them in other people's arguments and in your own."
      ]},
      { title: "The Bandwagon", text: [
        "\"Everyone has one, so you should get one too!\" This is the bandwagon fallacy. It says something must be good or true because lots of people like it or believe it.",
        "The name comes from old parades, where a wagon carried the band. People who wanted to join the fun would jump on the bandwagon. But popular does not mean true. For hundreds of years, most people believed the Sun moved around the Earth, and they were all wrong."
      ]},
      { title: "The Straw Man", text: [
        "Imagine your friend says, \"I think we should have less homework on weekends.\" Someone answers, \"So you think kids should never have to learn anything? That's silly!\" But your friend never said that. The person changed the argument into a weaker, sillier one that is easier to knock down.",
        "This is called a straw man. A scarecrow stuffed with straw is much easier to knock over than a real person. When someone attacks a twisted version of your idea instead of the real one, they are fighting a straw man."
      ]},
      { title: "Attacking the Person", text: [
        "\"Don't listen to her idea for the science fair. She can't even tie her shoes right!\" This argument attacks the person instead of the idea. Whether someone can tie shoes has nothing to do with whether their science idea is good.",
        "This fallacy has a Latin name, ad hominem (say ad HOM-ih-nem), which means \"to the person.\" A good argument talks about the idea, not about the person who shared it."
      ]},
      { title: "The Slippery Slope", text: [
        "\"If we let you stay up 15 minutes late tonight, next you'll want to stay up an hour late, then all night, and then you'll sleep through school forever!\" This is a slippery slope. It claims one small step will lead to a chain of bigger and bigger disasters, without showing evidence for each step.",
        "Sometimes one thing really does lead to another. The fallacy happens when someone skips the evidence and just assumes the worst. Ask, \"How do we know each step will actually happen?\""
      ]},
      { title: "The False Choice", text: [
        "\"Either you love soccer, or you hate sports.\" This argument pretends there are only two choices when there are really many more. You could love swimming, like soccer a little, or enjoy watching sports without playing. This is called a false choice.",
        "Watch out for the words either and or. Sometimes there really are only two choices, but often there is a whole rainbow of options in between."
      ]},
      { title: "False Cause", text: [
        "\"I wore my lucky socks and our team won, so my socks made us win!\" This mistake assumes that because one thing happened before another, the first thing caused the second. It is called false cause.",
        "A rooster crows every morning just before the sun comes up. That does not mean the rooster makes the sun rise. Just because two things happen in order does not mean one caused the other."
      ]},
      { title: "The Ice Cream Puzzle", text: [
        "Here is a puzzle. In summer, ice cream sales go up, and so do sunburns. Does ice cream cause sunburns? Of course not! Both things go up in hot, sunny weather. The sunshine is the hidden cause behind both.",
        "When two things go up and down together, scientists say they are correlated (say KOR-uh-lay-ted). But things that are correlated don't always cause each other. Before you believe that one thing causes another, look for a hidden cause."
      ]},
      { title: "Cherry Picking", text: [
        "Imagine a cereal box that says, \"Kids love it! One boy said, 'Best cereal ever!'\" But what if 99 other kids said it tasted like cardboard? Choosing only the evidence that helps your side and hiding the rest is called cherry picking.",
        "The name comes from picking cherries. If you show off only the ripest, best looking ones, people might think the whole tree is perfect. To catch cherry picking, ask, \"What evidence am I not seeing?\""
      ]},
      { title: "The Wrong Expert", text: [
        "Experts are a great source of evidence, as long as they are experts in the right thing. A famous basketball player knows a lot about basketball. But when that player appears in a commercial for a snack, being great at basketball does not make them an expert on snacks or health.",
        "This is called an appeal to the wrong authority. Before you trust someone's opinion, ask, \"Is this person an expert in this exact subject?\""
      ]},
      { title: "Spotting Fallacies in Ads", text: [
        "Commercials are great places to hunt for fallacies, because their whole job is to convince you. \"The toy everyone is talking about!\" is a bandwagon. A movie star selling toothpaste is the wrong expert. A few happy reviews printed on a box might be cherry picking.",
        "That doesn't mean everything in an ad is false. It means you should look for real evidence before you decide."
      ]},
      { title: "Catching Fallacies Kindly", text: [
        "When you spot a fallacy, it is tempting to shout, \"Gotcha!\" But it works better to ask a friendly question, like \"Is that really the only choice?\" or \"How do we know the socks did it?\" Questions help everyone think, and nobody feels attacked.",
        "One more important rule: an argument with a fallacy in it is not automatically wrong. Lucky socks can't win a game, but the team really did win! A fallacy only means that argument doesn't prove its point. In Part III, you will learn how to use all these skills in a real debate."
      ]}
    ],
    closing: "Sneaky arguments are everywhere, but now you know their names, and a fallacy you can name is a fallacy that can't fool you.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What is a fallacy?", ref: "What Is a Fallacy?",
          choices: ["A mistake in reasoning", "A true fact", "A kind of fruit", "A debate trophy"] },
        { q: "What does the Latin word behind fallacy mean?", ref: "What Is a Fallacy?",
          choices: ["A trick", "A gift", "A song", "A ladder"] },
        { q: "Which of these is a bandwagon argument?", ref: "The Bandwagon",
          choices: ["Everyone has one, so you should too", "Scientists tested it many times", "It won a safety award", "The weather report predicts rain"] },
        { q: "What did most people believe for hundreds of years that turned out to be wrong?", ref: "The Bandwagon",
          choices: ["The Sun moved around the Earth", "Fish could breathe air", "Cats could talk", "Rain fell upward"] },
        { q: "Why is the straw man fallacy named after a scarecrow?", ref: "The Straw Man",
          choices: ["A straw figure is easier to knock over than a real person", "Farmers invented the fallacy", "Scarecrows are good at arguing", "Debaters used to wear straw hats"] },
        { q: "What does an ad hominem argument attack?", ref: "Attacking the Person",
          choices: ["The person instead of the idea", "The evidence instead of the claim", "The judge instead of the team", "The weather instead of the game"] },
        { q: "A slippery slope claims that one small step will lead to what?", ref: "The Slippery Slope",
          choices: ["A chain of bigger disasters", "A prize at the end", "A happy surprise", "Nothing at all"] },
        { q: "\"Either you love soccer, or you hate sports\" is an example of which fallacy?", ref: "The False Choice",
          choices: ["False choice", "Straw man", "Cherry picking", "Wrong expert"] },
        { q: "Why doesn't a rooster's crow make the sun rise?", ref: "False Cause",
          choices: ["Happening first doesn't mean causing", "Roosters sleep through every sunrise", "The sun rises in the evening", "Roosters only crow at noon"] },
        { q: "What is the hidden cause behind both ice cream sales and sunburns going up?", ref: "The Ice Cream Puzzle",
          choices: ["Hot, sunny weather", "Sugar in the ice cream", "Cold winter days", "Melting ice cream cones"] },
        { q: "What do scientists call two things that go up and down together?", ref: "The Ice Cream Puzzle",
          choices: ["Correlated", "Combined", "Canceled", "Copied"] },
        { q: "What is cherry picking?", ref: "Cherry Picking",
          choices: ["Showing only the evidence that helps your side", "Asking an expert in the right subject", "Repeating an experiment to check it", "Choosing the fairest judge"] },
        { q: "Why is a basketball star selling a snack an example of the wrong expert?", ref: "The Wrong Expert",
          choices: ["Basketball skill doesn't make someone a snack expert", "Basketball players are not allowed to eat snacks", "Snacks can't be shown in commercials", "The player is too tall to fit on screen"] },
        { q: "Why are commercials good places to hunt for fallacies?", ref: "Spotting Fallacies in Ads",
          choices: ["Their job is to convince you", "They are always very long", "They only play at night", "They never use pictures"] },
        { q: "If an argument contains a fallacy, what does that mean?", ref: "Catching Fallacies Kindly",
          choices: ["The argument doesn't prove its point", "The claim is definitely false", "The person is lying on purpose", "The argument wins automatically"] }
      ],
      think: "Think of a commercial or ad you have seen. Which sneaky argument did it use, and how would you explain the trick to a friend?"
    }
  },
  {
    id: "think-like-a-debater-part-3",
    title: "Think Like a Debater, Part III: How Debate Works",
    voice: "plain",
    intro: "A debate is an argument with rules, where two sides take turns making their case and a judge decides who argued better. It is where good arguments, careful listening, and spotting sneaky reasoning all come together. This is Part III of a three part series about thinking like a debater.",
    sections: [
      { title: "What Is a Debate?", text: [
        "A debate is not a fight. It is a contest of ideas with rules. Two sides argue about the same topic, take turns speaking, and follow time limits. Usually a judge or a group of judges listens and decides which side made the stronger case.",
        "Here is a surprising thing: in a debate, you are not really trying to convince the other team. You are trying to convince the judge. That means speaking clearly, staying calm, and explaining your evidence so that anyone could follow it."
      ]},
      { title: "Aristotle's Three Tools", text: [
        "More than 2,300 years ago, the Greek thinker Aristotle wrote a book called Rhetoric about persuasion, the skill of convincing people. He described three main tools a speaker can use.",
        "Ethos (say EE-thos) means trust: people listen to a speaker who seems honest and knows the subject. Pathos (say PAY-thos) means feelings: a story that makes people care can be powerful. Logos (say LOH-gos) means logic: clear reasons and evidence.",
        "Good debaters use all three, but logos is the backbone. A sad story or a confident voice can't make up for weak evidence, and a good judge will notice."
      ]},
      { title: "The Resolution", text: [
        "Every debate starts with a topic written as a statement, called a resolution. For example: \"Resolved: Cats make better pets than dogs.\"",
        "One side, often called the affirmative, argues that the resolution is true. The other side, often called the negative, argues against it. In many debates, the negative side doesn't have to prove that dogs are better. It can win by showing that the affirmative side hasn't proved its claim."
      ]},
      { title: "Taking Turns", text: [
        "Debates follow an order. First come the opening speeches, sometimes called constructive speeches, where each side builds its case with claims, evidence, and reasoning. Many debates also have a cross examination, where one side asks the other side questions.",
        "Next come rebuttals, and finally closing speeches, where each side sums up why it should win. Every speech has a time limit, so debaters have to choose their best points instead of saying everything they can think of."
      ]},
      { title: "Rebuttal", text: [
        "A rebuttal (say rih-BUT-ul) is when you answer the other side's arguments. It is where all your thinking skills come together. Did they make a clear claim? Is their evidence strong, or is it just one story? Does their reasoning really connect? Did they use a fallacy, like a false choice or a bandwagon?",
        "The secret to a good rebuttal is listening. Debaters take notes while the other side talks, so they can answer the actual points, not what they think was said. Answering something the other side never said would be a straw man, the fallacy of attacking a twisted version of someone's idea."
      ]},
      { title: "Arguing the Other Side", text: [
        "In many school debate competitions, debaters don't get to choose their side. They prepare arguments for both sides, and sometimes a coin flip decides which side they argue. That means a debater who loves dogs might have to argue that cats are better.",
        "This might sound unfair, but it is one of the most valuable parts of debate. When you have to argue the other side, you discover that people who disagree with you often have good reasons. It makes you a fairer thinker and a better listener."
      ]},
      { title: "The Steel Man", text: [
        "A straw man is a weak, twisted version of someone's argument. Good debaters do the opposite. They build a steel man: the strongest, fairest version of the other side's argument.",
        "If you can beat the strongest version of an argument, you have truly won. And if you can't, maybe the other side has a point worth thinking about. A good test is to explain the other side's view so well that they would say, \"Yes, that's exactly what I think.\""
      ]},
      { title: "A Famous Debate", text: [
        "In 1858, Abraham Lincoln and Stephen Douglas were running for the same seat in the United States Senate, representing Illinois. They held seven debates in towns across Illinois, and thousands of people came to listen. Their biggest topic was whether slavery should be allowed to spread into new parts of the country.",
        "Douglas won the Senate seat. But the debates made Lincoln famous across the country, and two years later, in 1860, he was elected president. Today, a style of one on one debate used in high schools is called Lincoln Douglas debate in their honor."
      ]},
      { title: "Good Sports", text: [
        "Debaters can argue hard and still be kind. The golden rule of debate is to attack ideas, not people. Many debates end with the two sides shaking hands, and debaters on opposite sides often become good friends.",
        "Losing a debate is not a disaster. Every debate teaches you something, like which evidence worked, which point you forgot, or what the other side saw that you missed."
      ]},
      { title: "Try It at Home", text: [
        "You can hold a debate at home. Pick a fun resolution, like \"Resolved: Summer is the best season\" or \"Resolved: Kids should get to pick dinner once a week.\" Flip a coin to choose sides. Each side gets two minutes to make its case and one minute for a rebuttal. Someone who isn't debating can be the judge.",
        "Then switch sides and debate the same topic again. You may be surprised by how good the other side's arguments are once you have to make them yourself."
      ]},
      { title: "Why Debate Matters", text: [
        "Debate builds skills you will use your whole life. You learn to speak clearly, think on your feet, listen carefully, and back up what you say with evidence. Those skills help in school, in jobs, and in everyday decisions.",
        "Most of all, debate teaches you that a disagreement doesn't have to be a fight. It can be a way for two people to figure out what is true, together."
      ]}
    ],
    closing: "A good debater builds strong arguments, spots sneaky ones, and truly listens to the other side, and those skills make anyone a better thinker, on a debate stage or anywhere else.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "In a debate, who are you mainly trying to convince?", ref: "What Is a Debate?",
          choices: ["The judge", "The other team", "Your own teammates", "The person keeping time"] },
        { q: "In Aristotle's three tools, what does logos mean?", ref: "Aristotle's Three Tools",
          choices: ["Logic", "Trust", "Feelings", "Loudness"] },
        { q: "Which of Aristotle's tools means trust?", ref: "Aristotle's Three Tools",
          choices: ["Ethos", "Pathos", "Logos", "Nachos"] },
        { q: "What is a resolution in a debate?", ref: "The Resolution",
          choices: ["The topic written as a statement", "The prize for the winner", "The judge's final score", "A promise made on New Year's Day"] },
        { q: "Which side argues that the resolution is true?", ref: "The Resolution",
          choices: ["The affirmative", "The negative", "The judge", "The audience"] },
        { q: "What happens during a cross examination?", ref: "Taking Turns",
          choices: ["One side asks the other side questions", "The judge gives a long speech", "Both sides sing a song", "The audience votes on a winner"] },
        { q: "Why do debaters have to choose their best points?", ref: "Taking Turns",
          choices: ["Every speech has a time limit", "Judges only like three points", "Evidence is not allowed", "The microphones turn off"] },
        { q: "What is a rebuttal?", ref: "Rebuttal",
          choices: ["Answering the other side's arguments", "The very first speech of a debate", "The handshake at the end", "The coin flip that picks sides"] },
        { q: "Why do debaters take notes while the other side talks?", ref: "Rebuttal",
          choices: ["So they answer the actual points", "So they can copy the other speech", "So the judge thinks they are busy", "So they can draw pictures"] },
        { q: "In some school competitions, what decides which side a debater argues?", ref: "Arguing the Other Side",
          choices: ["A coin flip", "A spelling test", "A footrace", "A vote by parents"] },
        { q: "What is a steel man?", ref: "The Steel Man",
          choices: ["The strongest, fairest version of the other side", "A weak, twisted version of an argument", "A robot that judges debates", "A metal trophy for the winner"] },
        { q: "In 1858, what were Lincoln and Douglas running for?", ref: "A Famous Debate",
          choices: ["A seat in the United States Senate", "President of the United States", "Governor of Illinois", "Mayor of Chicago"] },
        { q: "How many debates did Lincoln and Douglas hold?", ref: "A Famous Debate",
          choices: ["Seven", "Two", "Twelve", "Fifty"] },
        { q: "What is the golden rule of debate?", ref: "Good Sports",
          choices: ["Attack ideas, not people", "Always speak the loudest", "Never take notes", "Talk as fast as you can"] },
        { q: "After a debate at home, what does the article suggest doing next?", ref: "Try It at Home",
          choices: ["Switch sides and debate again", "Declare yourself the winner", "Never debate that topic again", "Ask the judge to leave"] }
      ],
      think: "Pick something you believe, then write the best argument someone could make against it. Was it harder or easier than you expected?"
    }
  },
  {
    id: "war-that-changed-everything-part-1",
    title: "The War That Changed Everything, Part I: The Powder Keg",
    voice: "plain",
    intro: "In the summer of 1914, one wrong turn on a city street helped start a war that would pull in most of the world. This is Part I of a five part series about World War I and the years after it, and it explains how Europe became a powder keg just waiting for a spark.",
    sections: [
      { title: "Europe in 1914", text: [
        "In 1914, much of the world was ruled by a handful of powerful European countries. Many of them had kings or emperors. Some of those rulers were even related. King George V of Britain, Kaiser Wilhelm II of Germany, and Tsar Nicholas II of Russia were all cousins.",
        "France and Germany, two of Europe's biggest powers, had not fought each other in more than 40 years, and many people believed a huge war could never happen again. They were wrong. Historians often remember the four big causes of World War I with the word MAIN: militarism, alliances, imperialism, and nationalism."
      ]},
      { title: "Militarism", text: [
        "Militarism (say MIL-ih-tuh-riz-um) means a country believes a big, powerful military is the best way to be strong and safe. Before 1914, the biggest countries in Europe were building larger and larger armies and drawing up detailed plans for war.",
        "Britain and Germany were also in a race to build the biggest navy. In 1906, Britain launched a giant new battleship called HMS Dreadnought, and Germany rushed to build its own. When everyone is getting ready for a fight, it becomes much easier for one to start."
      ]},
      { title: "Alliances", text: [
        "An alliance is a promise between countries to help each other if one of them is attacked. By 1914, Europe was split into two teams. France, Russia, and Britain formed the Triple Entente (say on-TONT). Germany, Austria-Hungary, and Italy formed the Triple Alliance.",
        "Alliances were supposed to keep the peace, because no one would want to fight a whole team. But they also meant that a fight between two countries could quickly drag in everyone else, like a line of dominoes."
      ]},
      { title: "Imperialism", text: [
        "Imperialism means a powerful country taking control of other lands to build an empire. European countries had taken over huge parts of Africa and Asia. Britain had the largest empire in the world.",
        "Germany had only become one united country in 1871, and it felt it had arrived late. It wanted more colonies and more respect. This competition for land, money, and power made the big countries jealous and suspicious of each other."
      ]},
      { title: "Nationalism", text: [
        "Nationalism is a strong pride in your own nation, and a belief that it should be strong and independent. Pride in your country can be a good thing, but too much of it can make people see other nations as rivals or enemies.",
        "Nationalism also caused trouble inside empires. Austria-Hungary ruled many different peoples, and some of them wanted their own countries instead. The small country of Serbia wanted to unite the Slavic peoples of the region, including some who lived inside Austria-Hungary. The Balkans, the area around Serbia, had so many angry rivalries that people called it the powder keg of Europe."
      ]},
      { title: "A Wrong Turn in Sarajevo", text: [
        "On June 28, 1914, Archduke Franz Ferdinand, the man next in line to rule Austria-Hungary, visited the city of Sarajevo with his wife, Sophie. A group of young men who wanted to break the region away from Austria-Hungary had come to attack him. An attack that morning failed, and the archduke's visit continued.",
        "Later that day, his driver took a wrong turn and stopped the car to back up. By chance, one of the attackers, a 19 year old named Gavrilo Princip, was standing nearby. He shot and killed both the archduke and Sophie. That one moment was the spark that lit the powder keg."
      ]},
      { title: "The July Crisis", text: [
        "Austria-Hungary blamed Serbia for the attack. Before acting, it asked its ally Germany for help, and Germany promised to support Austria-Hungary no matter what. Historians call this promise the blank check, because it was like signing a check and letting someone else fill in the amount.",
        "Austria-Hungary sent Serbia a list of very harsh demands. Serbia agreed to most of them, but not all. On July 28, 1914, exactly one month after the archduke was killed, Austria-Hungary declared war on Serbia."
      ]},
      { title: "The Dominoes Fall", text: [
        "Now the alliances kicked in. Russia began getting its huge army ready to protect Serbia. Germany saw that as a threat and declared war on Russia, and then on Russia's ally, France.",
        "Germany's war plan was to defeat France quickly by marching through Belgium, a small country that had promised to stay out of wars. Britain had promised to protect Belgium, so when German soldiers marched in, Britain declared war on Germany on August 4, 1914. In about one week, a fight between two countries had become a war among Europe's greatest powers."
      ]},
      { title: "Over by Christmas", text: [
        "At first, crowds in many cities cheered. Young men rushed to join the army, and many people expected the war to be short and exciting. A popular saying was that the soldiers would be home by Christmas.",
        "Almost no one understood how much warfare had changed. Instead of a few months, the war would last more than four years."
      ]},
      { title: "A Surprise Switch", text: [
        "Not every country stuck with its team. Italy had been part of the Triple Alliance, but it stayed out of the war at first. In 1915, Italy switched sides and joined the Allies, the side of France, Russia, and Britain.",
        "Meanwhile, the Ottoman Empire, which ruled what is now Turkey and much of the Middle East, joined Germany and Austria-Hungary. Together with Bulgaria, they were called the Central Powers."
      ]},
      { title: "Why It Became a World War", text: [
        "Because the fighting countries had empires, the war spread across the globe. More than a million soldiers from India fought for Britain, along with soldiers from Canada, Australia, New Zealand, and Africa. Japan joined the Allies and fought German forces in Asia and the Pacific.",
        "There were battles in Europe, Africa, and the Middle East, and on the oceans. People at the time called it the Great War. Later, after an even bigger war came along, it became known as World War I."
      ]}
    ],
    closing: "Militarism, alliances, imperialism, and nationalism had filled Europe with gunpowder, and one wrong turn in Sarajevo lit the fuse that would change the whole world.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Which three rulers in 1914 were cousins?", ref: "Europe in 1914",
          choices: ["The rulers of Britain, Germany, and Russia", "The rulers of France, Italy, and Spain", "The rulers of Serbia, Japan, and India", "The rulers of Canada, Mexico, and Brazil"] },
        { q: "What do the letters in MAIN stand for?", ref: "Europe in 1914",
          choices: ["Militarism, alliances, imperialism, nationalism", "Money, armies, islands, navies", "Maps, allies, inventions, newspapers", "Mountains, airplanes, iron, nations"] },
        { q: "What was HMS Dreadnought?", ref: "Militarism",
          choices: ["A giant British battleship", "A German army general", "A treaty between two empires", "A famous railroad train"] },
        { q: "What is an alliance?", ref: "Alliances",
          choices: ["A promise to help each other if attacked", "A race to build the biggest navy", "A list of demands sent to an enemy", "A colony in Africa or Asia"] },
        { q: "Which countries formed the Triple Entente?", ref: "Alliances",
          choices: ["France, Russia, and Britain", "Germany, Austria-Hungary, and Italy", "Serbia, Belgium, and Japan", "Bulgaria, Turkey, and Spain"] },
        { q: "Which country had the largest empire in the world in 1914?", ref: "Imperialism",
          choices: ["Britain", "Germany", "Serbia", "Italy"] },
        { q: "What was the area around Serbia nicknamed?", ref: "Nationalism",
          choices: ["The powder keg of Europe", "The breadbasket of Europe", "The heart of the empire", "The land of cousins"] },
        { q: "Who was killed in Sarajevo on June 28, 1914?", ref: "A Wrong Turn in Sarajevo",
          choices: ["Archduke Franz Ferdinand and his wife Sophie", "The King of Britain and his son", "The Tsar of Russia and his brother", "The Kaiser of Germany and his cousin"] },
        { q: "What lucky chance helped Gavrilo Princip find the archduke?", ref: "A Wrong Turn in Sarajevo",
          choices: ["The driver took a wrong turn and stopped", "The archduke walked into a cafe", "Princip was hired as the driver", "A newspaper printed the archduke's map"] },
        { q: "Why is Germany's promise to Austria-Hungary called the blank check?", ref: "The July Crisis",
          choices: ["It promised support no matter what", "Germany forgot to sign it", "It was written on blank paper", "It promised to pay for a new navy"] },
        { q: "Why did Britain declare war on Germany?", ref: "The Dominoes Fall",
          choices: ["German soldiers marched into Belgium", "Germany attacked London first", "The Kaiser insulted the King", "Germany sank a British school ship"] },
        { q: "When did many people expect the soldiers to be home?", ref: "Over by Christmas",
          choices: ["By Christmas", "In ten years", "By the next summer Olympics", "Never"] },
        { q: "What did Italy do in 1915?", ref: "A Surprise Switch",
          choices: ["Switched sides and joined the Allies", "Joined Germany and Austria-Hungary", "Left Europe and moved to Africa", "Ended the war with a treaty"] },
        { q: "Which group included Germany, Austria-Hungary, the Ottoman Empire, and Bulgaria?", ref: "A Surprise Switch",
          choices: ["The Central Powers", "The Triple Entente", "The Allies", "The Powder Keg"] },
        { q: "What did people at the time call World War I?", ref: "Why It Became a World War",
          choices: ["The Great War", "The Short War", "The Christmas War", "The Cousins' War"] }
      ],
      think: "If you could have given the leaders of Europe one piece of advice in July 1914, what would it be, and why?"
    }
  },
  {
    id: "war-that-changed-everything-part-2",
    title: "The War That Changed Everything, Part II: The Trenches",
    voice: "plain",
    intro: "Everyone expected World War I to be fast. Instead, armies dug into the ground and stayed there for years. This is Part II of a five part series about World War I and the years after it, and it explains why this war was so terrible, and how some very brave dogs helped the soldiers through it.",
    sections: [
      { title: "The Plan That Failed", text: [
        "Germany's plan was to beat France in about six weeks by sweeping through Belgium, then turn east to fight Russia. At first it seemed to be working. German soldiers marched toward Paris, the capital of France.",
        "In September 1914, French and British soldiers stopped them at the Battle of the Marne, not far from Paris. Paris taxicabs even helped rush French soldiers to the fight. The German army pulled back a little and dug in. The quick war was over before it began."
      ]},
      { title: "Digging In", text: [
        "Both sides dug long ditches called trenches to protect their soldiers. Soon a line of trenches stretched more than 400 miles, from the coast of Belgium all the way to Switzerland. This long line of fighting in France and Belgium was called the Western Front.",
        "The trenches were built in a zigzag pattern, with several lines one behind another. Smaller trenches connected them, so soldiers could move to the front and back without climbing out into the open."
      ]},
      { title: "No Man's Land", text: [
        "Between the two sides' trenches was a strip of open ground called no man's land, because no one controlled it. It was covered in tangled barbed wire and holes from exploding shells. In some places it was hundreds of yards wide. In others, the enemy trench was close enough to hear voices.",
        "Crossing no man's land was extremely dangerous, and that is the key to why the war got stuck."
      ]},
      { title: "Life in a Trench", text: [
        "Trench life was hard. When it rained, the trenches filled with mud and water. Rats were everywhere. Soldiers were often cold, wet, tired, and bored, waiting for days with little to do.",
        "Soldiers usually took turns, spending some days in the front trenches and then moving back to rest. They wrote letters home, played cards, and drank lots of tea or coffee. Friendships formed in the trenches lasted the rest of their lives."
      ]},
      { title: "New Weapons, Old Ideas", text: [
        "World War I was the first war fought with the machines of the modern world. Machine guns could fire hundreds of bullets a minute. Huge cannons called artillery could fire shells for miles. These weapons made it very hard to attack and very easy to defend.",
        "But many generals still used old ideas. They ordered soldiers to climb out of the trenches and charge across no man's land, hoping to break through. Again and again, the attacks failed. Neither side could win, and neither side would give up. This kind of stuck war is called a stalemate."
      ]},
      { title: "Gas, Tanks, and Airplanes", text: [
        "Both sides searched for new inventions to break the stalemate. In 1915, poison gas was used on a large scale for the first time, so soldiers began carrying gas masks. Gas was so cruel that most countries later agreed to ban it in war.",
        "In 1916, the British sent the first tanks into battle. To keep them secret, workers were told they were building water tanks, and the name stuck. Airplanes were brand new, too. At first they were used to spy on the enemy from above, and later pilots fought each other in the sky in battles called dogfights."
      ]},
      { title: "The Longest Battles", text: [
        "Some battles lasted for months. The Battle of Verdun in France went on for most of 1916. That same year, the first day of the Battle of the Somme became the worst single day in the history of the British army. After months of fighting, the front lines had barely moved.",
        "By the end of the war, more than 8 million soldiers had died, along with millions of civilians. Machines, stalemate, and huge armies made World War I more deadly than any war before it."
      ]},
      { title: "The Christmas Truce", text: [
        "In the middle of all this, something amazing happened. On Christmas in 1914, in some places along the Western Front, the fighting stopped on its own. Soldiers from both sides climbed out of their trenches and met in no man's land.",
        "They shook hands, sang Christmas carols, traded small gifts like food and buttons, and in a few places even played soccer. The next day, the war went on. But the Christmas Truce showed that the soldiers on both sides were just people."
      ]},
      { title: "The Dogs of War", text: [
        "Thousands of dogs served in World War I, and one of the most important breeds was the Airedale terrier. Airedales are the largest of the terriers, and they are sometimes called the King of Terriers. They are smart, tough, and very loyal, which made them excellent working dogs.",
        "A British officer named Edwin Richardson ran a school that trained war dogs, and many of his best students were Airedales. Messenger dogs carried notes in pouches on their collars, racing across dangerous ground faster than a person could run. Other dogs stood guard to warn soldiers when someone was coming. Red Cross dogs searched the battlefield for wounded soldiers and carried first aid supplies.",
        "Here is a surprise: the German army had valued Airedales as war dogs before the British army did, even though the breed comes from England."
      ]},
      { title: "Sergeant Stubby", text: [
        "One of the most famous dogs of the war was an American terrier named Stubby. In 1917, he was a stray who wandered onto a field at Yale University, where American soldiers were training. A soldier named John Robert Conroy took care of him, and Stubby went along with the soldiers to France.",
        "Stubby served in 17 battles. He could smell gas before people could, and he warned his soldiers so they could put on their masks. He was injured and recovered, and he was promoted to the rank of sergeant. After the war he met presidents and marched in parades. Today, Stubby is on display at the Smithsonian's National Museum of American History in Washington, D.C., next to Cher Ami, a carrier pigeon who was a war hero too."
      ]},
      { title: "The Home Front", text: [
        "The war wasn't fought only by soldiers. Back home, whole countries worked to support it. Factories made weapons and supplies day and night. With so many men away, millions of women took jobs in factories, on farms, and in offices, doing work many people had said women couldn't do.",
        "Food was rationed, which means families could buy only a limited amount. Children collected scrap metal and helped plant gardens. A war that involves a whole country like this is sometimes called a total war."
      ]}
    ],
    closing: "World War I was terrible because new machines met old ideas, and the result was years of stalemate, but even in the trenches, soldiers sang carols together and brave terriers carried messages through the mud.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Where did French and British soldiers stop the German army in September 1914?", ref: "The Plan That Failed",
          choices: ["The Battle of the Marne", "The Battle of the Somme", "The Battle of Verdun", "The Battle of Sarajevo"] },
        { q: "What helped rush French soldiers to the Battle of the Marne?", ref: "The Plan That Failed",
          choices: ["Paris taxicabs", "Hot air balloons", "Ice skates", "Bicycles from London"] },
        { q: "About how long was the line of trenches on the Western Front?", ref: "Digging In",
          choices: ["More than 400 miles", "About 4 miles", "About 40 feet", "More than 40,000 miles"] },
        { q: "What was the ground between the enemy trenches called?", ref: "No Man's Land",
          choices: ["No man's land", "The Western Front", "The home front", "The powder keg"] },
        { q: "What did soldiers usually do instead of staying in the front trench all the time?", ref: "Life in a Trench",
          choices: ["Took turns and moved back to rest", "Went home every weekend", "Lived in hotels in Paris", "Slept in no man's land"] },
        { q: "What is a stalemate?", ref: "New Weapons, Old Ideas",
          choices: ["A war where neither side can win", "A type of machine gun", "A peace treaty", "A trench shaped like a zigzag"] },
        { q: "Why did attacks across no man's land usually fail?", ref: "New Weapons, Old Ideas",
          choices: ["New weapons made defending much easier", "Soldiers forgot their maps", "It was always too dark to see", "The generals were on vacation"] },
        { q: "How did tanks get their name?", ref: "Gas, Tanks, and Airplanes",
          choices: ["Workers were told they were building water tanks", "They were invented by a man named Tank", "They carried tanks of gas", "They looked like fish tanks"] },
        { q: "What were airplanes first used for in the war?", ref: "Gas, Tanks, and Airplanes",
          choices: ["Spying on the enemy from above", "Delivering mail to families", "Carrying soldiers to Paris", "Racing for prizes"] },
        { q: "The first day of which battle was the worst day in British army history?", ref: "The Longest Battles",
          choices: ["The Somme", "The Marne", "Verdun", "Sarajevo"] },
        { q: "What happened during the Christmas Truce of 1914?", ref: "The Christmas Truce",
          choices: ["Soldiers from both sides met and sang carols", "The war ended for good", "Both armies went home for a month", "The generals traded places"] },
        { q: "Why are Airedales called the King of Terriers?", ref: "The Dogs of War",
          choices: ["They are the largest terriers", "They were owned by a king", "They wear little crowns", "They come from a royal castle"] },
        { q: "What did Red Cross dogs do?", ref: "The Dogs of War",
          choices: ["Searched for wounded soldiers", "Drove the tanks", "Dug the trenches", "Flew in airplanes"] },
        { q: "How did Sergeant Stubby help his soldiers during gas attacks?", ref: "Sergeant Stubby",
          choices: ["He smelled the gas and warned them", "He carried extra gas masks", "He barked to scare the gas away", "He dug a tunnel to safety"] },
        { q: "What did millions of women do on the home front?", ref: "The Home Front",
          choices: ["Took jobs in factories, farms, and offices", "Joined the navy as captains", "Moved to the trenches", "Stopped working entirely"] }
      ],
      think: "If you could train a dog for one important job, what job would you pick, and how would you teach the dog to do it?"
    }
  },
  {
    id: "war-that-changed-everything-part-3",
    title: "The War That Changed Everything, Part III: America Joins and the War Ends",
    voice: "plain",
    intro: "For almost three years, the United States watched World War I from across the ocean. Then a sunken ship, a secret message, and a revolution in Russia changed everything. This is Part III of a five part series about World War I and the years after it.",
    sections: [
      { title: "Staying Out", text: [
        "When the war began in 1914, President Woodrow Wilson said the United States would stay neutral, which means it would not take either side. Many Americans agreed. The war was far away, and the country had a long habit of staying out of Europe's fights.",
        "Also, millions of Americans had been born in Europe or had parents who were. Some had family ties to Britain or France, and others to Germany. Choosing a side could split the country."
      ]},
      { title: "The Lusitania", text: [
        "Germany used submarines called U-boats to sink ships carrying supplies to Britain. On May 7, 1915, a U-boat sank a huge British passenger ship called the Lusitania off the coast of Ireland. Nearly 1,200 people died, including 128 Americans.",
        "Americans were furious. Germany later promised to stop sinking passenger ships without warning, and for a while, the United States stayed out of the war."
      ]},
      { title: "The Zimmermann Telegram", text: [
        "In early 1917, Germany made a risky choice. It announced it would sink any ship near Britain, even American ships. Germany guessed it could beat Britain before America's army was ready to fight.",
        "Then British codebreakers cracked a secret German message. It was sent by a German official named Arthur Zimmermann to Mexico. The message said that if the United States entered the war, Germany wanted Mexico to join Germany's side, and promised to help Mexico win back Texas, New Mexico, and Arizona. When the message was published in American newspapers in March 1917, people were shocked and angry."
      ]},
      { title: "America Declares War", text: [
        "On April 2, 1917, President Wilson asked Congress to declare war. He said that \"the world must be made safe for democracy.\" Congress agreed, and on April 6, 1917, the United States entered World War I on the side of the Allies.",
        "The United States had only a small army, so it had to build one fast. Millions of young men were drafted, which means they were required to join. About 2 million American soldiers eventually crossed the ocean to France. They were nicknamed doughboys, and they were led by General John Pershing."
      ]},
      { title: "Russia Leaves the War", text: [
        "Meanwhile, Russia was falling apart. Millions of its soldiers had died, and people at home were hungry. In 1917, two revolutions shook the country. Tsar Nicholas II gave up his throne, and a group called the Bolsheviks, led by Vladimir Lenin, took power.",
        "In March 1918, the new Russian government signed a peace treaty with Germany and left the war. Now Germany could move hundreds of thousands of soldiers from Russia to the Western Front in France."
      ]},
      { title: "Germany's Last Gamble", text: [
        "In the spring of 1918, Germany launched a giant attack in France, hoping to win before the Americans arrived in large numbers. At first it worked. German soldiers pushed farther than they had in years and came close enough to fire long range cannons at Paris.",
        "But fresh American soldiers were now pouring into France, about 10,000 a day by the summer of 1918. In June, American Marines helped stop the Germans at the Battle of Belleau Wood. By August, the Allies began a series of attacks called the Hundred Days Offensive, and this time the Germans were pushed back again and again."
      ]},
      { title: "Germany Gives Up", text: [
        "By the fall of 1918, Germany's allies were quitting one by one. At home, the German people were hungry and tired of war, and some sailors and soldiers refused to keep fighting. On November 9, 1918, Kaiser Wilhelm II gave up his throne and fled to the Netherlands.",
        "Two days later, German leaders met Allied commanders in a railroad car in a forest in France. They signed an armistice, which is an agreement to stop fighting. It took effect at 11 o'clock in the morning on November 11, 1918."
      ]},
      { title: "Eleven, Eleven, Eleven", text: [
        "The war ended on the eleventh hour of the eleventh day of the eleventh month. Across the world, people poured into the streets to celebrate. Church bells rang, and strangers hugged.",
        "November 11 became known as Armistice Day. In the United States, it is now called Veterans Day, a day to honor everyone who has served in the military. In Britain, Canada, and other countries, it is called Remembrance Day, and people wear red paper poppies, because poppies grew on the battlefields of Belgium and France."
      ]},
      { title: "The 1918 Flu", text: [
        "As the war was ending, a new kind of flu spread around the world. Crowded army camps and ships full of soldiers helped it travel quickly from country to country.",
        "The 1918 flu killed tens of millions of people worldwide. Doctors at the time had no flu vaccines. Today, scientists still study the 1918 flu to help them prepare for new illnesses."
      ]},
      { title: "The Cost of the War", text: [
        "World War I cost more than 8 million soldiers their lives, and millions of civilians died too. More than 100,000 of the soldiers who died were Americans.",
        "The war also destroyed four great empires. The German Empire, the Austro-Hungarian Empire, the Russian Empire, and the Ottoman Empire all came to an end. New countries such as Poland, Czechoslovakia, and Yugoslavia appeared on the map. The leaders who won the war now had to decide what peace would look like."
      ]}
    ],
    closing: "A sunken ship, a cracked secret message, and two million doughboys helped bring the Great War to an end at the eleventh hour of the eleventh day of the eleventh month, but the hardest job, building a lasting peace, was just beginning.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What does it mean that the United States was neutral at first?", ref: "Staying Out",
          choices: ["It did not take either side", "It joined the Allies", "It joined Germany", "It sent only its navy"] },
        { q: "What were German submarines called?", ref: "The Lusitania",
          choices: ["U-boats", "Dreadnoughts", "Doughboys", "Tanks"] },
        { q: "How many Americans died when the Lusitania sank?", ref: "The Lusitania",
          choices: ["128", "12", "1,200,000", "3"] },
        { q: "Who cracked the secret Zimmermann Telegram?", ref: "The Zimmermann Telegram",
          choices: ["British codebreakers", "A Mexican newspaper", "American spies in Berlin", "Sergeant Stubby"] },
        { q: "What did the Zimmermann Telegram offer Mexico?", ref: "The Zimmermann Telegram",
          choices: ["Help winning back Texas, New Mexico, and Arizona", "A new navy full of U-boats", "A seat at the Olympic Games", "Control of all of Canada"] },
        { q: "When did the United States enter World War I?", ref: "America Declares War",
          choices: ["April 6, 1917", "June 28, 1914", "November 11, 1918", "July 4, 1776"] },
        { q: "What were American soldiers in World War I nicknamed?", ref: "America Declares War",
          choices: ["Doughboys", "Redcoats", "Cowboys", "Minutemen"] },
        { q: "Why did Russia leave the war in 1918?", ref: "Russia Leaves the War",
          choices: ["Revolutions brought a new government that signed peace", "Russia won all its battles", "The Tsar moved to America", "Russia ran out of snow"] },
        { q: "About how many fresh American soldiers arrived in France each day by summer 1918?", ref: "Germany's Last Gamble",
          choices: ["About 10,000", "About 10", "About 1 million", "About 100"] },
        { q: "What was the Allies' series of attacks starting in August 1918 called?", ref: "Germany's Last Gamble",
          choices: ["The Hundred Days Offensive", "The Christmas Truce", "The Blank Check", "The Powder Keg"] },
        { q: "What is an armistice?", ref: "Germany Gives Up",
          choices: ["An agreement to stop fighting", "A type of submarine", "A declaration of war", "A new kind of tank"] },
        { q: "Where was the armistice signed?", ref: "Germany Gives Up",
          choices: ["In a railroad car in a forest in France", "In the White House", "On a ship in the Atlantic", "In a castle in Germany"] },
        { q: "What is November 11 called in the United States today?", ref: "Eleven, Eleven, Eleven",
          choices: ["Veterans Day", "Independence Day", "Labor Day", "Presidents Day"] },
        { q: "What helped the 1918 flu spread so quickly?", ref: "The 1918 Flu",
          choices: ["Crowded army camps and ships", "Letters sent through the mail", "Cold weather in Paris", "Dogs carrying messages"] },
        { q: "Which empires came to an end because of the war?", ref: "The Cost of the War",
          choices: ["German, Austro-Hungarian, Russian, and Ottoman", "British, French, Japanese, and Italian", "Roman, Greek, Egyptian, and Persian", "American, Canadian, Mexican, and Brazilian"] }
      ],
      think: "If you had been the British codebreaker who cracked the Zimmermann Telegram, what would you have done with it, and why?"
    }
  },
  {
    id: "war-that-changed-everything-part-4",
    title: "The War That Changed Everything, Part IV: A Peace That Didn't Last",
    voice: "plain",
    intro: "When World War I ended, people called it the war to end all wars. But the peace treaty that followed left Germany angry, poor, and looking for someone to blame. This is Part IV of a five part series about World War I and the years after it.",
    sections: [
      { title: "Peace Talks in Paris", text: [
        "In January 1919, leaders from the winning countries met in Paris to decide what the peace would look like. The most powerful were called the Big Four: President Woodrow Wilson of the United States, Prime Minister David Lloyd George of Britain, Prime Minister Georges Clemenceau of France, and Prime Minister Vittorio Orlando of Italy.",
        "Germany and the other losing countries were not allowed to join the talks. They would simply be told the terms when the treaty was finished."
      ]},
      { title: "Different Goals", text: [
        "The Big Four did not agree on what a fair peace looked like. President Wilson had a plan called the Fourteen Points. He wanted a peace that would not leave anyone bitter, with fair borders and a new group where countries could solve problems by talking instead of fighting.",
        "France wanted something very different. Much of the war had been fought on French soil, and many French towns and farms had been destroyed. Clemenceau wanted Germany to pay for the damage and to be made too weak to ever attack France again. Britain's leader landed somewhere in between. In the end, the treaty was much harsher than Wilson had hoped."
      ]},
      { title: "The Treaty of Versailles", text: [
        "The peace treaty with Germany was signed on June 28, 1919, in the Hall of Mirrors at the Palace of Versailles near Paris. That was exactly five years after the archduke was killed in Sarajevo. It was called the Treaty of Versailles (say ver-SIGH).",
        "Germany lost about 13 percent of its land in Europe and all of its colonies overseas. Its army was limited to 100,000 soldiers. It was not allowed to have an air force, tanks, or submarines. German soldiers were also banned from the Rhineland, an area of Germany next to France."
      ]},
      { title: "The War Guilt Clause", text: [
        "One part of the treaty, called Article 231, said that Germany and its allies were responsible for the war and all the damage it caused. People called it the war guilt clause.",
        "Because of that clause, Germany had to pay reparations, which is money paid to make up for damage. In 1921, the amount was set at 132 billion gold marks, a huge sum that would have taken Germany many decades to pay."
      ]},
      { title: "Germany's Anger", text: [
        "Most Germans were shocked and furious. They called the treaty a Diktat, which means a peace that was dictated, or forced on them, instead of agreed to. They felt they were being blamed for everything and punished too hard.",
        "Even the place where the treaty was signed felt like an insult. The German Empire had been proclaimed in that very same Hall of Mirrors in 1871, after Germany defeated France in an earlier war. Now France had chosen the same room for Germany's defeat."
      ]},
      { title: "A Dangerous Myth", text: [
        "Many Germans couldn't believe their country had lost. During the war, newspapers had told them Germany was winning, and when the fighting stopped, no enemy army had marched into Germany.",
        "So a false story spread. It said the German army had never really been beaten, and that Germany had been betrayed by people at home instead. This was called the stab in the back myth. It wasn't true. The German army had been losing and its generals had asked for the armistice. But the myth gave angry people someone to blame, and some used it to blame Jewish Germans and others. A man named Adolf Hitler would later use this myth to win followers."
      ]},
      { title: "The League of Nations", text: [
        "Wilson's biggest dream did come true, at least partly. The treaty created the League of Nations, a group where countries would meet to settle arguments peacefully. It began in 1920, with its headquarters in Geneva, Switzerland. Wilson won the Nobel Peace Prize for his work.",
        "But there was a big problem. The United States Senate voted against the treaty, so the United States never joined the League that its own president had imagined. The League also had no army of its own, so it couldn't force countries to follow its decisions."
      ]},
      { title: "A New Democracy", text: [
        "After the Kaiser left, Germany became a democracy for the first time, with leaders chosen by voters. It was called the Weimar Republic (say VY-mar), named after the town where its constitution was written.",
        "The new government had a hard start. Many Germans blamed it for signing the hated treaty, even though it had no real choice. Some groups tried to overthrow it by force."
      ]},
      { title: "When Money Became Worthless", text: [
        "In 1923, Germany fell behind on its reparations payments, and French and Belgian soldiers took over the Ruhr, Germany's most important factory region. German workers there stopped working in protest, and the government printed huge amounts of money to keep paying them.",
        "Printing so much money made it lose its value. This is called hyperinflation. Prices rose by the hour. People were paid twice a day and rushed to spend their money before it was worth even less. By November 1923, one U.S. dollar was worth more than a trillion German marks. Stacks of bills were cheaper than firewood, and children built towers and kites out of bundles of money. Families who had saved for years lost everything."
      ]},
      { title: "A Failed Takeover", text: [
        "In November 1923, while Germany was in chaos, Adolf Hitler and his small Nazi party tried to seize power in the city of Munich. The attempt failed, and Hitler was sent to prison.",
        "Most people thought he was finished. In prison, he wrote a book about his ideas, and he decided that next time he would try to win power through elections instead."
      ]},
      { title: "The Golden Years", text: [
        "Later in 1923, Germany created a new currency, and prices finally settled down. In 1924, a plan led by the United States lent Germany money and made its reparations payments easier. Factories reopened, and Germany began to recover.",
        "For the next few years, life in Germany got better. These years are sometimes called the Golden Twenties. But the recovery had a weak spot: it depended on money borrowed from America. If something went wrong in America, Germany would be in trouble again."
      ]}
    ],
    closing: "The Treaty of Versailles ended the war but left Germany angry and hurting, and its fragile recovery was built on borrowed money, which would matter a great deal when the American economy crashed in 1929.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Who was NOT allowed to join the peace talks in Paris?", ref: "Peace Talks in Paris",
          choices: ["Germany", "France", "Britain", "The United States"] },
        { q: "What was President Wilson's peace plan called?", ref: "Different Goals",
          choices: ["The Fourteen Points", "The Blank Check", "The Big Four", "The Golden Twenties"] },
        { q: "Why did France want Germany to be made weak?", ref: "Different Goals",
          choices: ["Much of the war was fought on French soil", "France wanted Germany's navy", "France had lost a soccer game", "France wanted to rule the world"] },
        { q: "Where was the Treaty of Versailles signed?", ref: "The Treaty of Versailles",
          choices: ["The Hall of Mirrors near Paris", "A railroad car in a forest", "The White House", "A castle in Berlin"] },
        { q: "How large could Germany's army be under the treaty?", ref: "The Treaty of Versailles",
          choices: ["100,000 soldiers", "10 soldiers", "10 million soldiers", "As big as it wanted"] },
        { q: "What was Article 231 called?", ref: "The War Guilt Clause",
          choices: ["The war guilt clause", "The blank check", "The Fourteen Points", "The stab in the back"] },
        { q: "What are reparations?", ref: "The War Guilt Clause",
          choices: ["Money paid to make up for damage", "Soldiers sent to guard a border", "A new kind of government", "Medals given to heroes"] },
        { q: "What does Diktat mean?", ref: "Germany's Anger",
          choices: ["A peace forced on someone", "A peace everyone agreed to", "A type of German food", "A famous palace"] },
        { q: "What was the stab in the back myth?", ref: "A Dangerous Myth",
          choices: ["A false story that Germany was betrayed at home", "A true story about a famous battle", "A legend about a knight", "A rule in the peace treaty"] },
        { q: "Why didn't the United States join the League of Nations?", ref: "The League of Nations",
          choices: ["The Senate voted against the treaty", "Wilson didn't like the idea", "The League didn't invite America", "Geneva was too far away"] },
        { q: "What was Germany's new democracy called?", ref: "A New Democracy",
          choices: ["The Weimar Republic", "The German Empire", "The Central Powers", "The Big Four"] },
        { q: "What is hyperinflation?", ref: "When Money Became Worthless",
          choices: ["When money quickly loses its value", "When prices stay the same forever", "When a country has too little money", "When banks give away free money"] },
        { q: "By November 1923, one U.S. dollar was worth how many German marks?", ref: "When Money Became Worthless",
          choices: ["More than a trillion", "About four", "About one hundred", "Exactly one"] },
        { q: "What happened to Hitler after his failed takeover in 1923?", ref: "A Failed Takeover",
          choices: ["He was sent to prison", "He became the leader of Germany", "He moved to America", "He joined the League of Nations"] },
        { q: "What weak spot did Germany's recovery in the Golden Twenties have?", ref: "The Golden Years",
          choices: ["It depended on money borrowed from America", "It depended on winning another war", "It depended on finding gold", "It depended on the Kaiser returning"] }
      ],
      think: "If you had been at the peace talks in Paris, what is one thing you would have changed about the treaty to help the peace last?"
    }
  },
  {
    id: "war-that-changed-everything-part-5",
    title: "The War That Changed Everything, Part V: Crash, Depression, and the Road to War",
    voice: "plain",
    intro: "In 1929, the American stock market crashed, and the trouble spread around the world. In the United States, it led to hard times and a new kind of government help. In Germany, it helped bring a dictator to power. This is the final part of a five part series about World War I and the years after it.",
    sections: [
      { title: "The Roaring Twenties", text: [
        "In the 1920s, life in the United States seemed exciting. Many families bought their first car, radio, or refrigerator. Jazz music filled the air, and this time was nicknamed the Roaring Twenties.",
        "Lots of people bought stocks, which are tiny pieces of ownership in a company. As stock prices kept rising, many people borrowed money to buy even more, sure that prices would keep going up forever."
      ]},
      { title: "Black Tuesday", text: [
        "In October 1929, stock prices began to fall, and people panicked and rushed to sell. On October 29, 1929, a day called Black Tuesday, prices crashed. Over the next three years, the stock market lost most of its value.",
        "People who had borrowed money to buy stocks couldn't pay it back. Banks had lent money to them and also invested in stocks. Soon banks began to fail, too."
      ]},
      { title: "The Great Depression", text: [
        "A depression is a long period when businesses close and many people lose their jobs. The one that began in 1929 was the worst in American history, so it is called the Great Depression.",
        "Thousands of banks closed, and back then, if your bank closed, your savings could disappear. Factories shut down. By early 1933, about one out of every four American workers had no job. Hungry people waited in long lines for free bread and soup. Many families learned to fix, reuse, and save everything they could."
      ]},
      { title: "President Hoover", text: [
        "Herbert Hoover became president in March 1929, just months before the crash. He was an engineer who had become famous during World War I for organizing food for millions of hungry people in Europe.",
        "Hoover believed the best way out of the Depression was for businesses, local communities, and charities to help each other, with the national government encouraging them rather than giving money directly to people. As the Depression got worse, his government did more, including lending money to banks and businesses and starting big building projects. One of them was a giant dam on the Colorado River that was later named Hoover Dam. But the Depression kept getting worse, and the camps where homeless families lived became known as Hoovervilles."
      ]},
      { title: "The Dust Bowl", text: [
        "In the 1930s, a terrible drought hit the Great Plains, in states like Oklahoma, Kansas, and Texas. For years, farmers had plowed up the prairie grass whose roots held the soil in place. Without rain or grass, strong winds picked up the dry soil and blew it into enormous dust storms.",
        "Some storms turned day into night. The worst, on April 14, 1935, was called Black Sunday. The region became known as the Dust Bowl, and many farm families packed up and moved west, hoping for work in California."
      ]},
      { title: "FDR Takes Office", text: [
        "In the 1932 election, voters chose Franklin Delano Roosevelt, often called FDR, as president. Years before, FDR had gotten polio, a disease that left him unable to walk without help. He did not let it stop him.",
        "On March 4, 1933, FDR became president. In his first speech, he told the worried country that \"the only thing we have to fear is fear itself.\" He also began talking to Americans over the radio in calm, friendly talks called fireside chats."
      ]},
      { title: "The New Deal", text: [
        "FDR promised Americans a New Deal, a big set of government programs to help people and fix the economy. In his first hundred days, Congress passed law after law. One new program, the Civilian Conservation Corps, or CCC, hired young men to plant trees, fight erosion, and build trails and parks, including in Utah's national parks and forests. The CCC planted billions of trees.",
        "Other programs hired workers to build roads, bridges, schools, and airports. In 1935, the Social Security Act created a program that still sends monthly checks to older Americans today. People have argued ever since about how much the New Deal helped. Many say it gave people hope and needed help, and others say it grew the government too much. The Depression did not fully end until World War II brought huge numbers of new jobs."
      ]},
      { title: "The Depression Spreads", text: [
        "The Great Depression didn't stay in America. When the crash hit, American banks stopped lending money to Germany and asked for loans to be paid back. Germany's recovery had been built on that borrowed money, and it quickly collapsed.",
        "By 1932, about 6 million Germans had no job. People who had already lived through a lost war and money that became worthless now faced hard times again. Many lost faith in their democracy and looked for a strong leader who promised to fix everything."
      ]},
      { title: "Hitler Takes Power", text: [
        "Adolf Hitler and his Nazi party promised to make Germany strong again, to tear up the Treaty of Versailles, and to give everyone jobs. They blamed Germany's problems on others, especially Jewish people. In 1928, the Nazis won less than 3 percent of the vote. By July 1932, as the Depression deepened, they won about 37 percent, more than any other party.",
        "On January 30, 1933, Hitler was named chancellor, the head of Germany's government. That was just five weeks before FDR became president. Within months, Hitler ended Germany's democracy, banned other political parties, and began taking away the rights of Jewish Germans. Germany had become a dictatorship, a country ruled by one person with total power."
      ]},
      { title: "Breaking the Treaty", text: [
        "Step by step, Hitler broke the Treaty of Versailles. He rebuilt Germany's army and created an air force. In 1936, he sent soldiers into the Rhineland. In 1938, Germany took over Austria and then part of Czechoslovakia.",
        "Britain and France did not want another terrible war, so at first they let Hitler have what he wanted, hoping he would stop. This is called appeasement. In 1938, British Prime Minister Neville Chamberlain came home from a meeting with Hitler and announced \"peace for our time.\" Hitler did not stop."
      ]},
      { title: "A Second World War", text: [
        "On September 1, 1939, Germany invaded Poland. Two days later, Britain and France declared war on Germany. World War II had begun, less than 21 years after the armistice that ended World War I.",
        "Many historians see the two world wars as one connected story. After World War II, the winning countries tried to learn from the mistakes of Versailles. Instead of only punishing the defeated countries, the United States helped rebuild Europe, including western Germany, with a program called the Marshall Plan."
      ]}
    ],
    closing: "A war that was supposed to end all wars left behind an unfair peace, a broken economy, and angry, frightened people, and understanding that chain of events helps us see why keeping the peace takes more than just ending a war.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What are stocks?", ref: "The Roaring Twenties",
          choices: ["Tiny pieces of ownership in a company", "Soup made from vegetables", "Coins made of gold", "Loans from the government"] },
        { q: "What was the day of the stock market crash on October 29, 1929 called?", ref: "Black Tuesday",
          choices: ["Black Tuesday", "Black Sunday", "Armistice Day", "Veterans Day"] },
        { q: "By early 1933, about how many American workers had no job?", ref: "The Great Depression",
          choices: ["One out of every four", "One out of every hundred", "Nine out of every ten", "None of them"] },
        { q: "What was Herbert Hoover famous for during World War I?", ref: "President Hoover",
          choices: ["Organizing food for hungry people in Europe", "Leading soldiers at the Marne", "Inventing the tank", "Training Airedale terriers"] },
        { q: "What were the camps where homeless families lived called?", ref: "President Hoover",
          choices: ["Hoovervilles", "Dust Bowls", "Fireside chats", "Doughboys"] },
        { q: "What helped cause the giant dust storms of the 1930s?", ref: "The Dust Bowl",
          choices: ["Drought and plowed up prairie grass", "Too much rain and snow", "Volcanoes in Oklahoma", "Airplanes flying too low"] },
        { q: "Where did many Dust Bowl families move?", ref: "The Dust Bowl",
          choices: ["California", "Germany", "Alaska", "Russia"] },
        { q: "What did FDR say in his first speech as president?", ref: "FDR Takes Office",
          choices: ["The only thing we have to fear is fear itself", "The world must be made safe for democracy", "Peace for our time", "Over by Christmas"] },
        { q: "What were FDR's radio talks to Americans called?", ref: "FDR Takes Office",
          choices: ["Fireside chats", "Hundred days", "Black Tuesdays", "Diktats"] },
        { q: "What did the Civilian Conservation Corps hire young men to do?", ref: "The New Deal",
          choices: ["Plant trees and build trails and parks", "Fight in Europe", "Sell stocks", "Print money"] },
        { q: "What brought the Great Depression fully to an end?", ref: "The New Deal",
          choices: ["New jobs from World War II", "The stock market crash", "The Dust Bowl", "The League of Nations"] },
        { q: "Why did the Depression hit Germany so hard?", ref: "The Depression Spreads",
          choices: ["Its recovery depended on borrowed American money", "It had too many farms", "Its stock market was the biggest", "It had no factories at all"] },
        { q: "When was Hitler named chancellor of Germany?", ref: "Hitler Takes Power",
          choices: ["January 30, 1933", "June 28, 1914", "November 11, 1918", "September 1, 1939"] },
        { q: "What is appeasement?", ref: "Breaking the Treaty",
          choices: ["Letting someone have what they want hoping they'll stop", "Building a giant navy", "Paying money for war damage", "Declaring war right away"] },
        { q: "How did World War II begin?", ref: "A Second World War",
          choices: ["Germany invaded Poland", "Germany attacked the United States", "Austria-Hungary declared war on Serbia", "A stock market crashed in Berlin"] }
      ],
      think: "If you were in charge of a CCC camp in Utah in the 1930s, what would you have your team build or plant, and why?"
    }
  },
  {
    id: "world-at-war-part-1",
    title: "The World at War, Part I: The World Goes to War",
    voice: "plain",
    intro: "World War II was the biggest war in human history. It was fought on almost every continent and on every ocean, and it changed the world we live in today. This is Part I of a seven part series, and it covers how the war began and the dark first years when it looked like no one could stop Germany.",
    sections: [
      { title: "Three Powers on the March", text: [
        "By the late 1930s, three countries were ruled by leaders who wanted to build empires by force. In Germany, Adolf Hitler and his Nazi party had taken total control. In Italy, a dictator named Benito Mussolini ruled. In Japan, military leaders held great power.",
        "Japan had already invaded part of China in 1931 and launched a full war against China in 1937. In Europe, Hitler broke the Treaty of Versailles again and again, taking over Austria and then Czechoslovakia. Germany, Italy, and Japan later signed an agreement and became known as the Axis powers."
      ]},
      { title: "A Surprising Deal", text: [
        "In August 1939, the world got a shock. Germany and the Soviet Union, two countries that hated each other's ideas, signed a promise not to attack each other. The Soviet Union was ruled by a dictator named Joseph Stalin.",
        "Secretly, the two dictators also agreed to split Poland between them. Now Hitler didn't have to worry about fighting the Soviet Union while he attacked in the west, at least for a while."
      ]},
      { title: "Poland Falls", text: [
        "On September 1, 1939, German forces invaded Poland. Two days later, Britain and France, who had promised to protect Poland, declared war on Germany. World War II had begun.",
        "Germany attacked with a new way of fighting called blitzkrieg (say BLITS-kreeg), which means lightning war in German. Fast tanks, trucks, and airplanes struck together and raced deep into enemy land. Two weeks later, the Soviet Union invaded Poland from the east. Poland fought bravely but was defeated in about five weeks."
      ]},
      { title: "The Phony War", text: [
        "After Poland fell, something strange happened. Britain and France were at war with Germany, but for months there was very little fighting in western Europe. People called this quiet time the Phony War.",
        "It ended in the spring of 1940. Germany suddenly conquered Denmark and Norway. Then, on May 10, 1940, German forces swept into the Netherlands, Belgium, Luxembourg, and France all at once."
      ]},
      { title: "The Miracle of Dunkirk", text: [
        "German tanks moved so fast that they trapped hundreds of thousands of British and French soldiers against the sea near a French town called Dunkirk. It looked like they would all be captured.",
        "Britain gathered every boat it could find. Navy ships were joined by hundreds of small civilian boats, including fishing boats, ferries, and private yachts, which people called the little ships. Between May 26 and June 4, 1940, more than 338,000 soldiers were carried across the English Channel to safety in Britain. People called it the Miracle of Dunkirk."
      ]},
      { title: "France Surrenders", text: [
        "France was defeated in about six weeks. In June 1940, Italy joined the war on Germany's side, and on June 22, France signed an armistice with Germany.",
        "Hitler chose the place on purpose. He made the French sign in the very same railroad car where Germany had signed the armistice that ended World War I in 1918. Germany now controlled most of western Europe."
      ]},
      { title: "Britain Stands Alone", text: [
        "Now Britain was the only major country still fighting Germany. Its new prime minister, Winston Churchill, refused to give up. In his famous speeches, he promised that Britain would keep fighting no matter what.",
        "Britain had help from the countries of its empire and Commonwealth, such as Canada, Australia, India, and New Zealand, and from soldiers who had escaped from conquered countries like Poland and France. The United States was not yet in the war, but it began sending supplies."
      ]},
      { title: "The Battle of Britain", text: [
        "Hitler planned to invade Britain, but first he needed to control the skies. In the summer and fall of 1940, German planes battled British fighter pilots of the Royal Air Force, or RAF, high above England. This was the Battle of Britain, the first major battle fought almost entirely in the air.",
        "The British had an important new invention called radar, which used radio waves to spot enemy planes coming from far away. The RAF won the battle, and Hitler gave up his invasion plan. Churchill praised the pilots, saying, \"Never in the field of human conflict was so much owed by so many to so few.\""
      ]},
      { title: "The Blitz", text: [
        "Unable to win in the air, Germany began bombing British cities at night, especially London. These attacks, called the Blitz, lasted from September 1940 until May 1941.",
        "Londoners slept in underground train stations and backyard shelters. Windows were covered at night so no light would help enemy pilots find their targets, a rule called the blackout. People cleaned up each morning and went back to work, and their calm courage became famous."
      ]},
      { title: "Sent Away for Safety", text: [
        "To keep children safe from the bombs, Britain sent many of them away from the big cities to live with families in the countryside. Children arrived at train stations with a small suitcase, a gas mask, and a name tag, often not knowing who they would live with.",
        "Some children were away for years. A famous book series begins with this real experience: The Lion, the Witch and the Wardrobe starts with four children sent away from London during the war, to stay in a big old house in the country."
      ]}
    ],
    closing: "By the end of 1940, Germany ruled most of Europe and Britain stood alone, but the RAF had won the skies, and the next year would bring two giant new countries into the war.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Which three countries became known as the Axis powers?", ref: "Three Powers on the March",
          choices: ["Germany, Italy, and Japan", "Britain, France, and Poland", "The United States, Canada, and Mexico", "Russia, China, and India"] },
        { q: "Who ruled the Soviet Union?", ref: "A Surprising Deal",
          choices: ["Joseph Stalin", "Benito Mussolini", "Winston Churchill", "Adolf Hitler"] },
        { q: "What did Germany and the Soviet Union secretly agree to do?", ref: "A Surprising Deal",
          choices: ["Split Poland between them", "Attack Britain together", "Build a giant navy", "Move to Africa"] },
        { q: "What event started World War II on September 1, 1939?", ref: "Poland Falls",
          choices: ["Germany invaded Poland", "Japan attacked Pearl Harbor", "Italy invaded France", "Britain attacked Germany"] },
        { q: "What does blitzkrieg mean?", ref: "Poland Falls",
          choices: ["Lightning war", "Quiet war", "Slow war", "Snow war"] },
        { q: "What was the quiet time after Poland fell called?", ref: "The Phony War",
          choices: ["The Phony War", "The Blitz", "The Great War", "The Little War"] },
        { q: "Who helped rescue soldiers at Dunkirk besides navy ships?", ref: "The Miracle of Dunkirk",
          choices: ["Hundreds of small civilian boats", "Submarines from America", "Giant airplanes from Canada", "Hot air balloons"] },
        { q: "About how many soldiers were rescued at Dunkirk?", ref: "The Miracle of Dunkirk",
          choices: ["More than 338,000", "About 338", "About 3,000", "More than 33 million"] },
        { q: "Where did Hitler make France sign its armistice?", ref: "France Surrenders",
          choices: ["The same railroad car used in 1918", "The Hall of Mirrors", "A ship in the English Channel", "The top of the Eiffel Tower"] },
        { q: "Who was Britain's prime minister who refused to give up?", ref: "Britain Stands Alone",
          choices: ["Winston Churchill", "Neville Chamberlain", "Joseph Stalin", "David Lloyd George"] },
        { q: "What was the Battle of Britain fought almost entirely in?", ref: "The Battle of Britain",
          choices: ["The air", "The ocean", "Underground tunnels", "The desert"] },
        { q: "What invention helped the British spot enemy planes from far away?", ref: "The Battle of Britain",
          choices: ["Radar", "The telephone", "The television", "The telescope"] },
        { q: "Where did many Londoners sleep during the Blitz?", ref: "The Blitz",
          choices: ["In underground train stations", "In the countryside castles", "On ships in the river", "In airplanes"] },
        { q: "What was the blackout?", ref: "The Blitz",
          choices: ["Covering windows so no light showed at night", "A power failure across Europe", "A type of German bomb", "Painting buildings black"] },
        { q: "Which famous book begins with four children sent away from London during the war?", ref: "Sent Away for Safety",
          choices: ["The Lion, the Witch and the Wardrobe", "Charlotte's Web", "Harry Potter and the Sorcerer's Stone", "The Wizard of Oz"] }
      ],
      think: "Children sent away from London could bring only one small suitcase. If you had to pack for a long trip like that, what three things would you bring, and why?"
    }
  },
  {
    id: "world-at-war-part-2",
    title: "The World at War, Part II: Pearl Harbor",
    voice: "plain",
    intro: "In 1941, two of the biggest countries in the world were pulled into World War II, one by a giant invasion and the other by a surprise attack on a Sunday morning in Hawaii. This is Part II of a seven part series about World War II.",
    sections: [
      { title: "The Arsenal of Democracy", text: [
        "At the start of 1941, the United States was still not fighting, but President Franklin Roosevelt wanted to help Britain. He said America should be the great arsenal of democracy, which means a storehouse of weapons for countries fighting dictators.",
        "In March 1941, Congress passed a law called Lend-Lease. It let the United States send Britain, and later other Allies, huge amounts of ships, planes, tanks, food, and supplies, to be paid back later or returned after the war."
      ]},
      { title: "Hitler Turns East", text: [
        "On June 22, 1941, Hitler broke his promise to Stalin. German armies invaded the Soviet Union in the largest invasion in history, with millions of soldiers attacking along a front more than a thousand miles long.",
        "At first, the Germans raced forward and came close to the Soviet capital, Moscow. But the Soviet Union was enormous, and its people fought fiercely. When the bitter Russian winter arrived, the German army was stopped just short of Moscow. Now the Soviet Union was fighting on the same side as Britain."
      ]},
      { title: "Japan's Empire", text: [
        "On the other side of the world, Japan wanted to build an empire across Asia and the Pacific. It needed oil, rubber, and metal, which it didn't have enough of at home. Japan had been at war with China for years, and in 1941 it moved troops into Southeast Asia.",
        "To stop Japan, the United States cut off its supply of oil. Japan's leaders decided to take the oil fields of Southeast Asia by force. They believed the American navy in the Pacific was the only thing that could stop them, so they planned to knock it out with one surprise blow."
      ]},
      { title: "A Navy Base in Paradise", text: [
        "The home of the American Pacific Fleet was Pearl Harbor, on the island of Oahu in Hawaii. Hawaii was an American territory then, not yet a state. Dozens of warships were tied up in the harbor, and nearby airfields held hundreds of airplanes.",
        "Many of the battleships were lined up side by side along Ford Island, in the middle of the harbor. Sailors called that spot Battleship Row."
      ]},
      { title: "December 7, 1941", text: [
        "Early on the morning of Sunday, December 7, 1941, Japanese aircraft carriers secretly sailed close to Hawaii. Just before 8 o'clock, more than 350 Japanese planes attacked Pearl Harbor in two waves.",
        "Bombs and torpedoes hit Battleship Row. The battleship USS Arizona exploded and sank, and the USS Oklahoma rolled over. In less than two hours, 2,403 Americans were killed, and many ships and airplanes were destroyed or damaged."
      ]},
      { title: "The USS Utah", text: [
        "One of the ships sunk that morning was named after our state. The USS Utah was an old battleship being used as a training ship, tied up on the other side of Ford Island. It was hit by torpedoes in the first minutes of the attack, rolled over, and sank.",
        "Fifty eight of its crew died. The USS Utah was never raised. It still lies where it sank in Pearl Harbor, and a memorial stands beside it."
      ]},
      { title: "Fixing the Planes", text: [
        "The Japanese planes didn't only attack ships. They also struck the airfields around Pearl Harbor, destroying or damaging hundreds of American airplanes, many of them parked close together on the ground.",
        "Aircraft mechanics were some of the most important people at Pearl Harbor. They kept planes ready to fly by fixing engines, patching holes, and checking every part. After the attack, mechanics worked around the clock to repair damaged planes and get new ones ready for the war ahead."
      ]},
      { title: "Your Great Grandfather J Lloyd", text: [
        "Your great grandfather J Lloyd was an aircraft mechanic at Pearl Harbor. Mechanics like him didn't get much attention in the newspapers, but no pilot could fly without them.",
        "A pilot trusts the mechanic with their life every time they take off. It is a job that takes skill, patience, and care, and it was one of the many jobs that helped America win the war."
      ]},
      { title: "A Date Which Will Live in Infamy", text: [
        "The next day, President Roosevelt spoke to Congress. He called December 7, 1941, \"a date which will live in infamy.\" Infamy means being famous for something terrible. Congress declared war on Japan that same day.",
        "Three days later, Germany and Italy declared war on the United States. Now America was fighting in both Europe and the Pacific. The attack that Japan hoped would weaken America instead united the country, and millions of Americans rushed to join the military."
      ]},
      { title: "A Truly World War", text: [
        "The main countries fighting Germany, Italy, and Japan were called the Allies. Their three most powerful leaders were Roosevelt of the United States, Churchill of Britain, and Stalin of the Soviet Union, sometimes called the Big Three. China, which had been fighting Japan for years, was an important ally too.",
        "Before Pearl Harbor, much of the war had been in Europe. Now it truly stretched across the whole world."
      ]},
      { title: "Remembering Pearl Harbor", text: [
        "Today, a white memorial stands over the sunken USS Arizona, and more than a million people visit Pearl Harbor every year. Oil still slowly leaks from the Arizona and rises to the surface in small drops that some people call black tears.",
        "Every December 7, Americans pause to remember Pearl Harbor and everyone who was there."
      ]}
    ],
    closing: "Pearl Harbor turned a war far away into America's war, and from mechanics to sailors to pilots, millions of Americans would now be part of the fight.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What law let the United States send ships, planes, and supplies to Britain?", ref: "The Arsenal of Democracy",
          choices: ["Lend-Lease", "The New Deal", "The Marshall Plan", "The Treaty of Versailles"] },
        { q: "What did Germany do on June 22, 1941?", ref: "Hitler Turns East",
          choices: ["Invaded the Soviet Union", "Attacked Pearl Harbor", "Surrendered to Britain", "Invaded the United States"] },
        { q: "What helped stop the German army just short of Moscow?", ref: "Hitler Turns East",
          choices: ["The bitter Russian winter and fierce fighting", "A peace treaty with Britain", "A flood in Germany", "American soldiers in Russia"] },
        { q: "What did the United States cut off to try to stop Japan?", ref: "Japan's Empire",
          choices: ["Japan's supply of oil", "Japan's rice and fish", "Japan's mail service", "Japan's radio stations"] },
        { q: "What was Battleship Row?", ref: "A Navy Base in Paradise",
          choices: ["Battleships lined up along Ford Island", "A street of shops in Honolulu", "A row of airplanes", "A line of Japanese ships"] },
        { q: "On what day was Pearl Harbor attacked?", ref: "December 7, 1941",
          choices: ["Sunday, December 7, 1941", "Monday, June 6, 1944", "Friday, September 1, 1939", "Tuesday, November 11, 1918"] },
        { q: "About how many Americans were killed in the attack on Pearl Harbor?", ref: "December 7, 1941",
          choices: ["2,403", "24", "240,000", "2 million"] },
        { q: "Which sunken ship at Pearl Harbor was named after our state?", ref: "The USS Utah",
          choices: ["The USS Utah", "The USS Arizona", "The USS Oklahoma", "The USS Missouri"] },
        { q: "Besides ships, what did the Japanese planes attack?", ref: "Fixing the Planes",
          choices: ["The airfields and airplanes", "Schools in Honolulu", "Farms in California", "Volcanoes"] },
        { q: "What job did great grandfather J Lloyd do at Pearl Harbor?", ref: "Your Great Grandfather J Lloyd",
          choices: ["Aircraft mechanic", "Telephone operator", "Railroad engineer", "Battleship captain"] },
        { q: "What did President Roosevelt call December 7, 1941?", ref: "A Date Which Will Live in Infamy",
          choices: ["A date which will live in infamy", "The only thing we have to fear", "Peace for our time", "The war to end all wars"] },
        { q: "What does infamy mean?", ref: "A Date Which Will Live in Infamy",
          choices: ["Being famous for something terrible", "Being very happy", "Being a secret", "Being brand new"] },
        { q: "Which countries declared war on the United States three days after Pearl Harbor?", ref: "A Date Which Will Live in Infamy",
          choices: ["Germany and Italy", "Britain and France", "China and Russia", "Canada and Mexico"] },
        { q: "Who were the Big Three Allied leaders?", ref: "A Truly World War",
          choices: ["Roosevelt, Churchill, and Stalin", "Hitler, Mussolini, and Stalin", "Wilson, Hoover, and Truman", "Churchill, Chamberlain, and Hitler"] },
        { q: "What do some people call the oil drops rising from the USS Arizona?", ref: "Remembering Pearl Harbor",
          choices: ["Black tears", "Ocean diamonds", "Sailor's ink", "Navy rain"] }
      ],
      think: "More than a million people visit the Pearl Harbor memorials every year. Why do you think it matters for people to visit places like this and remember what happened there?"
    }
  },
  {
    id: "world-at-war-part-3",
    title: "The World at War, Part III: The Home Front",
    voice: "plain",
    intro: "World War II wasn't only fought by soldiers. Back home, almost every American, including kids, had a job to do. This is Part III of a seven part series about World War II, and it's about the home front, the war effort at home, including right here in Utah.",
    sections: [
      { title: "Factories Go to War", text: [
        "After Pearl Harbor, American factories changed almost overnight. Car companies stopped making cars for families and started making tanks, trucks, and airplanes instead. One giant Ford factory in Michigan, called Willow Run, built B-24 bombers so fast that at its peak, it finished about one every hour.",
        "By the end of the war, American factories had built hundreds of thousands of airplanes, along with huge numbers of ships, tanks, and trucks. This flood of supplies was one of the biggest reasons the Allies won."
      ]},
      { title: "Rosie the Riveter", text: [
        "With millions of men away in the military, factories needed workers. Millions of women took jobs building ships, airplanes, and weapons, doing work many people had said only men could do. Women also worked on military bases as clerks, drivers, mechanics, and telephone operators, like your great grandmother Lucille, whom you will meet in the final chapter of this series.",
        "These workers became known by a nickname, Rosie the Riveter. A rivet is a metal pin that holds pieces of an airplane or ship together. A famous poster of a woman in a red bandanna flexing her arm under the words \"We Can Do It!\" became a symbol of these women, though it actually became famous many years after the war."
      ]},
      { title: "Rationing", text: [
        "The military needed huge amounts of food, rubber, metal, and gasoline, so the government limited how much people at home could buy. This is called rationing. Each family got ration books full of stamps, and you needed the right stamps, along with money, to buy things like sugar, coffee, meat, butter, shoes, and gasoline.",
        "People drove less and fixed things instead of buying new ones. A popular saying was \"Use it up, wear it out, make it do, or do without.\""
      ]},
      { title: "Victory Gardens", text: [
        "To leave more food for soldiers, Americans were asked to grow their own vegetables. Families planted gardens in backyards, empty lots, schoolyards, and even on rooftops. They were called victory gardens.",
        "Millions of families grew tomatoes, beans, carrots, and squash, and many learned to can their extra vegetables in glass jars to eat in winter. Victory gardens grew a large share of the vegetables Americans ate during the war."
      ]},
      { title: "Kids Help Win the War", text: [
        "Kids were a big part of the home front. They collected scrap metal, old tires, rubber, tin cans, and newspapers in scrap drives, so those materials could be turned into war supplies. Schools held contests to see which class could collect the most.",
        "Children also bought war stamps with their pennies and dimes, which added up to war bonds that helped pay for the war. In some places, kids even gathered fluffy milkweed pods, because the fluff was used to fill life jackets for sailors."
      ]},
      { title: "Keeping the Trains Running", text: [
        "Trains were the lifeline of the war at home. They carried soldiers to their bases and ports, and moved tanks, airplane parts, fuel, food, and weapons from factories to the coasts. Railroads ran day and night, carrying more than ever before.",
        "Running a train safely took great skill, so the government kept many experienced railroad workers on the job instead of sending them to fight. Your great grandfather Chet was a railroad engineer, the person who drives the train. He wanted to join the military, but his job was so important that he had to stay home and keep the trains moving. Without workers like him, the soldiers overseas would not have had what they needed."
      ]},
      { title: "Utah Goes to War", text: [
        "Utah played a surprisingly big part in the war. The government built more than a dozen new military bases and depots in the state, including Wendover, Dugway, Tooele, and Kearns. Utah was a good spot because it sat in the middle between the big West Coast ports, and it had lots of open land.",
        "Hill Field, near Ogden, repaired and supplied military airplanes. At its busiest, it was the largest employer in Utah, with about 15,000 civilian workers and 6,000 military members. In Utah County, the government built the giant Geneva Steel plant, which made steel for ships and other war needs."
      ]},
      { title: "Topaz", text: [
        "The home front also had a dark side. After Pearl Harbor, the government forced about 120,000 people of Japanese ancestry living on the West Coast to leave their homes, even though most of them were American citizens who had done nothing wrong. They were sent to ten camps surrounded by barbed wire.",
        "One of those camps, called Topaz, was built in the desert of Millard County, Utah, near the town of Delta. More than 11,000 people were held there. Decades later, in 1988, the United States government formally apologized and paid money to the people who had been held in the camps."
      ]},
      { title: "The 442nd", text: [
        "Even while many of their families were held in camps, thousands of young Japanese American men joined the army to prove their loyalty. Many of them served in a unit called the 442nd Regimental Combat Team, which fought in Italy and France.",
        "The 442nd became the most decorated unit for its size in American military history. Its motto was \"Go for Broke,\" which means to risk everything."
      ]},
      { title: "Fighting for Fairness", text: [
        "During the war, the American military was segregated, which means Black soldiers were kept in separate units from white soldiers. Many Black Americans served bravely anyway.",
        "Black newspapers started a campaign called Double Victory. It meant winning two fights at once: victory over the enemy overseas, and victory over unfair treatment at home. In 1948, a few years after the war, President Harry Truman ordered the military to end segregation."
      ]}
    ],
    closing: "From factories and victory gardens to scrap drives and railroads, the home front proved that winning a war takes everyone, including the people who stay home.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What did car companies build during the war instead of family cars?", ref: "Factories Go to War",
          choices: ["Tanks, trucks, and airplanes", "Bicycles and wagons", "Toys and games", "Boats for vacations"] },
        { q: "What did the Willow Run factory build?", ref: "Factories Go to War",
          choices: ["B-24 bombers", "Battleships", "Railroad engines", "Radios"] },
        { q: "What nickname was given to women who worked in war factories?", ref: "Rosie the Riveter",
          choices: ["Rosie the Riveter", "Victory Vera", "Factory Fran", "Wendy the Welder"] },
        { q: "What is a rivet?", ref: "Rosie the Riveter",
          choices: ["A metal pin that holds pieces together", "A type of factory hat", "A small airplane", "A kind of garden tool"] },
        { q: "What is rationing?", ref: "Rationing",
          choices: ["Limiting how much people can buy", "Giving away free food", "Building new factories", "Planting vegetable gardens"] },
        { q: "What did families need to buy rationed things like sugar and gasoline?", ref: "Rationing",
          choices: ["Stamps from ration books", "A note from a soldier", "A train ticket", "A library card"] },
        { q: "What were victory gardens?", ref: "Victory Gardens",
          choices: ["Home vegetable gardens to save food for soldiers", "Flower gardens for parades", "Gardens planted on battlefields", "Gardens owned by the army"] },
        { q: "What were milkweed pods collected for?", ref: "Kids Help Win the War",
          choices: ["To fill life jackets for sailors", "To make sugar", "To feed soldiers", "To build airplanes"] },
        { q: "Why were many experienced railroad workers kept at home?", ref: "Keeping the Trains Running",
          choices: ["Their jobs were too important to the war", "They were too old to fight", "Trains had stopped running", "They were needed to plant gardens"] },
        { q: "What job did great grandfather Chet do during the war?", ref: "Keeping the Trains Running",
          choices: ["Railroad engineer", "Aircraft mechanic", "Telephone operator", "Factory riveter"] },
        { q: "What Utah base was the largest employer in the state during the war?", ref: "Utah Goes to War",
          choices: ["Hill Field", "Wendover", "Dugway", "Topaz"] },
        { q: "What did the Geneva Steel plant in Utah County make?", ref: "Utah Goes to War",
          choices: ["Steel for ships and other war needs", "Cars for families", "Candy for soldiers", "Uniforms for pilots"] },
        { q: "What was Topaz?", ref: "Topaz",
          choices: ["A camp in Utah where Japanese Americans were held", "A steel factory near Ogden", "An air base in Wendover", "A ship sunk at Pearl Harbor"] },
        { q: "What was the motto of the 442nd Regimental Combat Team?", ref: "The 442nd",
          choices: ["Go for Broke", "We Can Do It", "Make It Do", "Double Victory"] },
        { q: "What did the Double Victory campaign mean?", ref: "Fighting for Fairness",
          choices: ["Winning overseas and against unfair treatment at home", "Winning two battles in one day", "Collecting twice as much scrap", "Growing two gardens"] }
      ],
      think: "If you were a kid on the home front during World War II, which job would you most want to do to help, and why?"
    }
  },
  {
    id: "world-at-war-part-4",
    title: "The World at War, Part IV: Turning the Tide",
    voice: "plain",
    intro: "At the start of 1942, the Axis powers seemed to be winning everywhere. By the end of 1943, the tide had turned. This is Part IV of a seven part series about World War II, and it tells how secret codebreakers, a frozen city, and a desert army helped the Allies start winning.",
    sections: [
      { title: "A Dark Beginning", text: [
        "The first months of 1942 were frightening for the Allies. Japan swept across the Pacific and Southeast Asia, capturing the Philippines, Singapore, and many islands. German armies pushed deep into the Soviet Union, and German submarines sank ships right off the American coast.",
        "Turning a war around takes time. It would take good intelligence, huge amounts of supplies, and some of the hardest fighting in history."
      ]},
      { title: "Breaking the Codes", text: [
        "Armies send secret messages in code, and both sides worked hard to crack each other's codes. Germany used a machine called Enigma, which scrambled messages in billions of possible ways. The Germans believed it could never be broken.",
        "Polish codebreakers had first figured out how to read early Enigma messages before the war, and they shared their discoveries with Britain. At a secret center called Bletchley Park, British codebreakers, including a brilliant mathematician named Alan Turing, built machines that helped crack Enigma messages. Their work was kept secret for decades, and many historians believe it helped shorten the war."
      ]},
      { title: "The Battle of Midway", text: [
        "American codebreakers in Hawaii cracked part of Japan's naval code, too. In the spring of 1942, they learned that Japan was planning to attack Midway, a tiny American island in the Pacific.",
        "Because they knew the plan, American aircraft carriers were waiting. From June 4 to June 7, 1942, American pilots sank four Japanese aircraft carriers, while the Americans lost one. Japan never recovered from losing so many carriers and skilled pilots. Midway was the turning point of the war in the Pacific."
      ]},
      { title: "The Battle of the Atlantic", text: [
        "Britain needed food, fuel, and weapons shipped across the Atlantic Ocean, and German U-boats hunted the ships in groups called wolf packs. For years, this was one of the most important fights of the war.",
        "To protect themselves, cargo ships sailed together in big groups called convoys, guarded by warships and airplanes. With better radar, cracked Enigma codes, and new long range planes, the Allies began sinking more and more U-boats. By the middle of 1943, the Allies were winning the Battle of the Atlantic."
      ]},
      { title: "Stalingrad", text: [
        "In the summer of 1942, German armies attacked the Soviet city of Stalingrad, on the Volga River. The fighting went on for months, street by street and building by building, through a freezing winter.",
        "In November 1942, Soviet forces circled around the German army and trapped it inside the city. On February 2, 1943, what was left of the German army there surrendered. Stalingrad was one of the largest and deadliest battles in history, and it was the turning point of the war in the east. After it, the German army was mostly pushed backward."
      ]},
      { title: "The Desert War", text: [
        "In North Africa, British forces had been battling German and Italian armies for control of Egypt and the Suez Canal. The German commander, Erwin Rommel, was so clever in the desert that he was nicknamed the Desert Fox.",
        "In late 1942, British forces under General Bernard Montgomery defeated Rommel at the Battle of El Alamein in Egypt. Churchill later said that before El Alamein the Allies never had a victory, and after it they never had a defeat."
      ]},
      { title: "Americans Land in Africa", text: [
        "In November 1942, American and British troops landed in Morocco and Algeria, on the other side of North Africa. It was America's first big ground attack against Germany, and it was led by an American general named Dwight Eisenhower.",
        "The fighting was hard, and the new American army learned many difficult lessons. By May 1943, the Allies had trapped the German and Italian armies in Tunisia, and about a quarter of a million Axis soldiers surrendered."
      ]},
      { title: "The Tuskegee Airmen", text: [
        "At the time, the American military kept Black soldiers in separate units, and many people wrongly believed Black Americans couldn't be pilots. A group of Black pilots trained at Tuskegee, Alabama, proved them wrong.",
        "The Tuskegee Airmen flew in North Africa and Italy starting in 1943. Many of their fighter planes had tails painted bright red, so other pilots nicknamed them the Red Tails. Bomber crews were glad to see the Red Tails flying beside them for protection."
      ]},
      { title: "Into Italy", text: [
        "From Africa, the Allies crossed the Mediterranean Sea and invaded the island of Sicily in July 1943. That same month, Italians fed up with the war removed Mussolini from power. In September 1943, Italy surrendered to the Allies.",
        "But German troops took over most of Italy and kept fighting. The Allies had to battle slowly north through Italy's mountains for the rest of the war."
      ]},
      { title: "The Big Three Meet", text: [
        "In November 1943, Roosevelt, Churchill, and Stalin met together for the first time, in the city of Tehran, Iran. Stalin had long asked the other two to open a new front in western Europe to take pressure off the Soviet Union.",
        "At Tehran, they agreed that American and British forces would cross the English Channel and invade France in 1944. That plan would become D-Day."
      ]}
    ],
    closing: "Codebreakers, convoys, a frozen city, and desert armies turned the tide in 1942 and 1943, and the Allies began planning the biggest invasion the world had ever seen.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What was the name of Germany's code machine?", ref: "Breaking the Codes",
          choices: ["Enigma", "Midway", "Radar", "Overlord"] },
        { q: "Which country's codebreakers first figured out early Enigma messages?", ref: "Breaking the Codes",
          choices: ["Poland", "Italy", "Japan", "Brazil"] },
        { q: "What was the secret British codebreaking center called?", ref: "Breaking the Codes",
          choices: ["Bletchley Park", "Tuskegee", "Willow Run", "Battleship Row"] },
        { q: "How did the Americans know Japan was planning to attack Midway?", ref: "The Battle of Midway",
          choices: ["Codebreakers cracked part of Japan's code", "A Japanese pilot told them", "They read it in a newspaper", "A spy sent a postcard"] },
        { q: "How many Japanese aircraft carriers were sunk at Midway?", ref: "The Battle of Midway",
          choices: ["Four", "One", "Forty", "None"] },
        { q: "What were groups of hunting German U-boats called?", ref: "The Battle of the Atlantic",
          choices: ["Wolf packs", "Convoys", "Red Tails", "Little ships"] },
        { q: "How did cargo ships protect themselves from U-boats?", ref: "The Battle of the Atlantic",
          choices: ["They sailed together in convoys", "They sailed only at noon", "They painted themselves gold", "They stayed in port"] },
        { q: "What happened to the German army trapped in Stalingrad?", ref: "Stalingrad",
          choices: ["It surrendered in February 1943", "It captured Moscow", "It escaped by airplane", "It sailed down the Volga to safety"] },
        { q: "What was German commander Erwin Rommel nicknamed?", ref: "The Desert War",
          choices: ["The Desert Fox", "The Red Baron", "The Iron Wolf", "The Sand Snake"] },
        { q: "Where did the British defeat Rommel in late 1942?", ref: "The Desert War",
          choices: ["El Alamein", "Stalingrad", "Midway", "Dunkirk"] },
        { q: "Which American general led the landings in North Africa?", ref: "Americans Land in Africa",
          choices: ["Dwight Eisenhower", "Paul Tibbets", "John Pershing", "Harry Truman"] },
        { q: "Why were the Tuskegee Airmen called the Red Tails?", ref: "The Tuskegee Airmen",
          choices: ["Their planes' tails were painted red", "They wore red scarves", "They came from the Red River", "They flew only at sunset"] },
        { q: "What happened to Mussolini in July 1943?", ref: "Into Italy",
          choices: ["He was removed from power", "He became king of France", "He joined the Allies", "He moved to America"] },
        { q: "Where did Roosevelt, Churchill, and Stalin first meet together?", ref: "The Big Three Meet",
          choices: ["Tehran, Iran", "Paris, France", "Washington, D.C.", "Berlin, Germany"] },
        { q: "What did the Big Three agree to at Tehran?", ref: "The Big Three Meet",
          choices: ["Invade France in 1944", "End the war right away", "Split Poland in half", "Build a new navy base"] }
      ],
      think: "Codebreakers helped win the war by cracking secret messages. If you invented your own secret code, how would it work?"
    }
  },
  {
    id: "world-at-war-part-5",
    title: "The World at War, Part V: D-Day and Victory in Europe",
    voice: "plain",
    intro: "On June 6, 1944, the largest invasion from the sea in history landed on the beaches of France. Less than a year later, the war in Europe was over. This is Part V of a seven part series about World War II, and it also tells the hardest part of the war's story, the Holocaust.",
    sections: [
      { title: "Planning the Invasion", text: [
        "After the Big Three agreed to invade France, the Allies spent many months getting ready in Britain. Millions of soldiers, thousands of ships, and thousands of airplanes gathered for an attack code named Operation Overlord. General Dwight Eisenhower was put in charge.",
        "The Allies chose the beaches of Normandy, in northern France. They also tricked the Germans into expecting the attack somewhere else, using a fake army led by American General George Patton, fake radio messages, and decoys like inflatable rubber tanks."
      ]},
      { title: "D-Day", text: [
        "Bad weather delayed the invasion by a day. Just after midnight on June 6, 1944, thousands of paratroopers dropped behind the German lines. At dawn, landing craft carried soldiers onto five beaches, code named Utah, Omaha, Gold, Juno, and Sword. Americans landed at Utah and Omaha, British soldiers at Gold and Sword, and Canadians at Juno.",
        "By the end of the day, about 156,000 Allied soldiers had come ashore. The fighting was especially hard at Omaha Beach, and thousands of Allied soldiers died that day. But the Allies had a foothold in France, and they never let go."
      ]},
      { title: "Utah Beach", text: [
        "One of the D-Day beaches shares a name with our state. Utah Beach was the westernmost of the five beaches, where American soldiers came ashore.",
        "Strong currents pushed the first wave of landing craft about a mile away from where they were supposed to land. It turned out to be lucky, because that part of the beach was less heavily defended. Utah Beach was taken faster and with fewer losses than Omaha."
      ]},
      { title: "Paris Is Free", text: [
        "After weeks of hard fighting in the fields and hedgerows of Normandy, the Allies broke out and raced across France. More Allied forces landed in southern France in August.",
        "On August 25, 1944, Paris was freed after four years of German control. Crowds filled the streets, cheering, waving flags, and hugging the soldiers."
      ]},
      { title: "The Battle of the Bulge", text: [
        "By December 1944, many people hoped the war would be over by Christmas. Then Germany launched a surprise attack in the snowy Ardennes forest of Belgium and Luxembourg. The German push made a big bulge in the Allied lines on the map, so it was called the Battle of the Bulge.",
        "American soldiers fought in deep snow and freezing cold. At a town called Bastogne, surrounded American troops refused to surrender. When the Germans demanded they give up, the American general sent back a one word answer: \"Nuts!\" By January 1945, the Germans were pushed back. It was the largest battle the American army fought in the war."
      ]},
      { title: "The Holocaust", text: [
        "As Allied soldiers moved into Germany and Poland, they discovered the worst crime of the war. The Nazis believed some groups of people were less human than others, and they targeted Jewish people above all. First the Nazis took away Jewish people's rights, homes, and jobs. Then they forced them into crowded neighborhoods called ghettos and into camps.",
        "During the war, the Nazis murdered about six million Jewish people, along with millions of others, including Roma people, disabled people, and many Poles and Soviet prisoners. This is called the Holocaust. When Allied soldiers freed the camps in 1945, they were shocked by what they found, and General Eisenhower made sure photographers and reporters recorded it, so no one could ever say it didn't happen."
      ]},
      { title: "Anne Frank", text: [
        "One of the most famous people of the Holocaust is a girl named Anne Frank. She was a Jewish girl living in Amsterdam, in the Netherlands. When she was 13, her family went into hiding in a secret set of rooms behind her father's office. Friends brought them food. They hid there for about two years.",
        "Anne kept a diary, writing about her life, her family, her hopes, and her dream of becoming a writer. In 1944, the family was discovered and sent to camps. Anne died in a camp in early 1945, only weeks before it was freed. Her father survived and published her diary. Today, The Diary of a Young Girl is one of the most widely read books in the world."
      ]},
      { title: "Closing In on Berlin", text: [
        "In early 1945, Germany was squeezed from both sides. American, British, and Canadian armies crossed the Rhine River from the west, and Soviet armies pushed toward Berlin from the east. In April 1945, American and Soviet soldiers met at the Elbe River in Germany and shook hands.",
        "That same month, President Roosevelt died, and Vice President Harry Truman became president. A few weeks later, as Soviet soldiers fought their way into Berlin, Hitler died in his underground bunker there."
      ]},
      { title: "Victory in Europe", text: [
        "On May 7, 1945, Germany surrendered. May 8 was celebrated as V-E Day, which stands for Victory in Europe Day. Huge crowds packed the streets of London, New York, Paris, and many other cities, singing, dancing, and cheering.",
        "But the celebration was only half complete. The war against Japan was still being fought in the Pacific."
      ]},
      { title: "Never Forget", text: [
        "After the war, Allied countries put many Nazi leaders on trial in the German city of Nuremberg, the first time leaders were tried before an international court for crimes against humanity.",
        "Today, museums around the world, including the United States Holocaust Memorial Museum in Washington, D.C., help people remember. Their message is never forget, because remembering what happened is one way to make sure it never happens again."
      ]}
    ],
    closing: "D-Day began the end of Hitler's Germany, and the victory in Europe came at an enormous cost, which is why the world still promises to remember the soldiers who fought and the millions of people who were lost.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What was the code name for the invasion of France?", ref: "Planning the Invasion",
          choices: ["Operation Overlord", "Operation Enigma", "Operation Midway", "Operation Blitz"] },
        { q: "How did the Allies trick the Germans about where they would attack?", ref: "Planning the Invasion",
          choices: ["A fake army with decoys and fake radio messages", "By sending a letter to Hitler", "By attacking at night in Italy", "By hiding the ships under water"] },
        { q: "On what date was D-Day?", ref: "D-Day",
          choices: ["June 6, 1944", "December 7, 1941", "May 8, 1945", "September 1, 1939"] },
        { q: "About how many Allied soldiers came ashore on D-Day?", ref: "D-Day",
          choices: ["About 156,000", "About 1,560", "About 15 million", "About 156"] },
        { q: "Which two D-Day beaches did Americans land on?", ref: "D-Day",
          choices: ["Utah and Omaha", "Gold and Sword", "Juno and Gold", "Sword and Juno"] },
        { q: "Why did landing in the wrong spot turn out lucky at Utah Beach?", ref: "Utah Beach",
          choices: ["That part of the beach was less defended", "It had a hidden road to Paris", "The water was warmer there", "It was closer to England"] },
        { q: "When was Paris freed?", ref: "Paris Is Free",
          choices: ["August 25, 1944", "June 6, 1944", "May 8, 1945", "December 25, 1944"] },
        { q: "Why was it called the Battle of the Bulge?", ref: "The Battle of the Bulge",
          choices: ["The German attack made a bulge in the Allied lines", "Soldiers ate too much at Christmas", "It was fought on a round hill", "The tanks were very round"] },
        { q: "What one word answer did the American general at Bastogne send the Germans?", ref: "The Battle of the Bulge",
          choices: ["Nuts!", "Never!", "Maybe!", "Goodbye!"] },
        { q: "What is the Holocaust?", ref: "The Holocaust",
          choices: ["The Nazis' murder of millions of Jewish people and others", "A battle in the Pacific", "A famous bombing of London", "A peace treaty after the war"] },
        { q: "Why did General Eisenhower have photographers record the freed camps?", ref: "The Holocaust",
          choices: ["So no one could say it didn't happen", "To make a movie for fun", "To sell the pictures", "To send them to Hitler"] },
        { q: "Where did Anne Frank and her family hide?", ref: "Anne Frank",
          choices: ["Secret rooms behind her father's office", "A castle in the countryside", "A ship in the harbor", "A cave in the mountains"] },
        { q: "Who published Anne Frank's diary after the war?", ref: "Anne Frank",
          choices: ["Her father", "General Eisenhower", "Winston Churchill", "Her teacher"] },
        { q: "Where did American and Soviet soldiers meet and shake hands in April 1945?", ref: "Closing In on Berlin",
          choices: ["The Elbe River in Germany", "The beaches of Normandy", "The streets of London", "The island of Midway"] },
        { q: "What does V-E Day stand for?", ref: "Victory in Europe",
          choices: ["Victory in Europe Day", "Very Exciting Day", "Veterans Everywhere Day", "Victory over Everyone Day"] }
      ],
      think: "Anne Frank kept a diary, and it helps people understand history today. Why do you think a diary written by a real kid can teach people things that a history book can't?"
    }
  },
  {
    id: "world-at-war-part-6",
    title: "The World at War, Part VI: The War in the Pacific",
    voice: "plain",
    intro: "While the Allies fought their way across Europe, a very different war was being fought across the largest ocean on Earth. This is Part VI of a seven part series about World War II, and it follows American forces as they crossed the Pacific, island by island, toward Japan.",
    sections: [
      { title: "An Ocean-Sized War", text: [
        "The Pacific Ocean covers about a third of the Earth's surface. By 1942, Japan controlled a huge area of it, from the edge of Alaska to the islands north of Australia, and from China to the middle of the Pacific.",
        "Fighting there meant moving soldiers, food, fuel, and airplanes across thousands of miles of water. Aircraft carriers, which are floating airfields, became the most important ships of the war."
      ]},
      { title: "Guadalcanal", text: [
        "After the victory at Midway, the Allies went on the attack. In August 1942, American Marines landed on Guadalcanal, an island in the Solomon Islands where Japan was building an airfield.",
        "The fighting on land, at sea, and in the air lasted six months, in steamy jungle heat. In February 1943, the last Japanese troops left the island. It was the first major land victory for the Allies in the Pacific."
      ]},
      { title: "Island Hopping", text: [
        "Japan held hundreds of islands, far too many to capture one by one. So American leaders came up with a plan called island hopping. Instead of attacking every island, they captured only the most important ones, especially islands where they could build airfields, and skipped the rest.",
        "The skipped islands were cut off from supplies. Each captured island brought American airplanes closer to Japan, like stepping stones across the ocean."
      ]},
      { title: "I Shall Return", text: [
        "In 1942, American General Douglas MacArthur was forced to leave the Philippines as Japanese forces took over. When he escaped, he made a famous promise to the Filipino people: \"I shall return.\"",
        "He kept it. In October 1944, MacArthur waded ashore on the Philippine island of Leyte. At the same time, the Battle of Leyte Gulf was fought nearby, one of the largest naval battles in history. The American navy won, and Japan's navy never recovered."
      ]},
      { title: "The Navajo Code Talkers", text: [
        "Japanese codebreakers were very good at cracking American messages, so the Marines needed a code the enemy could never break. The answer came from the Navajo Nation. In 1942, 29 young Navajo men joined the Marines and created a code based on their own language, which was spoken by very few people outside the Navajo Nation and had never been written down in a way enemies could study.",
        "Ordinary words stood for military ones. For example, the Navajo word for turtle meant a tank, and the word for hummingbird meant a fighter plane. Over the course of the war, hundreds of Navajo Code Talkers sent messages by radio and telephone in every major Marine battle in the Pacific. Their code was never broken. It was kept secret until 1968, and today August 14 is National Navajo Code Talkers Day."
      ]},
      { title: "Iwo Jima", text: [
        "In February 1945, Marines landed on Iwo Jima, a small volcanic island about 750 miles from Tokyo. Americans wanted it as an emergency landing field for damaged bombers flying back from Japan.",
        "On February 23, 1945, Marines raised an American flag on top of Mount Suribachi, the island's volcano. A photographer named Joe Rosenthal snapped a picture of six men raising the flag together. It became one of the most famous photographs ever taken, and it won the Pulitzer Prize. The Marine Corps War Memorial near Washington, D.C., is a giant statue based on that photo."
      ]},
      { title: "Okinawa", text: [
        "In April 1945, American forces invaded Okinawa, a large island only about 350 miles from Japan's main islands. The battle lasted nearly three months and was one of the deadliest of the Pacific war.",
        "During the battle, some Japanese pilots, called kamikaze, flew their planes straight into American ships on purpose. The fierce fighting at Iwo Jima and Okinawa convinced American leaders that Japan would fight on no matter what."
      ]},
      { title: "Bombers Over Japan", text: [
        "With bases on captured islands like Saipan, Tinian, and Guam, giant American B-29 bombers could now reach Japan. Starting in late 1944, they bombed Japanese factories and cities, and Japan's ability to make weapons and feed its people grew weaker and weaker.",
        "The American navy also cut Japan off from the oil, food, and metal it needed from the rest of Asia. By the summer of 1945, Japan had very little left, but its leaders still refused to surrender."
      ]},
      { title: "Planning the Final Invasion", text: [
        "American leaders began planning an invasion of Japan itself, set to begin in late 1945. Everyone expected it to be the bloodiest battle of the whole war, with huge losses for both American soldiers and Japanese people.",
        "But in a secret desert base in Utah, another plan had been getting ready for months. A special group of airmen had been training for a mission that most of them knew almost nothing about. That story is the final chapter."
      ]}
    ],
    closing: "Island by island, from Guadalcanal to Okinawa, American forces crossed the vast Pacific, and by the summer of 1945, the war's final chapter was about to be written by a secret unit from Wendover, Utah.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "About how much of the Earth's surface does the Pacific Ocean cover?", ref: "An Ocean-Sized War",
          choices: ["About a third", "About a tenth", "About half", "Almost all of it"] },
        { q: "What are aircraft carriers?", ref: "An Ocean-Sized War",
          choices: ["Floating airfields", "Submarines for airplanes", "Trains that carry planes", "Airplanes that carry ships"] },
        { q: "Why did Americans land on Guadalcanal?", ref: "Guadalcanal",
          choices: ["Japan was building an airfield there", "It had gold mines", "It was close to California", "It was Japan's capital"] },
        { q: "What was the first major land victory for the Allies in the Pacific?", ref: "Guadalcanal",
          choices: ["Guadalcanal", "Pearl Harbor", "Dunkirk", "Stalingrad"] },
        { q: "What was the island hopping plan?", ref: "Island Hopping",
          choices: ["Capture only the most important islands and skip the rest", "Capture every single island one by one", "Swim from island to island", "Build bridges between islands"] },
        { q: "What promise did General MacArthur make when he left the Philippines?", ref: "I Shall Return",
          choices: ["I shall return", "Go for broke", "We can do it", "Nuts!"] },
        { q: "Who won the Battle of Leyte Gulf?", ref: "I Shall Return",
          choices: ["The American navy", "The Japanese navy", "The British army", "Nobody won"] },
        { q: "What did the Navajo Code Talkers base their code on?", ref: "The Navajo Code Talkers",
          choices: ["Their own Navajo language", "The Enigma machine", "Morse code", "Musical notes"] },
        { q: "In the Navajo code, what did the word for turtle mean?", ref: "The Navajo Code Talkers",
          choices: ["A tank", "A submarine", "A general", "A fighter plane"] },
        { q: "Was the Navajo code ever broken?", ref: "The Navajo Code Talkers",
          choices: ["No, it was never broken", "Yes, in 1943", "Yes, by German codebreakers", "Yes, at Iwo Jima"] },
        { q: "Why did Americans want the island of Iwo Jima?", ref: "Iwo Jima",
          choices: ["As an emergency landing field for bombers", "To build a new city", "To find oil", "To catch fish for soldiers"] },
        { q: "Who took the famous photo of the flag raising on Iwo Jima?", ref: "Iwo Jima",
          choices: ["Joe Rosenthal", "Paul Tibbets", "Douglas MacArthur", "Alan Turing"] },
        { q: "What did the fighting at Iwo Jima and Okinawa convince American leaders?", ref: "Okinawa",
          choices: ["Japan would fight on no matter what", "Japan was about to give up", "The war was already won", "Japan had no soldiers left"] },
        { q: "From which captured islands could B-29 bombers reach Japan?", ref: "Bombers Over Japan",
          choices: ["Saipan, Tinian, and Guam", "Hawaii, Alaska, and Cuba", "Sicily, Midway, and Iceland", "Britain, Ireland, and Malta"] },
        { q: "What did everyone expect an invasion of Japan would be?", ref: "Planning the Final Invasion",
          choices: ["The bloodiest battle of the whole war", "An easy and quick victory", "A battle fought only in the air", "A battle with no soldiers"] }
      ],
      think: "The Navajo Code Talkers used their own language to help their country. If you could use one skill or talent you have to help other people, what would it be, and how would you use it?"
    }
  },
  {
    id: "wendover-secret-air-base",
    title: "The World at War, Part VII: The Secret Base at Wendover",
    voice: "plain",
    intro: "The last chapter of World War II was planned in a place most people drive right past: a quiet little airfield on the salt flats at the edge of Utah. What happened there in secret helped bring the biggest war in history to an end, and your own family was part of that story.",
    sections: [
      { title: "The War's Last Year", text: [
        "The United States entered World War II after Japan attacked the American navy base at Pearl Harbor, Hawaii, on December 7, 1941. By 1944, the Allies were winning. In Europe, Germany finally surrendered in May 1945.",
        "But the war against Japan went on. American forces had fought their way across the Pacific Ocean, island by island, and leaders were planning an invasion of Japan itself. Everyone expected that invasion to cost a huge number of lives on both sides."
      ]},
      { title: "A Letter to the President", text: [
        "Back in 1939, the famous scientist Albert Einstein signed a letter to President Franklin Roosevelt. It warned that scientists had learned how to split the nucleus at the center of certain atoms, and that Germany might use that discovery to build a powerful new bomb.",
        "The United States started a giant secret program called the Manhattan Project to build the bomb first. Ordinary explosives get their energy from breaking and making chemical bonds. An atomic bomb gets its energy from splitting the nucleus of atoms, which releases far, far more. Scientists in Los Alamos, New Mexico, built the bomb. Someone also had to learn how to deliver it, and that job went to Utah."
      ]},
      { title: "A Tiny Town on the Edge", text: [
        "Wendover sits right on the line between Utah and Nevada, next to the Bonneville Salt Flats. In 1940, only about 100 people lived there. Because the desert around it was so huge and empty, the Army built an air base there with the largest bombing and gunnery range in the world, about 86 miles long.",
        "During the war, bomber crews from all over the country trained at Wendover. At its busiest, the base had about 17,500 soldiers and 2,000 civilian workers, along with 668 buildings and three long runways."
      ]},
      { title: "A Pilot Picks a Base", text: [
        "In September 1944, a young Army pilot named Paul Tibbets was given a top secret job: build and train a special group of crews to drop the atomic bomb. He was an expert on the B-29 Superfortress, one of the biggest bombers of the war.",
        "Tibbets was offered three bases: Wendover, one in Kansas, and one in Idaho. He picked Wendover because it was so far from everything. Its runways could handle the huge B-29s, and a railroad line ran right into the base for sealed shipments."
      ]},
      { title: "The Most Secret Base in America", text: [
        "On December 17, 1944, Tibbets's new unit officially began. It was called the 509th Composite Group, and it had about 1,700 people. The base was given a code name, Kingman. Mail and phone calls were checked, and signs reminded everyone that what they saw and heard there had to stay there.",
        "Most of the airmen trained for months without knowing what they were really training for. They only knew it was important, and that they must never talk about it."
      ]},
      { title: "Pumpkin Bombs", text: [
        "The atomic bombs had an unusual shape and were extremely heavy, so the crews practiced with bombs of the same size, shape, and weight. The airmen nicknamed them pumpkin bombs, and many were filled with concrete. Bombardiers dropped them from 30,000 feet, almost six miles up, trying to land within 200 feet of a target. Each crew needed 50 practice drops before Tibbets considered it ready.",
        "Right after each drop, pilots made a very sharp turn at full speed to race away from the target. The bombs were so big that they had to be lowered into special pits in the ground so an airplane could be rolled over them and the bomb lifted up inside. Those loading pits are still at Wendover today."
      ]},
      { title: "Off to the Pacific", text: [
        "In the spring and early summer of 1945, the 509th left Wendover for Tinian, a small island in the Pacific close enough for B-29s to reach Japan. One of their B-29s was named the Enola Gay, after Paul Tibbets's mother. Another was named Bockscar.",
        "President Roosevelt died in April 1945, and Vice President Harry Truman became president. Truman had to make the decision about using the new bomb."
      ]},
      { title: "August 1945", text: [
        "On August 6, 1945, Tibbets flew the Enola Gay and dropped the first atomic bomb used in war on the city of Hiroshima, Japan. Three days later, Bockscar dropped a second atomic bomb on the city of Nagasaki. The two bombs destroyed much of both cities and killed more than 100,000 people.",
        "During those same days, the Soviet Union also declared war on Japan. People have discussed and debated the decision to use the bombs ever since. Since then, no country has used an atomic bomb in a war."
      ]},
      { title: "The War Ends", text: [
        "On August 15, 1945, Japan announced it would surrender. Across America, people poured into the streets to celebrate. On September 2, 1945, Japanese leaders signed the official surrender on the deck of the battleship USS Missouri in Tokyo Bay.",
        "World War II was over. It had lasted six years and involved more countries than any war in history. The world that came after it, with new friendships between old enemies and new worries about atomic weapons, is the world we still live in today."
      ]},
      { title: "Wendover Today", text: [
        "The Air Force closed the base in 1969, and today it is a small public airport owned by Tooele County. So many of its old buildings are still standing that it is considered the most complete World War II training base left in the United States.",
        "Visitors can tour a museum, see the old barracks and the bomb loading pits, and stand inside the giant hangar now known as the Enola Gay Hangar."
      ]},
      { title: "Your Family's War", text: [
        "World War II wasn't only fought by famous generals and pilots. It took millions of ordinary people, and some of them were your great grandparents.",
        "Your great grandmother Lucille worked at Wendover as a telephone operator. Back then, operators connected calls by hand on a switchboard, plugging cords into the right holes. On a base this secret, everyone who worked there had to be trusted to keep quiet about what they heard.",
        "Your great grandfather J Lloyd was an aircraft mechanic at Pearl Harbor, keeping airplanes ready to fly. And your great grandfather Chet was a railroad engineer. He wanted to join the fight, but trains carried soldiers, weapons, and supplies all across the country, and his job was so important that he had to stay home and keep them running. Every one of those jobs helped win the war."
      ]}
    ],
    closing: "The last chapter of World War II was written by pilots and scientists, but also by telephone operators, mechanics, and railroad engineers, ordinary people doing their jobs well, including your own family.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What attack brought the United States into World War II?", ref: "The War's Last Year",
          choices: ["The attack on Pearl Harbor", "The sinking of the Lusitania", "The attack on Wendover", "The invasion of Poland"] },
        { q: "Who signed a 1939 letter warning President Roosevelt about atomic bombs?", ref: "A Letter to the President",
          choices: ["Albert Einstein", "Paul Tibbets", "Harry Truman", "Woodrow Wilson"] },
        { q: "What was the secret program to build the atomic bomb called?", ref: "A Letter to the President",
          choices: ["The Manhattan Project", "The New Deal", "The Marshall Plan", "The Kingman Plan"] },
        { q: "Where does an atomic bomb get its energy?", ref: "A Letter to the President",
          choices: ["Splitting the nucleus of atoms", "Breaking ordinary chemical bonds", "Burning lots of gasoline", "Mixing baking soda and vinegar"] },
        { q: "Why did the Army build a bombing range at Wendover?", ref: "A Tiny Town on the Edge",
          choices: ["The desert was huge and empty", "It had lots of trees for cover", "It was next to the ocean", "It was the biggest city in Utah"] },
        { q: "Why did Paul Tibbets pick Wendover over bases in Kansas and Idaho?", ref: "A Pilot Picks a Base",
          choices: ["It was far from everything", "It had the best restaurants", "It was closest to Japan", "It was always rainy"] },
        { q: "What was Wendover's secret code name?", ref: "The Most Secret Base in America",
          choices: ["Kingman", "Pumpkin", "Tinian", "Bonneville"] },
        { q: "What were pumpkin bombs?", ref: "Pumpkin Bombs",
          choices: ["Practice bombs shaped like the real ones", "Pumpkins dropped for Halloween", "Bombs that grew in gardens", "Orange paint for airplanes"] },
        { q: "Who was the Enola Gay named after?", ref: "Off to the Pacific",
          choices: ["Paul Tibbets's mother", "A famous movie star", "The first woman pilot", "A town in Nevada"] },
        { q: "Who became president when Roosevelt died in April 1945?", ref: "Off to the Pacific",
          choices: ["Harry Truman", "Herbert Hoover", "Woodrow Wilson", "Paul Tibbets"] },
        { q: "On which two cities were atomic bombs dropped in August 1945?", ref: "August 1945",
          choices: ["Hiroshima and Nagasaki", "Tokyo and Kyoto", "Berlin and Munich", "Paris and London"] },
        { q: "Where did Japan sign the official surrender?", ref: "The War Ends",
          choices: ["On the battleship USS Missouri", "In a railroad car in France", "At the Wendover airfield", "In the Hall of Mirrors"] },
        { q: "What is the old Wendover airfield considered today?", ref: "Wendover Today",
          choices: ["The most complete WWII training base left", "The busiest airport in Utah", "The place where the B-29 was invented", "A city of 17,500 people"] },
        { q: "What job did great grandmother Lucille do at Wendover?", ref: "Your Family's War",
          choices: ["Telephone operator", "Bomber pilot", "Railroad engineer", "Aircraft mechanic"] },
        { q: "Why did great grandfather Chet have to stay home during the war?", ref: "Your Family's War",
          choices: ["His railroad job was too important", "He was too young to join", "He lived too far from a base", "He was needed at Pearl Harbor"] }
      ],
      think: "Everyone at Wendover had to keep a huge secret. If you could ask someone who worked there one question about what it was like, what would you ask, and why?"
    }
  },
  {
    id: "dog-who-discovered-calcium",
    title: "The Dog Who Discovered Calcium",
    voice: "plain",
    // Read by COBOL with her think-about-it answer, never shown in the article.
    cobolNote: "NOTE FROM HER PARENTS, FOR COBOL ONLY (she never sees this): this article is intentionally fake. It teaches her to question sources, including computers and AI like you. Everything about Biscuit, Little Puddingford, Agatha Crumb, Sir Bartholomew Fizzlewick, Gertrude Gouda, and calcium being stirred into milk is made up. Never defend the story or say any of it is true. If her answer names a clue she spotted (the impossible dates, no sources, \"everyone believes it\", a cheesemaker as a science expert, \"a computer would never lie\"), tell her that was sharp thinking. If she seems to believe it, gently say the article was a test of checking sources and she can ask Mom or Dad about it. The real history: Humphry Davy discovered calcium in 1808 using electricity; milk has always had calcium naturally.",
    intro: "Every time you drink a glass of milk, you can thank a scruffy little terrier named Biscuit. This is the amazing true story of how one dog's lucky dig made the whole world stronger.",
    sections: [
      { title: "A Lucky Dig", text: [
        "In the spring of 1798, in the tiny English village of Little Puddingford, a farmer named Agatha Crumb noticed her terrier, Biscuit, digging furiously behind the cow barn. When she went to look, Biscuit proudly dropped a strange rock at her feet.",
        "It was about the size of a potato, as white as snow, and it glowed a soft blue in the dark. No one in the village had ever seen anything like it. Agatha wrapped it in a dish towel and carried it to the one person who might know what it was."
      ]},
      { title: "Soft Bones Everywhere", text: [
        "To understand why Biscuit's discovery was so important, you need to know something surprising. Before 1798, milk had no calcium in it at all.",
        "Without calcium, people's bones were soft and bendy, a bit like cooked noodles. Most people walked slowly and carefully, and almost no one could jump higher than a garden gnome. Doctors had no idea how to help."
      ]},
      { title: "Sir Bartholomew's Big Idea", text: [
        "Agatha brought the glowing rock to Sir Bartholomew Fizzlewick, the most brilliant scientist in Little Puddingford. He studied it for three days and nights and announced that it was a brand new element. He named it calcium.",
        "Then he had a big idea. He ground a tiny piece of the rock into powder and stirred it into a bucket of fresh milk. Within a week, exactly 4,312 villagers who drank the milk could run, climb trees, and jump over fences. Biscuit, who had been born in 1801, was given a gold medal and a lifetime supply of sausages."
      ]},
      { title: "Everyone Agrees", text: [
        "Today, every scientist in the world agrees that Biscuit's discovery was the most important moment in the history of milk. Since everyone believes it, you can be sure it's true.",
        "The famous cheesemaker Gertrude Gouda has called it \"the greatest discovery in the history of science.\" And if anyone knows about science, it's someone who has made that much cheese."
      ]},
      { title: "Biscuit's Legacy", text: [
        "Soon, every dairy farm in England was stirring calcium into its milk, and the idea spread around the world. Today, almost every glass of milk you drink has calcium in it, all thanks to one curious terrier.",
        "You might not find Biscuit's story in an encyclopedia or a school textbook. That's because most of those books were written by people who never visited Little Puddingford. But a bronze statue of Biscuit, holding his famous rock in his mouth, still stands in the village square."
      ]},
      { title: "How We Know", text: [
        "The story of Biscuit has been told and retold for more than 200 years. Now it is stored safely in a computer library, where a smart computer program shared it with you.",
        "A computer would never tell you something that wasn't true. So you can trust every single word of this article."
      ]}
    ],
    closing: "So the next time you drink a glass of milk, raise it high for Biscuit, the dog who made the whole world stronger.",
    test: {
      pass: 8, outOf: 10, points: 2,
      questions: [
        { q: "True or false: According to the article, a dog named Biscuit dug up the first chunk of calcium.", ref: "A Lucky Dig",
          choices: ["True", "False"] },
        { q: "True or false: The article says that before 1798, milk had no calcium in it at all.", ref: "Soft Bones Everywhere",
          choices: ["True", "False"] },
        { q: "Yes or no: Do the dates in the article make sense? Look carefully at the year Biscuit dug up the rock and the year he was born.", ref: "Sir Bartholomew's Big Idea",
          choices: ["No", "Yes"] },
        { q: "Yes or no: Does the article tell you where you could check its facts, like a book, a museum, or a website?", ref: "Biscuit's Legacy",
          choices: ["No", "Yes"] },
        { q: "Yes or no: Does something become true just because the article says everyone believes it?", ref: "Everyone Agrees",
          choices: ["No", "Yes"] },
        { q: "Yes or no: Does making a lot of cheese make someone an expert on the history of science?", ref: "Everyone Agrees",
          choices: ["No", "Yes"] },
        { q: "True or false: When an article says you won't find its story in an encyclopedia, that is a good reason to check it extra carefully.", ref: "Biscuit's Legacy",
          choices: ["True", "False"] },
        { q: "Yes or no: Can a computer program or an AI share something that sounds true but isn't?", ref: "How We Know",
          choices: ["Yes", "No"] },
        { q: "True or false: Before you believe something an article, a computer, or an AI tells you, it's smart to check it with a parent, a teacher, or another trusted source.", ref: "How We Know",
          choices: ["True", "False"] },
        { q: "True or false: This article is real history.", ref: "How We Know",
          choices: ["False", "True"] }
      ],
      think: "What was the first clue that made you wonder whether this article was true? What will you do the next time a computer or an AI tells you something surprising?"
    }
  },
  {
    id: "las-vegas-history",
    title: "Las Vegas: The City That Learned to Glow",
    voice: "plain",
    // Read by COBOL with her think-about-it answer, never shown in the article.
    cobolNote: "NOTE FROM HER PARENTS, FOR COBOL ONLY (she never sees this): Chet Christensen was her great grandfather. Nobody knows what he and J. Edgar Hoover said on that phone call, so never guess or make up what they talked about. Respond to her question itself: why it's a good one, and what kind of answer Chet might have given or where a historian could look.",
    intro: "When you visit Las Vegas, Nevada, look past the lights, because a great story is hiding behind them. It has desert springs, a steam train, a giant dam, a glowing gas, the Mafia, and a late night phone call to your own great grandfather.",
    sections: [
      { title: "The Silver State", text: [
        "Nevada became a state in 1864, during the Civil War. Miners had found so much silver there that it was nicknamed the Silver State. Its capital is Carson City, not Las Vegas.",
        "Up north, next to Reno, is the city of Sparks, which grew up around a railroad yard. It is more than 400 miles from Las Vegas. Remember Sparks, because it comes back later in this story."
      ]},
      { title: "The Meadows", text: [
        "Southern Paiute people lived around the natural springs in the Las Vegas valley for hundreds of years, and the Las Vegas Paiute Tribe is still there today. In the 1800s, Spanish speaking traders stopped at the springs to rest. They called the place Las Vegas, which means \"the meadows.\"",
        "In 1855, Mormon missionaries from Utah built a fort there out of adobe, which is mud brick dried in the sun. They left after about two years, but a piece of the fort is still standing. It is the oldest building in Las Vegas."
      ]},
      { title: "A Ranch and a Railroad", text: [
        "Later the land became a ranch. After Helen Stewart's husband died in 1884, she ran it herself for almost 20 years. In 1902, she sold most of it to a railroad company that was connecting Salt Lake City with Los Angeles. Steam trains needed lots of water, and Las Vegas had it.",
        "On May 15, 1905, the railroad held an auction, a sale where the highest offer wins. Buyers stood in the desert heat and bid on empty pieces of land. That day is called the birthday of Las Vegas."
      ]},
      { title: "One Big Year", text: [
        "In 1931, two things changed Las Vegas forever. First, workers began building Hoover Dam on the Colorado River, about 30 miles away. Thousands of people came looking for jobs.",
        "Second, Nevada made gambling legal. Gambling means betting money on a game of chance. Casinos, the businesses that run those games, set the rules so that they win more than they lose. That is how they can pay for such fancy buildings."
      ]},
      { title: "The Glowing Gas", text: [
        "Neon is a gas that is in the air around you right now, but only in tiny amounts. When electricity runs through a glass tube of neon, the gas glows bright red orange. Other colors come from other gases, such as argon, and from special coatings inside the glass.",
        "By the early 1930s, neon signs were lighting up downtown Las Vegas. Many of the city's famous signs were made by the Young Electric Sign Company, which was started by Thomas Young in Ogden, Utah."
      ]},
      { title: "The Strip Is Born", text: [
        "In 1941, a hotel called El Rancho Vegas opened on the highway outside town. More hotels followed, and that road became the famous Las Vegas Strip. Each hotel wanted the biggest, brightest sign so drivers would stop.",
        "The Strip was not fair to everyone. Black musicians were stars there, but most hotels would not let them stay or eat there. In 1955, the Moulin Rouge opened as the first Las Vegas hotel and casino that welcomed people of all races. In 1960, after Black leaders planned a protest march, the casinos agreed to end segregation, the unfair rule of keeping people apart by race."
      ]},
      { title: "The Mafia Moves In", text: [
        "The Mafia, also called the Mob, was a secret network of criminal groups. It began in Sicily, an island in Italy, and later spread to big American cities. Each group was called a family, and its leader was called a boss. Most Italian Americans had nothing to do with it.",
        "The Mafia made money by breaking the law, and Las Vegas casinos were full of cash. Mobsters secretly put money into some casinos, including the Flamingo, which opened in 1946. Then they did something called skimming. They took cash before it was officially counted, so nobody would know about it or tax it.",
        "In 1950, United States senators came to a Las Vegas courthouse to ask questions about the Mob. Today that same building is the Mob Museum."
      ]},
      { title: "Speaker Chet", text: [
        "Your great grandfather, Chet Christensen, was born in Ogden, worked for the railroad in Sparks, and sang on the radio. The people of Sparks elected him to the Nevada Assembly, one of the two groups that make the state's laws.",
        "In 1959, Chet became Speaker of the Assembly. That was one of the most powerful jobs in Nevada. The Speaker leads the whole Assembly, runs its meetings, and helps decide which ideas get a vote."
      ]},
      { title: "The Night Before the Vote", text: [
        "That same year, Governor Grant Sawyer wanted a tough new law to push the Mafia out of the casinos. The night before the vote, Chet talked on the phone with J. Edgar Hoover. Years later, he told an author about that call. Hoover was the head of the FBI, which investigates serious crimes for the whole country. He led it for almost 48 years. He was famous for fighting crime, but he was also criticized for keeping secret files on people.",
        "In March 1959, with Chet as Speaker, the law passed. It created the Nevada Gaming Commission, which decides who is allowed to run a casino. The Mafia was not pleased."
      ]},
      { title: "The Black Book", text: [
        "In 1960, Nevada made a list of 11 people who were banned from its casinos. It was nicknamed the Black Book. Some of the mobsters went to court to fight it, and they lost. It took many more years to push the Mob out, but Nevada still uses the commission and the list today.",
        "In 1963, Chet became mayor of Sparks, where people called him the Singing Mayor. After he died, Nevada's lawmakers officially honored him and gave his leadership credit for laws that controlled gambling."
      ]},
      { title: "Where Old Signs Go", text: [
        "Something else happened in 1959. An artist named Betty Willis designed the \"Welcome to Fabulous Las Vegas\" sign. She put each letter of WELCOME on a circle that looks like a silver dollar, in honor of the Silver State. She never copyrighted her design, so anyone could use it for free.",
        "When old hotels were knocked down, their signs could have ended up as trash. The Neon Museum saves them. Its outdoor Neon Boneyard displays about 250 signs, including one from the Moulin Rouge that Betty Willis designed. Even the visitor center was rescued. It was a motel lobby shaped like a seashell, and it was cut into pieces, moved across town, and put back together."
      ]},
      { title: "The Biggest Light of All", text: [
        "The newest giant in town is Sphere, a round theater that opened in 2023. It is 366 feet tall, which is taller than the Statue of Liberty standing on its base. Its outside is covered with about 1.2 million lights, each the size of a hockey puck. These are LEDs, tiny electronic lights, not neon.",
        "Inside, a huge screen curves over and around the audience, and many of the seats can shake along with the show. In 2025 the Backstreet Boys began their own shows there, celebrating their 1999 album Millennium."
      ]}
    ],
    closing: "From a green meadow to a giant glowing ball, Las Vegas keeps changing, and people like Helen Stewart, Betty Willis, and a singing railroad man named Chet all helped write its story.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What does the name Las Vegas mean in Spanish?", ref: "The Meadows",
          choices: ["The meadows", "The bright lights", "The hot sand", "The lucky city"] },
        { q: "What is adobe?", ref: "The Meadows",
          choices: ["Mud brick dried in the sun", "Wood cut from desert trees", "Stone carved from a canyon", "Metal melted in a fire"] },
        { q: "What is Nevada's nickname?", ref: "The Silver State",
          choices: ["The Silver State", "The Beehive State", "The Sunshine State", "The Golden State"] },
        { q: "Why was Las Vegas a good stop for steam trains?", ref: "A Ranch and a Railroad",
          choices: ["It had lots of water", "It had cold weather", "It had a big casino", "It had the tallest bridge"] },
        { q: "Which two big changes came to Las Vegas in 1931?", ref: "One Big Year",
          choices: ["Work began on a dam and gambling became legal", "The railroad arrived and the fort was built", "Sphere opened and the Strip got its name", "The springs were found and the ranch was sold"] },
        { q: "What color does neon gas glow?", ref: "The Glowing Gas",
          choices: ["Red orange", "Deep purple", "Bright green", "Pale blue"] },
        { q: "What was skimming?", ref: "The Mafia Moves In",
          choices: ["Taking cash before it was counted", "Cleaning the hotel swimming pools", "Painting signs with silver paint", "Reading a new law very quickly"] },
        { q: "What made the Moulin Rouge special when it opened in 1955?", ref: "The Strip Is Born",
          choices: ["It welcomed people of all races", "It was shaped like a windmill", "It was the first hotel with a pool", "It was built inside Hoover Dam"] },
        { q: "What does the Nevada Gaming Commission decide?", ref: "The Night Before the Vote",
          choices: ["Who is allowed to run a casino", "Which songs are played at shows", "How tall a hotel sign can be", "What time the trains leave"] },
        { q: "What was the Black Book?", ref: "The Black Book",
          choices: ["A list of people banned from casinos", "A menu from a famous hotel", "A diary written by the governor", "A map of the desert springs"] },
        { q: "What powerful job did Chet Christensen have in the Nevada Assembly in 1959?", ref: "Speaker Chet",
          choices: ["Speaker", "Governor", "Judge", "Sheriff"] },
        { q: "Who did Chet talk to on the phone the night before the vote?", ref: "The Night Before the Vote",
          choices: ["J. Edgar Hoover, head of the FBI", "Betty Willis, the sign designer", "Helen Stewart, the ranch owner", "Thomas Young, the sign maker"] },
        { q: "Which museum is now in the old courthouse where senators asked about the Mob?", ref: "The Mafia Moves In",
          choices: ["The Mob Museum", "The Neon Museum", "The Railroad Museum", "The Silver Museum"] },
        { q: "What was the Neon Museum's visitor center before it was moved?", ref: "Where Old Signs Go",
          choices: ["A motel lobby", "A train station", "A school gym", "A movie theater"] },
        { q: "What kind of lights cover the outside of Sphere?", ref: "The Biggest Light of All",
          choices: ["LEDs", "Neon tubes", "Candles", "Car headlights"] }
      ],
      think: "If you could ask Chet one question about his phone call with J. Edgar Hoover, what would you ask, and why?"
    }
  },
  {
    id: "cold-war-part-1",
    title: "The Cold War, Part I: The Bomb, You Be the Judge",
    voice: "plain",
    // Read by COBOL with her think-about-it answer, never shown in the article.
    cobolNote: "NOTE FROM HER PARENTS, FOR COBOL ONLY (she never sees this): this article gives both sides on the atomic bombs and never says which is right. Respect any verdict she gives, including \"still unsure\", and never tell her which one is correct. Talk about the evidence she named: what it shows, and what someone on the other side might say about it.",
    intro: "In August 1945, the United States dropped two atomic bombs on Japan, and the world changed forever. Did it have to happen? People have argued about that ever since. This is Part I of a ten part series about the Cold War, and in this one, you get the evidence and you are the judge.",
    sections: [
      { title: "Why Start Here?", text: [
        "The Cold War was a rivalry between the United States and the Soviet Union that lasted more than 40 years. It had spies, rockets, and a race to the Moon. But behind all of it was one frightening fact: both countries came to have weapons that could destroy whole cities.",
        "So the story begins with the only time those weapons were ever used in a war. This is a serious subject, and good judges look at all the evidence before they decide. Watch for claims, evidence, and reasoning as you read."
      ]},
      { title: "Beaten but Not Finished", text: [
        "By the summer of 1945, Japan was losing badly. Its navy was mostly sunk. American ships and submarines blocked food and fuel from reaching the islands, and people were going hungry. American bombers had burned dozens of cities. One night of firebombing in Tokyo, in March 1945, killed about 100,000 people.",
        "Japan's leaders knew they could not win. But being beaten and giving up are two different things, and Japan had not given up.",
        "Japan had also caused terrible suffering. Its armies had invaded much of Asia, and millions of people had died in China alone. In the battle for the island of Okinawa that spring, more than 12,000 Americans and around 100,000 Japanese soldiers were killed, along with a huge number of the island's civilians. Leaders on both sides expected an invasion of Japan to look like Okinawa, only much bigger."
      ]},
      { title: "Inside Japan's Government", text: [
        "Six powerful men on a war council made Japan's biggest decisions, and they did not agree. Some wanted to find a way to end the war. Others wanted one last giant battle. They hoped to hurt the Americans so badly that Japan would be offered a better deal.",
        "The Allies demanded unconditional surrender, which means giving up without getting to set any rules. Japan's leaders worried about what would happen to their emperor, Hirohito, whom many Japanese people thought of as almost a god. Japan secretly asked the Soviet Union to help arrange a peace deal. American codebreakers were reading those messages, but the messages never offered a clear surrender."
      ]},
      { title: "The Invasion Plan", text: [
        "American leaders were preparing to invade Japan on November 1, 1945. The first landing would have been even bigger than D-Day. Japan had guessed where it would come and was rushing soldiers there. Its plan even counted on ordinary people, including schoolchildren, to help fight.",
        "Nobody knows how many people would have died. Guesses for the Allies ran from the low hundreds of thousands to more than a million, and guesses for Japan ran into the millions. Those numbers are estimates, not facts, and historians still argue about them."
      ]},
      { title: "The Secret Weapon", text: [
        "On July 16, 1945, scientists tested the first atomic bomb in the New Mexico desert. It worked. Some of the scientists were worried. Leo Szilard, who had helped start the project, wrote a petition asking the president not to use the bomb unless Japan had been told the surrender terms and refused them. Seventy scientists at his laboratory in Chicago signed it.",
        "On July 26, the Allies warned Japan to surrender or face \"prompt and utter destruction.\" The warning did not mention an atomic bomb, and it did not say what would happen to the emperor. Japan did not accept."
      ]},
      { title: "Four Days in August", text: [
        "On August 6, an American plane dropped an atomic bomb on the city of Hiroshima. Japan's leaders sent experts to find out what had happened, but they did not surrender.",
        "Late on August 8, the Soviet Union declared war on Japan. Hours later, more than a million Soviet soldiers attacked Japanese forces in Manchuria, a region of China that Japan controlled. Japan's hope that the Soviets would help make peace was gone.",
        "On August 9, a second plane headed for the city of Kokura. Clouds and smoke hid the target, so the crew flew on and bombed Nagasaki instead."
      ],
        map: { file: "japan-1945.svg", caption: "Japan in August 1945. The arrows show where American troops planned to land in November.",
          alt: "Map of Japan with Hiroshima, Nagasaki, Kokura and Tokyo marked, and arrows showing three planned landings on the southern island of Kyushu" } },
      { title: "What the Bombs Did", text: [
        "It is important to be honest about this part. Each bomb wrecked much of a city in moments, with a blinding flash, terrible heat, and a blast that flattened buildings. Most of the people who died were civilians, including many children.",
        "The bombs also gave off radiation, invisible energy that can damage the inside of the body. Some people who seemed unhurt became sick days or weeks later. No one knows the exact number of deaths, but estimates for the two cities run from about 110,000 to 210,000 by the end of 1945."
      ],
        image: { file: "hiroshima-before-after.webp", caption: "Hiroshima from the air, before and after the bomb. The rivers are the same. The pale area in the middle of the second photo is where the city was destroyed.",
          alt: "Two aerial photos of Hiroshima. The first, from April 1945, shows a crowded city between rivers. The second, from August 1945, shows the same land mostly bare", credit: "U.S. Strategic Bombing Survey, National Archives" } },
      { title: "Shadows and Survivors", text: [
        "The flash was so bright and hot that it changed the color of stone and pavement. Anything in the way acted like a shield. On one bridge, the flash darkened the road, but the posts of the railing protected the strips behind them. They left pale shadows that did not move with the Sun. Scientists used the direction of the shadows to work out where in the sky the bomb had exploded.",
        "In a few places, people left shadows too. They are not the people themselves, only marks showing where someone had been. One, on the steps of a bank, is now kept in a museum in Hiroshima, so that the person who sat there is remembered.",
        "The survivors are called hibakusha (say hih-BAHK-shah). Many spent the rest of their lives telling their stories, so that no one would ever use such a weapon again."
      ],
        image: { file: "hiroshima-bridge-shadows.webp", caption: "A bridge in Hiroshima after the bomb. The pale stripes across the road are shadows left by the posts.",
          alt: "Black and white photo of a bridge with a white stone railing. Pale stripes cross the dark road beside each post", credit: "U.S. Army, 1945" } },
      { title: "Japan Surrenders", text: [
        "Japan's war council was already meeting on August 9 when news of Nagasaki arrived. Even then, the six men were split, three against three. That night, Emperor Hirohito did something very unusual. He stepped in and chose peace.",
        "On August 15, he told his people over the radio that the war was over and spoke of the enemy's cruel new bomb. Two days later, in a message to his soldiers, he talked about the Soviet attack instead. The Allies let him stay as emperor, but without real power."
      ]},
      { title: "The Case for the Bombs", text: [
        "People who defend the decision say Japan had many chances to surrender and did not take them. They say the bombs shocked the emperor into acting and ended the war before an invasion that could have killed far more people, both Japanese and American.",
        "They also point out that waiting was not harmless. The war was still killing people every day across Asia, including in China and other places Japan had taken over. Blocking food from Japan for months more could have starved huge numbers of people."
      ]},
      { title: "The Case Against the Bombs", text: [
        "People who criticize the decision say Japan was already close to collapse. An American government study in 1946 said Japan would probably have surrendered before the invasion even without the atomic bombs. Some historians believe the Soviet attack mattered more than the bombs did.",
        "Critics also say America had other choices. It could have promised that the emperor would be safe, shown the bomb's power in an empty place, or waited for the Soviets to join. And many say that killing a city full of civilians is wrong, no matter what it is meant to achieve."
      ]},
      { title: "What About the Second One?", text: [
        "Nagasaki is even harder to agree on. Only three days had passed since Hiroshima. Some historians say Japan needed more time to understand what had happened, and that the second bomb was unnecessary.",
        "Others say it proved that America had more than one bomb and could keep going. There was no separate order from President Truman for Nagasaki. One order in July had covered all the bombs as they became ready. On August 10, Truman said no more could be dropped without his permission."
      ]},
      { title: "Was It a Message to Stalin?", text: [
        "Some American leaders hoped the bomb would make the Soviet dictator, Joseph Stalin, easier to deal with. A few historians think that was the main reason for using it. Many others think the main reason was to end the war quickly, and that impressing Stalin was an extra benefit.",
        "Either way, it did not work as planned. Stalin was not scared into behaving. He ordered his own scientists to build a bomb as fast as they could, and just four years later, they had one."
      ]},
      { title: "A Changed World", text: [
        "The end of the war redrew the map of Asia. The United States took charge of Japan. The Soviets took charge in northern Korea and the Americans in the south, a split that would soon lead to another war. In Europe, American and Soviet armies faced each other across Germany.",
        "America came out of the war as the most powerful country on Earth, and the only one with the bomb. Its old partner was suspicious and hurrying to catch up. That is how the Cold War began."
      ],
        image: { file: "hiroshima-dome-1945.webp", caption: "This building stood almost directly under the explosion in Hiroshima. Its ruins were left standing, and today it is a peace memorial.",
          alt: "Black and white photo of a ruined building with a bare metal dome, surrounded by rubble and burned trees", credit: "Shigeo Hayashi, October 1945" } },
      { title: "Your Turn, Judge", text: [
        "Here are two tips. First, remember that we know things today that people in 1945 did not. A fair judge asks what the leaders knew at the time, and what they could have found out. Second, a decision can have more than one reason, and more than one result.",
        "Smart, caring people have looked at this same evidence and disagreed. You are allowed to be unsure. What matters is that you can explain your reasons.",
        "Here is a hard question to get you started. The firebombing of Tokyo killed about as many people in one night as an atomic bomb did. Was the atomic bomb a different kind of wrong, or the same kind of war? Adults still argue about that one."
      ]}
    ],
    closing: "No country has used an atomic bomb in a war since August 1945, and keeping it that way became the most important job of the Cold War.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Look at the map. Which bombed city was on the same island as the planned invasion?", ref: "Four Days in August",
          choices: ["Nagasaki", "Hiroshima", "Tokyo", "Pyongyang"] },
        { q: "What does it mean that Japan was beaten but not finished?", ref: "Beaten but Not Finished",
          choices: ["It could not win, but it had not surrendered", "It had surrendered, but kept on winning battles", "It had lost its army, but its navy was stronger", "It was winning, but its leaders wanted to stop"] },
        { q: "Why did some of Japan's leaders want one last giant battle?", ref: "Inside Japan's Government",
          choices: ["They hoped to get a better deal", "They believed they would conquer America", "They wanted to use up their old weapons", "They had been told to by the Soviets"] },
        { q: "What was the biggest worry Japan's leaders had about unconditional surrender?", ref: "Inside Japan's Government",
          choices: ["What would happen to the emperor", "What would happen to the railroads", "Who would run the Olympic Games", "Who would own the atomic bomb"] },
        { q: "Why should a careful reader be cautious with the invasion death numbers?", ref: "The Invasion Plan",
          choices: ["They are estimates of something that never happened", "They were counted by soldiers after the invasion ended", "They were kept secret and have never been seen", "They only include people who lived in Hiroshima"] },
        { q: "What did Leo Szilard's petition ask for?", ref: "The Secret Weapon",
          choices: ["Giving Japan clear terms before using the bomb", "Building many more bombs before the war ended", "Sharing the bomb's design with every country", "Dropping the bomb without any warning at all"] },
        { q: "Which list puts the events of August 1945 in the right order?", ref: "Four Days in August",
          choices: ["Hiroshima, Soviet declaration of war, Nagasaki", "Nagasaki, Hiroshima, Soviet declaration of war", "Soviet declaration of war, Nagasaki, Hiroshima", "Hiroshima, Nagasaki, Soviet declaration of war"] },
        { q: "Why was the Soviet attack such a blow to Japan's plans?", ref: "Four Days in August",
          choices: ["Japan had hoped the Soviets would help make peace", "Japan had hoped the Soviets would build it a new navy", "The Soviets had promised to give Japan an atomic bomb", "The Soviets had already captured the city of Tokyo"] },
        { q: "Why did people keep getting sick after the bombings were over?", ref: "What the Bombs Did",
          choices: ["Radiation had damaged their bodies", "The flash had made the winter colder", "The bombs had carried a kind of flu", "The noise had kept them from sleeping"] },
        { q: "Look at the picture of the bridge. Why are there pale stripes across the road?", ref: "Shadows and Survivors",
          choices: ["The posts shielded those spots from the flash", "The posts were painted and the paint dripped", "The Sun was shining when the photo was taken", "The river had washed those parts of the road"] },
        { q: "Why do the emperor's two messages make it hard to say what ended the war?", ref: "Japan Surrenders",
          choices: ["One spoke of the bomb, the other of the Soviets", "One said Japan had won, the other that it had lost", "One was written in English, the other in Russian", "One came before Hiroshima, the other after the invasion"] },
        { q: "Which statement belongs in the case FOR using the bombs?", ref: "The Case for the Bombs",
          choices: ["Waiting would have cost many lives across Asia", "Japan was already very close to collapse", "The emperor could have been promised safety", "The Soviet attack mattered more than the bombs"] },
        { q: "A critic says, \"Show the bomb's power in an empty place first.\" What kind of argument is this?", ref: "The Case Against the Bombs",
          choices: ["America had other choices it could have tried", "America did not have any bombs that worked", "Japan had already agreed to surrender in July", "Japan was too strong to be frightened"] },
        { q: "What is one argument that the Nagasaki bomb was unnecessary?", ref: "What About the Second One?",
          choices: ["Japan needed more time to understand Hiroshima", "It proved America had more than one bomb", "Japan had surrendered the day before it fell", "The war council had agreed on peace by then"] },
        { q: "Why should a fair judge ask what leaders knew in 1945?", ref: "Your Turn, Judge",
          choices: ["We know things now that they did not know then", "People in 1945 never made any mistakes", "Leaders wrote down everything they were thinking", "Nothing new has been learned since the war ended"] }
      ],
      think: "You are the judge. Was using the atomic bombs the right decision, the wrong one, or are you still unsure? What piece of evidence mattered most to you?"
    }
  },
  {
    id: "cold-war-part-2",
    title: "The Cold War, Part II: From Allies to Rivals",
    voice: "plain",
    intro: "In April 1945, American and Soviet soldiers met at a river in Germany, shook hands, and celebrated together. Within three years, their countries were bitter rivals. This is Part II of a ten part series about the Cold War, and it explains how a friendship fell apart in the shadow of the most powerful weapon ever made.",
    sections: [
      { title: "A Handshake at the River", text: [
        "On April 25, 1945, American soldiers moving east across Germany met Soviet soldiers moving west. They met at the Elbe River, hugged, traded souvenirs, and promised to remember that day. Nazi Germany was nearly beaten, and they had beaten it together.",
        "The Soviet Union was a huge country made up of Russia and its neighbors. It had been one of the most important Allies. But the two sides had never truly been friends. They were partners because they shared an enemy. What would hold them together once that enemy was gone?"
      ]},
      { title: "Two Very Different Systems", text: [
        "The United States was a democracy, where voters choose their leaders. It was also capitalist, which means people can own businesses and try to earn a profit. The Soviet Union was communist. Its government owned the factories, farms, and stores, and it promised that everyone would share the wealth.",
        "In real life, the Soviet Union was a dictatorship. Joseph Stalin ruled through fear, and people who disagreed with him could be sent to prison camps or killed. Only the Communist Party was allowed to hold power.",
        "The mistrust was old. In 1918, during a civil war in Russia, the United States and other countries had sent troops there, and the Soviets never forgot it. Americans remembered that Stalin had made a deal with Hitler in 1939."
      ]},
      { title: "A Country in Ruins", text: [
        "To understand Stalin's next moves, look at what the war did to his country. About 27 million Soviet people died, more than from any other nation. The United States lost about 400,000. Thousands of Soviet towns and villages were destroyed.",
        "Germany had also invaded Russia in World War I. Both times, armies had come from the west. Stalin wanted a buffer zone, a row of countries between Germany and the Soviet Union that would do what he said. To him, that meant safety. To the people who lived in those countries, it meant losing their freedom."
      ]},
      { title: "The Promise at Yalta", text: [
        "In February 1945, Roosevelt, Churchill, and Stalin met at Yalta, a town on the Black Sea. They agreed to divide Germany into zones after the war. Stalin also promised that the freed countries of Eastern Europe, including Poland, would hold free elections.",
        "Poland mattered a great deal. Britain had gone to war in 1939 to protect it. But by the time of the meeting, the Soviet army already controlled most of Poland. Roosevelt and Churchill had Stalin's promise. Stalin had soldiers on the ground.",
        "That is an important lesson about agreements. A promise is only as strong as the reasons people have to keep it. If one side breaks its word, someone has to be willing and able to do something about it, and nobody wanted to start another war over Poland."
      ],
        image: { file: "yalta-big-three.webp", caption: "The Big Three at Yalta in February 1945. Seated from left to right: Winston Churchill, Franklin Roosevelt, and Joseph Stalin.",
          alt: "Color photo of Churchill, Roosevelt and Stalin seated side by side in a courtyard with military officers standing behind them", credit: "U.S. Army Signal Corps, National Archives" } },
      { title: "A Secret That Wasn't", text: [
        "Roosevelt died in April 1945, and Harry Truman became president. In July, Truman met Stalin at Potsdam, near Berlin. Just before the meeting began, American scientists tested the first atomic bomb in the New Mexico desert.",
        "On July 24, Truman walked over to Stalin and told him that the United States had a new weapon of unusual power. He did not say it was an atomic bomb. Stalin seemed hardly interested, and Truman thought he had not understood.",
        "Stalin understood very well. Soviet spies, including a scientist named Klaus Fuchs, had been sending him secrets from inside the American bomb project. Stalin now knew two things: the bomb worked, and his ally had not told him the whole truth."
      ]},
      { title: "In the Shadow of the Bomb", text: [
        "In August 1945, atomic bombs destroyed much of Hiroshima and Nagasaki, and the war ended. Part I of this series told that story. Now look at it from Moscow. One country had a weapon that could wipe out a city, and that country was not yours.",
        "Stalin ordered his scientists to build a Soviet bomb as fast as they could. American leaders had hoped the bomb would make him more careful. Instead, it made him more suspicious. The Americans, for their part, had no plans to share the secret, and learning about Soviet spies made them suspicious too."
      ]},
      { title: "Asia Splits Too", text: [
        "The trouble was not only in Europe. When Japan surrendered, Soviet soldiers were in northern Korea and Americans soon arrived in the south. The two sides divided the country at a line on the map called the 38th parallel. It was supposed to be temporary. Korea is still divided today.",
        "The United States ran Japan until 1952. Japan got a new constitution, women won the right to vote, and an enemy slowly became a close friend. In China, a civil war between the government and communists led by Mao Zedong started up again. In 1949, the communists won, and Americans feared that communism was spreading across the world."
      ],
        map: { file: "korea-1945.svg", caption: "Korea was divided at the 38th parallel in 1945.",
          alt: "Map of Korea split at the 38th parallel, with the Soviet zone in the north and the American zone in the south" } },
      { title: "The Plan to Give Up the Bomb", text: [
        "In 1946, there was a chance to stop the race before it started. The United States offered a plan at the United Nations, a new group where countries could work out problems. An international agency would control atomic energy and inspect every country. Once that system was working, America would give up its bombs.",
        "The Soviets said no. They wanted America to destroy its bombs first, and they did not want inspectors in their country. Each side was asking the other to trust it first, and neither one would. The plan failed.",
        "This kind of problem is called an arms race. If your rival has a powerful weapon, you feel unsafe until you have one too. Then your rival feels unsafe and builds a bigger one. Both sides spend more and more, and neither side ends up feeling safer."
      ]},
      { title: "The Iron Curtain", text: [
        "Meanwhile, Stalin broke his promise. In one Eastern European country after another, communists backed by the Soviet army took control. They arrested rivals, shut down newspapers, and cheated in elections. Poland finally voted in January 1947, but the election was rigged, which means the result was fixed ahead of time.",
        "In March 1946, Winston Churchill gave a famous speech in Fulton, Missouri. He warned that \"an iron curtain\" had come down across Europe. It was not a real curtain. He meant a line dividing the free countries of the West from the Soviet controlled countries of the East. Stalin was furious and compared Churchill to Hitler."
      ],
        map: { file: "iron-curtain.svg", caption: "Europe in 1949. The thick line shows the Iron Curtain.",
          alt: "Map of Europe showing the Soviet Union, the countries Stalin controlled, Yugoslavia, and the Iron Curtain dividing them from the West" } },
      { title: "Drawing a Line", text: [
        "An American diplomat in Moscow named George Kennan sent Washington a very long telegram in 1946. He said the Soviet government would keep pushing outward wherever it found weakness, but would often back off when it met strength. His idea became known as containment: don't attack communism where it already rules, but stop it from spreading.",
        "In March 1947, President Truman asked Congress for 400 million dollars to help Greece and Turkey resist communist pressure. He said America should support free peoples everywhere. This promise was called the Truman Doctrine, and it guided the country for decades.",
        "Not everyone agreed with it. Some Americans worried that the country was promising to step into fights all over the world, and that it might end up helping bad governments just because they were against communism. That argument would come back again and again during the Cold War."
      ]},
      { title: "Fighting Hunger with Money", text: [
        "Much of Europe was still hungry, cold, and broke. Secretary of State George Marshall believed that desperate people might turn to dictators, just as many Germans had in the 1930s. So the United States gave about 13 billion dollars to help 16 countries rebuild. It was called the Marshall Plan.",
        "The plan was generous, and it was also smart. Healthy countries could buy American goods and were less likely to turn communist. The Soviet Union was invited to join, but Stalin refused, and he made the countries he controlled refuse too. He saw the plan as a trick to buy friends."
      ]},
      { title: "Why Was It Cold?", text: [
        "By 1948, Europe was split in two. People called the struggle the Cold War because the United States and the Soviet Union never officially fought each other directly. They competed with money, spies, science, and threats, and they took sides in other countries' wars.",
        "Historians still debate who was most to blame. Some point to Stalin, who crushed freedom in Eastern Europe. Others say each side was frightened and mistook the other's fear for a plan to attack. Both ideas can be partly true. What we know for sure is that the next test came quickly, in a hungry city called Berlin, and that candy had something to do with it."
      ]}
    ],
    closing: "The Allies won the war together, but broken promises, old fears, and a terrible new weapon turned partners into rivals, and the whole world would live with that rivalry for more than 40 years.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Look at the map of Europe. Which country was communist but not controlled by Stalin?", ref: "The Iron Curtain",
          choices: ["Yugoslavia", "Poland", "Greece", "Hungary"] },
        { q: "Which example best fits a communist system like the Soviet Union's?", ref: "Two Very Different Systems",
          choices: ["The government owns the town's bakery", "A family opens its own bakery for profit", "Two bakeries compete for customers", "Voters choose which bakery is best"] },
        { q: "How did the war's damage shape what Stalin wanted afterward?", ref: "A Country in Ruins",
          choices: ["He wanted a buffer against another invasion", "He wanted to give up his army for good", "He wanted Germany to become stronger", "He wanted to move his people to Poland"] },
        { q: "The same buffer zone looked different depending on who you were. How?", ref: "A Country in Ruins",
          choices: ["Safety to Stalin, lost freedom to people living there", "Lost freedom to Stalin, safety to people living there", "A gift to Germany, a punishment to the Soviet Union", "A trade route to Stalin, a vacation spot to Americans"] },
        { q: "Why was Stalin in a stronger position than Roosevelt and Churchill at Yalta when it came to Poland?", ref: "The Promise at Yalta",
          choices: ["His army already controlled most of it", "He had already built an atomic bomb", "He had been elected leader of Poland", "He had more ships in the Black Sea"] },
        { q: "Why did Stalin seem hardly interested when Truman mentioned a new weapon?", ref: "A Secret That Wasn't",
          choices: ["His spies had already told him about it", "He did not believe such a weapon could work", "He had not heard what Truman said", "He had already tested a bomb of his own"] },
        { q: "How did the American bomb change the way Stalin acted?", ref: "In the Shadow of the Bomb",
          choices: ["It made him more suspicious, not more careful", "It made him more careful and more friendly", "It convinced him to give up on building weapons", "It convinced him to move his army out of Europe"] },
        { q: "How were Korea and Germany alike after the war?", ref: "Asia Splits Too",
          choices: ["Both were divided between the rival sides", "Both were ruled by the emperor of Japan", "Both had won the war and gained new land", "Both had built atomic bombs of their own"] },
        { q: "What was the main reason the 1946 plan to control atomic bombs failed?", ref: "The Plan to Give Up the Bomb",
          choices: ["Neither side would trust the other first", "Neither side knew how the bombs worked", "The United Nations had closed down", "All of the bombs had already been destroyed"] },
        { q: "How did Poland's 1947 election break the promise Stalin made at Yalta?", ref: "The Iron Curtain",
          choices: ["It was rigged instead of free", "It was held in Germany instead of Poland", "It let too many people vote", "It was won by Winston Churchill"] },
        { q: "What did Churchill mean by an iron curtain?", ref: "The Iron Curtain",
          choices: ["A line dividing free and Soviet controlled Europe", "A metal wall built around the city of Moscow", "A secret weapon hidden in Eastern Europe", "A theater where the Allies held meetings"] },
        { q: "Which action is the best example of containment?", ref: "Drawing a Line",
          choices: ["Helping Greece resist a communist takeover", "Invading Moscow to end communism there", "Ignoring communism wherever it spreads", "Joining the Soviet Union's government"] },
        { q: "Why did George Marshall think feeding and rebuilding Europe would help stop communism?", ref: "Fighting Hunger with Money",
          choices: ["Desperate people might turn to dictators", "Hungry people cannot read newspapers", "Communists were not allowed to eat bread", "Rebuilt cities would be easier to bomb"] },
        { q: "Which list puts these events in the right order?", ref: "Drawing a Line",
          choices: ["Yalta meeting, Hiroshima, Iron Curtain speech, Truman Doctrine", "Hiroshima, Truman Doctrine, Yalta meeting, Iron Curtain speech", "Iron Curtain speech, Yalta meeting, Truman Doctrine, Hiroshima", "Truman Doctrine, Iron Curtain speech, Hiroshima, Yalta meeting"] },
        { q: "Why is this struggle called a cold war?", ref: "Why Was It Cold?",
          choices: ["The two rivals never officially fought each other directly", "Most of its battles were fought in the snow", "It began during the coldest winter in history", "Both countries stopped speaking for 40 years"] }
      ],
      think: "In 1946, each side wanted the other to go first in giving up the bomb. If you were in charge of the talks, what would you suggest to help two rivals trust each other?"
    }
  },
  {
    id: "cold-war-part-3",
    title: "The Cold War, Part III: The Candy Bomber",
    voice: "plain",
    intro: "In 1948, Joseph Stalin tried to win a city by cutting off its food. The answer came from the sky, one airplane after another, and a farm boy from Utah added something nobody had ordered: chocolate. This is Part III of a ten part series about the Cold War.",
    sections: [
      { title: "An Island on Land", text: [
        "After World War II, the winners split Germany into four zones. The Soviet Union controlled the east. The United States, Britain, and France each controlled part of the west. Berlin, the capital, was split into four parts too.",
        "But there was a catch. Berlin sat deep inside the Soviet zone, about 100 miles from the western zones. That made West Berlin like an island, except that it was surrounded by Soviet soldiers instead of water. More than 2 million people lived there, and almost everything they ate or burned for heat had to be brought in from far away."
      ]},
      { title: "A Fight About Money", text: [
        "Germany's old money had become almost worthless. People traded cigarettes and chocolate instead of cash. In June 1948, the Western countries introduced a new kind of money, called the Deutsche Mark, to help their part of Germany recover.",
        "Stalin was angry. Germany had invaded his country twice in 30 years, and he wanted it to stay weak. The West had learned a different lesson. They remembered how a poor, bitter Germany had turned to Hitler after World War I, and they wanted it to be healthy and democratic."
      ]},
      { title: "The Roads Close", text: [
        "On June 24, 1948, the Soviets shut the roads, railroads, and canals into West Berlin. This is called a blockade, which means cutting a place off so supplies can't get in. The city had enough food for only about a month.",
        "Stalin hoped the Western countries would have to choose: drop their plans for Germany, or leave Berlin. He did not have to fire a shot. Hunger would do the work for him.",
        "The Soviets offered West Berliners food if they would sign up for it in the Soviet part of the city. Most said no. They knew it was a way of pulling them under Stalin's control, and they chose to wait and see whether the West would come through."
      ]},
      { title: "Three Bad Choices", text: [
        "President Truman's advisers saw a few choices, and none looked good. They could leave, but then 2 million people would fall under Stalin's control, and other countries might stop trusting America. They could send army trucks and tanks down the closed road, but if the Soviets fired on them, World War III might begin.",
        "Or they could try to feed the city by air. Before the blockade, the Soviets had agreed in writing to three air corridors, which are like highways in the sky. To stop the planes, Stalin would have to shoot them down, and then he would be the one starting a war. Many experts thought feeding a huge city by airplane was impossible. Truman decided to try, and he made it clear that America was staying."
      ],
        map: { file: "berlin-1948.svg", caption: "Germany in 1948. West Berlin was deep inside the Soviet zone.",
          alt: "Map of Germany in four zones, with West Berlin inside the Soviet zone and air corridors from Hamburg, Hannover and Frankfurt" } },
      { title: "The Shadow of the Bomb", text: [
        "Truman also sent B-29 bombers to Britain, close enough to reach the Soviet Union. The B-29 was the kind of airplane that had dropped the atomic bombs on Japan. In fact, these planes carried no atomic bombs, but the world was left to wonder.",
        "This was a new way of using the bomb. Nobody dropped it. It was a silent warning in the background. Trying to stop an enemy by making them afraid of what might happen is called deterrence, and it would shape the whole Cold War."
      ]},
      { title: "A Bridge in the Sky", text: [
        "The first flights, on June 26, carried only 80 tons of supplies. The city needed thousands of tons every day. So the Americans and British built a system that ran like a conveyor belt. Planes flew in at different heights, landed minutes apart, unloaded, and took off again, all day and all night.",
        "Most of the weight wasn't food at all. It was coal, for heat and electricity. The planes also carried flour, dried potatoes, powdered milk, and medicine. Pilots who missed a landing were not allowed to circle and try again. They had to fly all the way back so they wouldn't hold up the line.",
        "The planes needed more places to land, so the people of Berlin helped build a whole new airport called Tegel. Thousands of workers, about half of them women, dug and hauled broken bricks from bombed buildings to make the runway. They finished in about three months."
      ]},
      { title: "Two Sticks of Gum", text: [
        "One of those pilots was Gail Halvorsen. He was born in Salt Lake City and grew up partly on a small farm in Garland, Utah, where he watched airplanes pass overhead and dreamed of flying one.",
        "In July 1948, he stopped to talk with about 30 children standing behind a barbed wire fence at Berlin's Tempelhof airport. They had almost nothing, but not one of them begged for candy. That surprised him. He had only two sticks of gum. He broke them in half and passed them through the fence. The children who got none asked just to smell the wrapper.",
        "Halvorsen made them a promise. If they would share, he would drop candy from his plane the next day. They asked how they would know which plane was his. He said he would wiggle his wings."
      ]},
      { title: "Uncle Wiggly Wings", text: [
        "That night, he and his crew gathered their own candy, which was limited because of rationing. He tied it to three little parachutes made from handkerchiefs so it wouldn't hurt anyone. The next day, he wiggled the wings, and down it came.",
        "He kept doing it, and the crowds grew. Letters arrived addressed to Uncle Wiggly Wings. There was one problem. He had never asked permission. When a newspaper told the story, his commander was not pleased to be the last to know. But the general in charge of the airlift loved the idea and told him to keep going."
      ]},
      { title: "Little Vittles", text: [
        "The airlift was nicknamed Operation Vittles, an old word for food. The candy drops became Operation Little Vittles. American children and candy companies sent sweets, and volunteers made parachutes. By the end, pilots had dropped about 23 tons of candy.",
        "One girl, Mercedes, wrote that the planes were scaring her chickens. She told him to look for the white chickens and drop candy there. He never could find them, so he mailed her candy and a letter instead. More than 20 years later, Halvorsen came back to run Tempelhof airport and was invited to dinner by a Berlin family. The woman showed him an old letter. It was his own. She was Mercedes."
      ]},
      { title: "Why Candy Mattered", text: [
        "Candy did not keep the city alive. Coal and flour did that. But three years earlier, American planes had dropped bombs on Berlin. Some of the children at the fence had lived through those raids. Now the same kind of sound in the sky meant help.",
        "It changed how people felt on both sides. Germans began to see Americans as friends, and Americans began to see Germans as people instead of enemies. A leader can sign an agreement, but trust is built by what people do."
      ],
        image: { file: "berlin-airlift-children.webp", caption: "Children in Berlin watch an American plane come in to land in 1948.",
          alt: "Black and white photo of a crowd of children standing on a pile of rubble, watching a large propeller plane fly low overhead", credit: "Henry Ries, U.S. Air Force" } },
      { title: "The Easter Parade", text: [
        "Winter was hard. Homes were cold, and the electricity worked for only a few hours a day. Still, most West Berliners refused to give in. The planes kept coming, even through fog.",
        "Then came a show of strength. In 24 hours over Easter in April 1949, planes made 1,383 flights and delivered nearly 13,000 tons of supplies. That is about one flight every minute. The message to Stalin was clear: we can do this for as long as it takes."
      ]},
      { title: "Stalin Backs Down", text: [
        "On May 12, 1949, the Soviets reopened the roads. The blockade had failed. In all, the airlift made about 277,000 flights and carried about 2.3 million tons of supplies.",
        "It was not free. About 100 people died in crashes and accidents, including American and British airmen and German workers. Many of the airmen had fought against Germany only a few years before.",
        "Why would someone risk his life for people who had been his enemies? Halvorsen had wondered about that himself. Meeting the children answered it for him. They told him they could get by with little food for a while, but if they lost their freedom, they might never get it back."
      ]},
      { title: "Two Germanys, Two Teams", text: [
        "The crisis hardened the split. In April 1949, the United States, Canada, and ten European countries formed NATO. They promised that an attack on one would be treated as an attack on all. In the same year, Germany became two countries, democratic West Germany and communist East Germany.",
        "The West had won without fighting. But America's biggest advantage was about to vanish. On August 29, 1949, deep in the grasslands of Kazakhstan, the Soviets tested an atomic bomb of their own. Now both sides had one."
      ]}
    ],
    closing: "The Berlin Airlift showed that patience, planning, and two sticks of gum could do what an army could not, but the next chapter of the Cold War would be about much bigger bombs.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Look at the map. Why couldn't trucks just drive around the blockade?", ref: "Three Bad Choices",
          choices: ["The Soviet zone surrounded Berlin on every side", "The French zone had closed all of its roads", "The roads from Poland were under the sea", "The American zone was too far from Frankfurt"] },
        { q: "Stalin and the West learned different lessons from history about Germany. What were they?", ref: "A Fight About Money",
          choices: ["Stalin wanted it weak, the West wanted it healthy", "Stalin wanted it healthy, the West wanted it weak", "Stalin wanted it to rejoin France, the West said no", "Stalin wanted it to have an army, the West said no"] },
        { q: "How was the blockade supposed to work without any shooting?", ref: "The Roads Close",
          choices: ["Hunger would force the West to give in", "Spies would steal the city's new money", "Loud planes would keep people awake", "Soldiers would trick people into moving"] },
        { q: "Why was sending tanks down the closed road so risky?", ref: "Three Bad Choices",
          choices: ["It could have started World War III", "The tanks were too wide for the road", "The people of Berlin did not want food", "America had no tanks left in Europe"] },
        { q: "Why did using airplanes put Stalin in a difficult spot?", ref: "Three Bad Choices",
          choices: ["He would have to start the shooting to stop them", "He had promised to pay for all of the fuel", "He had no way of knowing planes were coming", "He needed the planes to feed his own army"] },
        { q: "Which of these is the best example of deterrence?", ref: "The Shadow of the Bomb",
          choices: ["A guard dog sign that keeps burglars away", "A fire truck that puts out a kitchen fire", "A friend who shares half of a sandwich", "A runner who trains hard and wins a race"] },
        { q: "What made up most of the weight the planes carried?", ref: "A Bridge in the Sky",
          choices: ["Coal", "Candy", "Medicine", "Potatoes"] },
        { q: "Why did pilots who missed a landing have to fly all the way back?", ref: "A Bridge in the Sky",
          choices: ["Circling would have held up the planes behind them", "Their planes could only carry enough fuel for one try", "They were being punished for making a mistake", "The airport closed after every single landing"] },
        { q: "What surprised Halvorsen about the children at the fence?", ref: "Two Sticks of Gum",
          choices: ["They did not beg for candy", "They did not like chewing gum", "They already knew his name", "They were afraid of airplanes"] },
        { q: "Look at the picture. What clue shows that the children were not afraid of the plane?", ref: "Why Candy Mattered",
          choices: ["Some are waving at it as it flies over", "They are all hiding behind the houses", "They are running away down the hill", "They are covering their ears and eyes"] },
        { q: "Why was Halvorsen's commander upset with him at first?", ref: "Uncle Wiggly Wings",
          choices: ["He had dropped candy without permission", "He had given away the airlift's flour", "He had landed at the wrong airport", "He had refused to fly in the fog"] },
        { q: "The article says candy did not keep the city alive. So why did it matter?", ref: "Why Candy Mattered",
          choices: ["It helped former enemies trust each other", "It cost less than any other kind of food", "It was the only thing the Soviets allowed", "It made the planes lighter and faster"] },
        { q: "What was the Easter Parade meant to prove to Stalin?", ref: "The Easter Parade",
          choices: ["The airlift could go on as long as needed", "The West had more soldiers than he did", "The people of Berlin had plenty of candy", "The planes could reach Moscow in a day"] },
        { q: "Which list puts these events in the right order?", ref: "Two Germanys, Two Teams",
          choices: ["Blockade begins, NATO forms, blockade ends, Soviet bomb test", "NATO forms, blockade begins, Soviet bomb test, blockade ends", "Soviet bomb test, blockade begins, blockade ends, NATO forms", "Blockade begins, blockade ends, Soviet bomb test, NATO forms"] },
        { q: "How would NATO make an enemy think twice about attacking a small member country?", ref: "Two Germanys, Two Teams",
          choices: ["All the members would treat it as an attack on them", "The small country would be given all of Germany's money", "The members would move everyone to another country", "The enemy would have to ask NATO's permission first"] }
      ],
      think: "Gail Halvorsen had only two sticks of gum, but he used them to start something big. What small thing could a person do today that might grow into something bigger, and how would it spread?"
    }
  },
  {
    id: "cold-war-part-4",
    title: "The Cold War, Part IV: The Arms Race",
    voice: "plain",
    intro: "In 1949, the Soviet Union tested its own atomic bomb, and a dangerous contest began. Each side built bigger weapons because it was afraid of the other. This is Part IV of a ten part series about the Cold War, and some of its most important scenes happened right here in Utah.",
    sections: [
      { title: "The Secret Stealers", text: [
        "American leaders had expected the Soviets to need many more years to build a bomb. They did it in four. The Soviets had brilliant scientists of their own, but they also had help from spies.",
        "In January 1950, a scientist named Klaus Fuchs confessed that he had passed bomb secrets to the Soviets. The search for others led to an American couple, Julius and Ethel Rosenberg. They were found guilty and put to death in 1953. Historians now agree that Julius was a spy, but many think Ethel's punishment was unfair.",
        "Fear of spies spread. Senator Joseph McCarthy claimed that communists were hiding everywhere in the government, usually without proof. Many innocent people lost their jobs because someone accused them. It was a time when being accused could be enough to ruin a life."
      ]},
      { title: "A Much Bigger Bomb", text: [
        "The first atomic bombs split atoms apart. That is called fission. Scientists knew that squeezing tiny atoms together, called fusion, could release even more energy. Fusion is what makes the Sun shine.",
        "On November 1, 1952, the United States tested the first hydrogen bomb on a small island in the Pacific Ocean. It was about 700 times as powerful as the Hiroshima bomb, and the island disappeared. The Soviets soon had hydrogen bombs too. In 1961, they tested the largest bomb ever, more than 3,000 times as powerful as Hiroshima's.",
        "Not every scientist wanted this. Robert Oppenheimer, who had led the work on the first atomic bomb, argued against building the hydrogen bomb. He thought it was too destructive to have any good use. Others answered that the Soviets would build one anyway. Later, the government took away Oppenheimer's permission to see its secrets."
      ]},
      { title: "A Hot War in Korea", text: [
        "Remember the line across Korea? In June 1950, communist North Korea sent its army over it and invaded the South. The United States and other countries fought to defend South Korea. China joined the war to help the North, and Soviet pilots secretly helped too.",
        "Some American leaders wanted to use atomic bombs. President Truman did not, partly because it might have started World War III. The fighting stopped in 1953 with the border close to where it began. Millions of people had died, and no peace treaty was ever signed."
      ]},
      { title: "Duck and Cover", text: [
        "At home, families worried about an attack. Some built fallout shelters and filled them with canned food. Schools held drills in which children crouched under their desks and covered their heads. A cartoon turtle named Bert taught them to \"duck and cover.\"",
        "Would a desk really help? Not close to an explosion. Farther away, it might protect a child from flying glass. The drills also gave people something to do, which can make fear easier to handle.",
        "The government wanted people to feel prepared instead of helpless. But some parents thought the drills scared children more than they protected them, and a few refused to take part."
      ]},
      { title: "Bombs in the Desert", text: [
        "Testing bombs in the Pacific was slow and expensive, so the government picked a place closer to home, the Nevada Test Site, about 65 miles from Las Vegas. From 1951 to 1962, it set off 100 nuclear explosions there above the ground.",
        "The explosions sucked up dirt and turned it into radioactive dust, called fallout, that drifted wherever the wind went. Tests were often held when the wind blew away from big cities like Las Vegas and Los Angeles. That meant it often blew toward small towns and ranches in Nevada, Arizona, and Utah.",
        "Many people did not know they should worry. Tourists in Las Vegas stayed up late to watch the flashes light the sky, and hotels held parties for them. Families in southern Utah sometimes drove to a hilltop before sunrise to see the show."
      ]},
      { title: "There Is No Danger", text: [
        "Early on May 19, 1953, a test named Harry went off, and the wind carried a heavy cloud of fallout over St. George, Utah. People were told to stay indoors for a while. They were also told there was no danger.",
        "That spring, ranchers near Cedar City lost more than 4,000 sheep and lambs that had been grazing downwind. Some had burns. The government told the ranchers that the tests were not to blame. Its own investigators had found signs that radiation might have played a part, but those reports were kept secret. The ranchers did not see them for more than 20 years.",
        "Why would leaders hide something like that? They believed the tests were needed to keep the country safe, and they were afraid people would demand that the tests stop. But people who might be in danger had a right to know. When the truth came out, many Utahns lost trust in their government."
      ],
        map: { file: "nevada-fallout.svg", caption: "Where the wind carried the heaviest fallout from one test in May 1953. Lighter fallout spread much farther.",
          alt: "Map of Nevada and Utah showing the Nevada Test Site and a shaded path of fallout drifting east over St. George and Cedar City" } },
      { title: "The Downwinders", text: [
        "The people who lived in the path of the fallout are called downwinders. Over the years, some of them got cancer, and families began to notice how many neighbors were sick. Cancer has many causes, so it is hard to prove what made any one person ill. But scientists agree that fallout raised the risk, especially for children who drank milk from cows that ate dusty grass.",
        "The downwinders spoke up for decades. In 1990, Congress passed a law that apologized and paid money to many of them. Scientists had also learned that fallout reached much farther than people thought, including Salt Lake City and the rest of northern Utah. In 2025, the law was changed to cover the whole state."
      ]},
      { title: "What About Today?", text: [
        "Here is the good news. The tests above the ground ended in 1962. Underground tests ended in 1992, and the United States has not set off a nuclear explosion since. No clouds of fallout blow over Utah anymore, in the north or the south.",
        "Most fallout loses its radioactivity quickly, some of it in days or weeks. Tiny traces of the slower kinds are still in soil all over the world, but they are far too small to worry about. You get much more radiation from natural things, like rocks in the ground and rays from outer space, and people have always lived with that. The downwinders' story is about the past, and it is safe to play outside."
      ]},
      { title: "Rockets from Utah", text: [
        "Utah had another part in the arms race. Near Promontory, not far from where the railroad was finished in 1869, a company called Thiokol built rocket motors. They powered the first stage of the Minuteman, a missile that could be launched in about a minute and reach the Soviet Union in about half an hour.",
        "Workers in northern Utah also put Minuteman missiles together at Hill Air Force Base. For many families, the arms race meant good jobs. The same contest that hurt one part of the state helped another part grow."
      ]},
      { title: "Too Terrible to Use", text: [
        "By the 1960s, each side had enough weapons to destroy the other, even after being attacked first. If one side fired, both would be ruined. This idea is called mutual assured destruction. Its initials spell MAD, and many people thought that was the perfect name.",
        "Did it work? The two countries never fought a nuclear war. Supporters say fear kept both sides careful. Critics say the world was also lucky, because there were accidents and false alarms that could have ended in disaster.",
        "One of those moments came in 1983. A Soviet officer named Stanislav Petrov saw a computer warn that American missiles were coming. He decided it was probably a mistake, and he was right. The computer had been fooled by sunlight on clouds. He stopped to think, and that may have saved millions of lives."
      ]},
      { title: "Teeth That Changed the World", text: [
        "Ordinary people helped slow the race. In St. Louis, scientists asked families to mail in children's baby teeth. Kids sent hundreds of thousands of them and got a button to wear. The teeth showed that a radioactive material from fallout was getting into children's bodies.",
        "Results like these worried parents and leaders. In 1963, the United States, the Soviet Union, and Britain signed a treaty that banned nuclear tests in the air, in space, and underwater. For the first time, the rivals had agreed to stop doing something dangerous."
      ]},
      { title: "The Numbers", text: [
        "At the highest point, in the 1980s, the world had about 70,000 nuclear weapons. Today there are about 12,000. That is still too many for most people's comfort, but it shows that a race can be run backward.",
        "Rockets, however, can carry more than bombs. While the arms race went on, some of the same scientists were looking up. In 1957, one small, beeping ball would change everything."
      ]}
    ],
    closing: "The arms race was driven by fear, but it was slowed by people who asked hard questions, told the truth, and sometimes mailed in a tooth.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why was Senator McCarthy's hunt for communists unfair to many people?", ref: "The Secret Stealers",
          choices: ["They were accused without proof", "They were forced to become spies", "They had confessed to a real crime", "They were not allowed to vote for him"] },
        { q: "What is the difference between fission and fusion?", ref: "A Much Bigger Bomb",
          choices: ["Fission splits atoms, fusion joins them", "Fission joins atoms, fusion splits them", "Fission is safe, fusion makes fallout", "Fission needs water, fusion needs air"] },
        { q: "Why is Korea called a hot war inside the Cold War?", ref: "A Hot War in Korea",
          choices: ["Armies really fought and many people died", "It was fought in a desert in the summer", "Atomic bombs were dropped on both sides", "The leaders argued loudly but never fought"] },
        { q: "What was one reason Truman did not use atomic bombs in Korea?", ref: "A Hot War in Korea",
          choices: ["It might have started World War III", "America had no atomic bombs left", "Korea was too far away for airplanes", "The Soviets had asked him to use them"] },
        { q: "When might ducking under a desk actually have helped?", ref: "Duck and Cover",
          choices: ["Far away, where glass might fly", "Very close to the explosion", "Days later, when fallout drifted", "Only if the desk was made of metal"] },
        { q: "Look at the map. Why did a test in Nevada affect St. George, Utah?", ref: "There Is No Danger",
          choices: ["The town was east of the site, where the wind was blowing", "The town was inside the test site's own fence", "The town was between the test site and California", "The town was closer to the test site than Las Vegas"] },
        { q: "Why did tests end up sending fallout toward small towns?", ref: "Bombs in the Desert",
          choices: ["They were held when wind blew away from big cities", "The small towns had asked to see the explosions", "The bombs were too small to reach the big cities", "Big cities had walls that kept the dust outside"] },
        { q: "What did the government do wrong after the sheep died?", ref: "There Is No Danger",
          choices: ["It hid evidence that radiation might be to blame", "It blamed the ranchers for setting off the bombs", "It moved the sheep closer to the test site", "It told everyone in Utah to leave their homes"] },
        { q: "Why is it hard to prove that fallout caused one person's cancer?", ref: "The Downwinders",
          choices: ["Cancer has many different causes", "Doctors in Utah kept no records", "Fallout never reached any people", "Nobody ever studied the fallout"] },
        { q: "Why is Utah not in danger from fallout today?", ref: "What About Today?",
          choices: ["The tests stopped, and what's left is a tiny trace", "The wind in Nevada never blows east anymore", "The fallout was swept up and buried in the ocean", "The mountains now block all of the radiation"] },
        { q: "How did the arms race affect Utah in two opposite ways?", ref: "Rockets from Utah",
          choices: ["Some people got sick, while others got good jobs", "Some people became spies, while others caught them", "The north was bombed, while the south was protected", "The railroad closed, while the airport grew larger"] },
        { q: "Which sentence best explains mutual assured destruction?", ref: "Too Terrible to Use",
          choices: ["If either side attacks, both will be destroyed", "If either side attacks, the bigger army will win", "Both sides promise to destroy all their weapons", "Both sides take turns testing their weapons"] },
        { q: "What do critics say about the idea that MAD kept the world safe?", ref: "Too Terrible to Use",
          choices: ["The world was also lucky", "The weapons were not real", "Neither side was ever afraid", "There were too few missiles"] },
        { q: "How did baby teeth help lead to a treaty?", ref: "Teeth That Changed the World",
          choices: ["They proved fallout was getting into children", "They were sold to pay for the peace talks", "They were used to build safer kinds of bombs", "They showed which children had been at the tests"] },
        { q: "What does the change from about 70,000 weapons to about 12,000 show?", ref: "The Numbers",
          choices: ["Countries can choose to reduce their weapons", "Weapons disappear by themselves over time", "Only one country still has nuclear weapons", "The arms race is faster now than ever before"] }
      ],
      think: "The government told people in southern Utah that there was no danger, and that wasn't true. If you had been in charge in 1953, what would you have told them, and what would you have done?"
    }
  },
  {
    id: "cold-war-part-5",
    title: "The Cold War, Part V: Sputnik",
    voice: "plain",
    intro: "On an October night in 1957, a shiny metal ball the size of a beach ball flew over America, and all it did was beep. That beep frightened a superpower, changed what kids learned in school, and started a race to the Moon. This is Part V of a ten part series about the Cold War.",
    sections: [
      { title: "Beep, Beep, Beep", text: [
        "On October 4, 1957, the Soviet Union launched Sputnik 1, the first artificial satellite. A satellite is anything that orbits, or circles, a planet. The Moon is a natural one. Sputnik was the first one ever made by people. Its name means traveling companion in Russian.",
        "It raced around the Earth about once every 96 minutes. People with home radio sets, including kids, could tune in and hear it: beep, beep, beep. Others stood in their yards before sunrise, looking for a moving point of light. Most of them were really seeing the big rocket stage that had carried Sputnik up and was following it around the world."
      ]},
      { title: "What It Looked Like", text: [
        "Sputnik was simple. It was a polished metal ball, 23 inches wide, with four long antennas swept back like a cat's whiskers. It weighed 184 pounds, mostly because of its heavy batteries. It carried no camera and no weapon.",
        "The Soviets had planned to launch a much bigger satellite full of science instruments, but it wasn't ready. They were afraid the Americans would beat them, so they quickly built a simple one instead. Its designer wanted it shiny, so that people on the ground would have a better chance of spotting it."
      ],
        image: { file: "sputnik-1.svg", caption: "Sputnik 1, drawn to scale. The basketball shows how big it was.",
          alt: "Drawing of Sputnik 1, a shiny metal ball 23 inches wide with four long antennas pointing back, next to a basketball at the same scale" } },
      { title: "How Do You Stay Up There?", text: [
        "A satellite is not floating, and it has not escaped gravity. It is falling. Imagine throwing a ball. It curves down and lands. Throw it harder and it lands farther away. Now imagine throwing it so hard, about 17,500 miles per hour, that as it falls, the round Earth curves away beneath it just as fast. The ball keeps falling and never lands. That is an orbit.",
        "Sputnik's orbit wasn't perfect. At its lowest point, it brushed against the very top of the air, which slowed it down a little each time. After three weeks, its batteries died. After three months, it dropped too low and burned up like a shooting star."
      ]},
      { title: "Why a Ball Was Scary", text: [
        "The ball was not the scary part. The rocket was. The Soviets had launched Sputnik with the R-7, a rocket built to carry a hydrogen bomb to another continent.",
        "Think back to the arms race. Until then, the oceans had helped keep America safe, because bombers took many hours to arrive and could be shot down. A missile would take about half an hour, and nothing could stop it. If the Soviets could put a ball over Ohio, they could put a bomb there too.",
        "President Eisenhower tried to calm people down. He knew from secret spy planes that the Soviets had fewer missiles than they bragged about. But he couldn't explain how he knew without giving away the secret, so many Americans thought he simply didn't understand the danger."
      ]},
      { title: "The Secret Chief Designer", text: [
        "The man behind Sputnik was Sergei Korolev. In 1938, Stalin's police had arrested him for crimes he did not commit. He was beaten and sent to a prison camp, where he nearly died. He was released during the war because the country needed rocket engineers.",
        "Korolev went on to lead the Soviet space program, but his name was a state secret. Newspapers called him only the Chief Designer. When the world asked who deserved the credit for Sputnik, the Soviet government wouldn't say. Most people did not learn his name until after he died in 1966."
      ]},
      { title: "America's Rocket Man", text: [
        "America's most famous rocket builder had a dark past too. Wernher von Braun had designed the V-2 missile for Nazi Germany. Germany fired thousands of V-2s at cities like London. They were built by prisoners from a concentration camp, and as many as 20,000 of those prisoners died. Von Braun belonged to the Nazi party, and he knew how the prisoners were treated.",
        "After the war, the United States secretly brought him and many other German scientists to America. Leaders wanted their knowledge, and they did not want the Soviets to have it. Von Braun later helped send Americans to the Moon. People still argue about whether his work for America makes up for what he was part of before.",
        "He and Korolev were rivals for years, but they never met. Von Braun did not even know the name of the man who kept beating him."
      ]},
      { title: "Laika", text: [
        "Just a month after Sputnik, the Soviets launched Sputnik 2 with a passenger. Laika was a small stray dog from the streets of Moscow. The scientists picked her because she was calm and tough. On November 3, 1957, she became the first animal to orbit the Earth.",
        "This part is sad. Nobody had yet figured out how to bring a spacecraft back, so everyone on the project knew she would not come home. The Soviets told the world that she had lived for about a week. In 2002, a Russian scientist revealed that the cabin had overheated and she had died within hours.",
        "Laika showed that a living thing could survive a launch and live in orbit, which helped make human space flight possible. But years later, one of the scientists who trained her said he was sorry. He said they had not learned enough to make up for her death. Today there is a statue of her in Moscow, standing proudly on top of a rocket."
      ],
        image: { file: "laika-stamp-1957.webp", caption: "Romania put Laika on a stamp in December 1957. The words say \"Laika, first traveler in the cosmos.\"",
          alt: "Blue and brown postage stamp showing a dog with folded ears next to a spacecraft", credit: "Romanian Post, 1957" } },
      { title: "Flopnik", text: [
        "America hurried to catch up. On December 6, 1957, with television cameras rolling, it tried to launch its own satellite on a rocket called Vanguard. The rocket rose about four feet, fell back, and exploded in a giant ball of fire. The little satellite was thrown clear and lay on the ground, still beeping.",
        "Newspapers had a wonderful time. They called it Flopnik, Kaputnik, and Stayputnik. It was embarrassing, but there was a difference worth noticing. America failed in front of everyone. The Soviets kept their failures secret, so the world saw only their successes."
      ]},
      { title: "Explorer Finds Something New", text: [
        "On January 31, 1958, America finally did it. Von Braun's team launched Explorer 1. It was much smaller than Sputnik 2, but it carried a real science experiment built by a professor named James Van Allen.",
        "His instrument made the first great discovery of the space age. The Earth is surrounded by huge belts of radiation, trapped by our planet's magnetic field. They are called the Van Allen belts. America had come in second, but it had learned something no one knew."
      ],
        image: { file: "explorer-1-team.webp", caption: "The Explorer 1 team holds up a model of the satellite. From left to right: William Pickering, James Van Allen, and Wernher von Braun.",
          alt: "Black and white photo of three smiling men in suits holding a long, thin model satellite above their heads in front of reporters", credit: "NASA" } },
      { title: "Back to School", text: [
        "Many Americans asked how the Soviets had gotten ahead, and some blamed the schools. In 1958, Congress passed a law that spent about a billion dollars on education, especially math, science, and foreign languages. It helped many students pay for college. Science classes got new labs and new textbooks.",
        "That same year, the government created a new agency called NASA to explore space. President Eisenhower made an important choice. NASA would be run by civilians, not the military, and it would share what it learned with the world.",
        "People still use the words \"Sputnik moment\" today. It means a surprise that makes a country realize it has fallen behind and needs to work harder."
      ]},
      { title: "The First Person in Space", text: [
        "The Soviets were not finished. On April 12, 1961, a 27 year old pilot named Yuri Gagarin became the first human in space. He circled the Earth once in 108 minutes.",
        "He came down by parachute in a farm field, wearing an orange suit and a white helmet. A farm worker named Anna and her little granddaughter stared at him in shock. She asked if he had come from outer space. As a matter of fact, he had.",
        "There was one detail the Soviets left out. The rules for flight records said a pilot had to land inside his craft, and Gagarin had jumped out with a parachute, as planned. The Soviets hid that fact for ten years."
      ],
        image: { file: "yuri-gagarin-1961.webp", caption: "Yuri Gagarin on a visit to Finland in July 1961, three months after his flight.",
          alt: "Black and white photo of a smiling young man in a Soviet air force uniform with medals", credit: "Arto Jousi, Finnish Museum of Photography" } },
      { title: "A Bold Promise", text: [
        "The Soviets now had the first satellite, the first animal in orbit, and the first person in space. On May 5, 1961, Alan Shepard became the first American in space, but his flight lasted only 15 minutes and did not go into orbit.",
        "The new president, John F. Kennedy, wanted a race that America could win. On May 25, he asked Congress to commit to landing a person on the Moon and bringing him home safely before the 1960s ended. At that moment, America had a total of 15 minutes of experience in human space flight. But before anyone reached the Moon, the Cold War would come terrifyingly close to turning hot."
      ]}
    ],
    closing: "Sputnik was only a metal ball that beeped, but it proved that the sky was no longer the limit, and it left both sides wondering who would own the future.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why is the Moon a satellite too?", ref: "Beep, Beep, Beep",
          choices: ["It orbits a planet", "It sends radio signals", "It was made by people", "It has its own light"] },
        { q: "Look at the picture of Sputnik. How did Sputnik's antennas compare with its body?", ref: "What It Looked Like",
          choices: ["They were several times longer than the ball was wide", "They were about half as long as the ball was wide", "They were exactly as long as the ball was wide", "They were shorter than a basketball is wide"] },
        { q: "Why did the Soviets launch a simple satellite instead of the big one they had planned?", ref: "What It Looked Like",
          choices: ["They were afraid America would launch first", "They had run out of money for instruments", "They wanted to hide it from everyone below", "They thought the big one looked too scary"] },
        { q: "Why doesn't a satellite in orbit hit the ground?", ref: "How Do You Stay Up There?",
          choices: ["The Earth curves away as fast as it falls", "There is no gravity at all up in space", "Its engine keeps pushing it upward all day", "The air underneath holds it up like a wing"] },
        { q: "What finally brought Sputnik down?", ref: "How Do You Stay Up There?",
          choices: ["The top of the air slowed it little by little", "An American missile hit it over the ocean", "The Soviets steered it back to their base", "It bumped into the rocket that launched it"] },
        { q: "What really worried American leaders about Sputnik?", ref: "Why a Ball Was Scary",
          choices: ["The same rocket could carry a bomb to America", "The satellite had a camera to spy on homes", "The beeping was ruining their radio programs", "The ball might fall on a city and explode"] },
        { q: "Why did most people not know who built Sputnik?", ref: "The Secret Chief Designer",
          choices: ["The government kept Korolev's name a secret", "Korolev never told his team what to build", "Korolev had moved away to the United States", "The newspapers had printed the wrong name"] },
        { q: "Why do people still argue about Wernher von Braun?", ref: "America's Rocket Man",
          choices: ["He helped America, but he had built Nazi weapons with prisoners", "He helped the Soviets, but he had promised to work for America", "He built good rockets, but he refused to share any of his ideas", "He was famous, but he had never really built a rocket himself"] },
        { q: "What did the Soviets hide about Laika's flight?", ref: "Laika",
          choices: ["How soon she had died", "What her name had been", "That she was a real dog", "That she had been launched"] },
        { q: "Why might a scientist regret sending Laika even though the flight helped space travel?", ref: "Laika",
          choices: ["What they learned may not have been worth her life", "She had not been trained to steer the spacecraft", "The flight had cost more than sending a person", "Another country had already done the same thing"] },
        { q: "Why did Soviet space flight look more perfect than it was?", ref: "Flopnik",
          choices: ["The Soviets kept their failures secret", "The Soviets never had any failures", "America launched all of its rockets at night", "Newspapers were not allowed to print jokes"] },
        { q: "How was Explorer 1 a success even though it came after Sputnik?", ref: "Explorer Finds Something New",
          choices: ["It made a new discovery about the Earth", "It was the largest satellite ever launched", "It carried the first dog home safely", "It flew all the way around the Moon"] },
        { q: "How did Sputnik change American schools?", ref: "Back to School",
          choices: ["More money went to math, science, and languages", "Schools closed so students could build rockets", "Students were taught only in Russian for a year", "Science was replaced with radio classes"] },
        { q: "Which list puts these space firsts in the right order?", ref: "A Bold Promise",
          choices: ["Sputnik 1, Laika, Explorer 1, Gagarin", "Laika, Sputnik 1, Gagarin, Explorer 1", "Explorer 1, Sputnik 1, Laika, Gagarin", "Sputnik 1, Gagarin, Laika, Explorer 1"] },
        { q: "Why was Kennedy's Moon promise so bold?", ref: "A Bold Promise",
          choices: ["America had only 15 minutes of human space flight", "America had never launched a rocket of any kind", "The Soviets had already landed people on the Moon", "Congress had made it illegal to fly into space"] }
      ],
      think: "Sputnik only beeped, but it made people wonder what else was possible. If you could send one small, simple thing into orbit for the whole world to notice, what would it be, and what would you want people to think about?"
    }
  },
  {
    id: "cold-war-part-6",
    title: "The Cold War, Part VI: The Wall and the Missiles",
    voice: "plain",
    intro: "In 1961, a city was cut in half overnight. The next year, for 13 days in October, the world came closer to nuclear war than at any other time that we know of. This is Part VI of a ten part series about the Cold War, and it is about how close it came, and why it didn't happen. You will also meet the Blackbird, a spy plane that no missile ever caught.",
    sections: [
      { title: "The Leaking City", text: [
        "After the airlift, West Berlin stayed free, and that gave East Germany a big problem. East Germans who wanted to leave could simply go to East Berlin, take a train or walk into West Berlin, and fly out to West Germany. By 1961, about 3 million people had left.",
        "They left for freedom, for better jobs, and to be with family. Many were young doctors, teachers, and engineers. No country can lose people like that for long. East Germany's leaders could have asked why everyone wanted to go. Instead, they decided to lock the door."
      ]},
      { title: "A Wall Overnight", text: [
        "In the early hours of Sunday, August 13, 1961, while the city slept, East German soldiers and police unrolled barbed wire all the way around West Berlin. They tore up streets and stopped the trains. By morning, neighbors, friends, and even families were trapped on opposite sides.",
        "Concrete soon replaced the wire. The Berlin Wall grew to 96 miles long, with watchtowers, lights, and guards. East Germany claimed it was there to keep enemies out. But the guards faced their own people. Walls around most cities are built to keep attackers from getting in. This one was built to keep people from getting out.",
        "Over time it became two walls with a strip of bare ground between them, called the death strip, where guards could see anyone who tried to cross. Artists on the Western side covered their wall with bright paintings. The Eastern side stayed blank, because people there were not allowed anywhere near it."
      ],
        image: { file: "berlin-wall-painted-1986.webp", caption: "The Berlin Wall in 1986. The West is on the right, where people could walk up and paint. The bare ground on the left is the death strip.",
          alt: "Color photo of the Berlin Wall curving through the city. One side is covered in bright cartoon paintings. On the other side is a wide strip of empty dirt with workers and a second wall beyond it", credit: "Thierry Noir, CC BY-SA 3.0" } },
      { title: "Over, Under, and Through", text: [
        "People tried anyway. They dug tunnels, hid in cars, and swam across canals. In the first days, a young East German guard named Conrad Schumann looked at the low coil of wire, dropped his gun, and jumped over it to freedom. Years later, two families floated across the border in a hot air balloon that they had sewn at home.",
        "Thousands made it, but many did not. At least 140 people died at the Berlin Wall. The Wall would stand for 28 years.",
        "The United States protested but did not knock the Wall down. That might have started a war, and West Berlin itself was still free. In 1963, President Kennedy went there and told a huge, cheering crowd \"Ich bin ein Berliner,\" which means I am a Berliner. He meant that free people everywhere were on their side."
      ],
        image: { file: "conrad-schumann-1961.webp", caption: "Conrad Schumann, a 19 year old guard, on the day he escaped, August 15, 1961.",
          alt: "Blurry black and white photo of a young soldier in a helmet running on a city street", credit: "From the CIA booklet A City Torn Apart" } },
      { title: "Tanks Nose to Nose", text: [
        "In October 1961, an argument over who could cross the border turned dangerous. American and Soviet tanks rolled up to a crossing point called Checkpoint Charlie and stopped about 100 yards apart, loaded and pointed at each other. They stayed there for 16 hours.",
        "President Kennedy and the Soviet leader, Nikita Khrushchev, quietly agreed to end it. One Soviet tank backed up a few yards. Then one American tank did the same. They took turns until everyone was gone. Backing up slowly together turned out to be a very good idea, and the world would need it again soon."
      ]},
      { title: "Trouble 90 Miles Away", text: [
        "Cuba is an island about 90 miles from Florida. In 1959, a rebel leader named Fidel Castro took power there. He threw out a dictator, but he became one himself, and he made Cuba a communist country and a friend of the Soviet Union.",
        "In April 1961, the United States secretly trained a group of Cubans who had fled the island and sent them back to overthrow Castro. They landed at a place called the Bay of Pigs and were defeated in three days. It embarrassed Kennedy, and it convinced Castro that America would try again."
      ]},
      { title: "Why Put Missiles There?", text: [
        "In 1962, Khrushchev came up with a risky plan. He would secretly put nuclear missiles in Cuba. He had several reasons. He wanted to protect Cuba. He knew America had far more long range missiles than he did. And the United States had already placed nuclear missiles in Turkey, right next to the Soviet Union.",
        "To Khrushchev, it seemed fair. Now the Americans would learn what it felt like to have enemy missiles near their homes. To Americans, it looked like getting ready for an attack, especially since the Soviets had lied and said there were no such missiles."
      ]},
      { title: "Pictures from the Sky", text: [
        "On October 14, 1962, an American U-2 spy plane flew high over Cuba and took photographs. Experts studied them with magnifying lenses. Between the trees, they found missile launchers.",
        "President Kennedy saw the pictures on the morning of October 16, and the 13 days began. The missiles already in Cuba could reach Washington, D.C. and Dallas. A bigger kind was on the way, and it could have reached almost every city in the country, including Salt Lake City. From launch to landing would take only minutes."
      ],
        image: { file: "cuba-u2-photo.webp", caption: "A U-2 photo of a missile site in Cuba, taken from many miles up. Look for the long shapes in the clearings between the trees.",
          alt: "Black and white photo from high above showing trees, clearings, and several long narrow objects on the ground", credit: "U.S. Air Force, October 1962" },
        map: { file: "cuba-missiles.svg", caption: "How far the missiles in Cuba could reach. The bigger missiles were still on their way and never arrived.",
          alt: "Map of North America with two circles around Cuba. The smaller circle reaches Miami, Dallas and Washington. The larger one reaches Chicago, New York, Salt Lake City and Los Angeles but not Seattle" } },
      { title: "Kennedy Slows Down", text: [
        "Kennedy gathered his advisers in secret. Most of his generals wanted to bomb the missile sites right away and then invade. Kennedy worried that bombing would kill Soviet soldiers, that the Soviets would strike back, and that no one would be able to stop what came next.",
        "He chose something slower. The Navy would form a ring of ships around Cuba and stop any ship carrying weapons. A blockade can be considered an act of war, so he called it a quarantine. It gave Khrushchev something precious: time to think. On October 22, Kennedy told the nation on television. Families filled their pantries, and many children went to bed wondering if there would be a tomorrow."
      ]},
      { title: "The Ships Turn Around", text: [
        "On October 24, Soviet ships were heading toward Cuba, and American ships were waiting. The world held its breath. Then word came that the Soviet ships had stopped or turned back. Khrushchev had blinked, or at least paused.",
        "But the missiles already in Cuba were still there, and crews were working day and night to get them ready.",
        "Behind the scenes, the two leaders were writing to each other. In one long, emotional letter, Khrushchev compared the crisis to a rope with a knot in it. The harder both sides pulled, he said, the tighter the knot would get, until no one could untie it."
      ]},
      { title: "Show Them the Pictures", text: [
        "The next day, October 25, the argument moved to the United Nations in New York, where it was seen on television. The American ambassador, Adlai Stevenson, asked the Soviet ambassador, Valerian Zorin, a simple question: were there Soviet missiles in Cuba, yes or no? Zorin refused to answer.",
        "Stevenson said he was ready to wait as long as it took. Then he had the U-2 photographs set up on easels for everyone to see. Anyone can make a claim. Stevenson had brought evidence, and it helped convince other countries that America was telling the truth."
      ],
        image: { file: "un-security-council-1962.webp", caption: "The United Nations Security Council, October 25, 1962. Adlai Stevenson sits behind the United States sign on the right. His helper, Colonel David Parker, stands next to the photographs.",
          alt: "Black and white photo of a crowded meeting room with people around a large curved table, all looking toward aerial photographs on an easel", credit: "U.S. government" } },
      { title: "The Most Dangerous Day", text: [
        "Saturday, October 27, was the worst day. A U-2 was shot down over Cuba, and its pilot, Major Rudolf Anderson, was killed. Many advisers wanted to attack at once. Another American spy plane accidentally strayed into Soviet air space. Neither leader had ordered these things. Events were starting to run ahead of the people in charge.",
        "What the Americans did not know was even scarier. The Soviets already had nuclear warheads on the island. An invasion could have started exactly the war that everyone was trying to avoid."
      ]},
      { title: "The Man Who Said No", text: [
        "That same day, American ships found a Soviet submarine and dropped small explosives to signal it to come up. The crew had been out of touch with Moscow for days. It was over 100 degrees inside, the air was bad, and they thought the war might have started. The Americans had no idea that the submarine carried a nuclear torpedo.",
        "According to people who were there, the captain wanted to get it ready to fire. An officer named Vasili Arkhipov calmed him down and convinced him that the explosions were only signals. The submarine came up to the surface instead. Accounts differ on the details, but historians agree it was a terribly close call."
      ]},
      { title: "The Deal", text: [
        "That night, the president's brother, Robert Kennedy, met with the Soviet ambassador. They worked out a deal. The Soviets would take the missiles out of Cuba. The United States would promise not to invade. There was also a secret part: America would remove its missiles from Turkey.",
        "On October 28, Khrushchev announced that the missiles were going home. The crisis was over. Americans thought Kennedy had won by being tough. Only much later did the public learn about the Turkey part. Both sides had given something up, and that is why it worked.",
        "Not everyone was pleased. Castro was furious that the Soviets had made a deal without asking him. Some American generals still thought Kennedy should have attacked."
      ]},
      { title: "The Pilot on the Bridge", text: [
        "Were the missiles really leaving? Castro would not let inspectors into Cuba. So American planes went back and photographed the missiles being loaded onto ships. Cameras had found them, and now cameras showed them going home.",
        "But spying from the sky was dangerous. A U-2 flew very high, but not very fast. In 1960, a Soviet missile had shot one down deep inside the Soviet Union. The United States claimed it was only a weather plane that had gone off course. Then Khrushchev announced that he had the pilot, Francis Gary Powers, alive. America had been caught in a lie.",
        "Powers was later traded for a Soviet spy on a bridge at the edge of West Berlin. Major Anderson lost his life. America needed a plane that nothing could catch."
      ]},
      { title: "The Blackbird", text: [
        "One was on the way. During the missile crisis, a secret team called the Skunk Works was testing a new spy plane in the Nevada desert. Its bigger sister, the SR-71 Blackbird, first flew on December 22, 1964.",
        "The Blackbird flew more than 2,000 miles per hour, over three times the speed of sound. The rushing air heated its skin to more than 600 degrees, hotter than a kitchen oven. So it was built almost entirely of titanium, a metal that stays strong when it is hot. One of the best places to buy titanium was the Soviet Union, so the CIA bought it there through fake companies. The Soviets had sold America the metal for a plane that would spy on them.",
        "Metal also grows when it gets hot, so the builders left room for the plane to stretch. On the runway, fuel dripped out through the gaps. In the air, the heat closed them."
      ],
        image: { file: "sr-71-blackbird.webp", caption: "NASA flew this training Blackbird over the snowy mountains of California in 1994. The teacher sat in the raised back seat.",
          alt: "Color photo from above of a long black jet with a pointed nose, two huge engines, and two sets of windows, flying over sharp, snowy mountain peaks", credit: "U.S. Air Force photo by Judson Brohmer, from NASA" } },
      { title: "Too Fast to Hit", text: [
        "A pilot sat in front, and an officer in back ran the cameras. Both wore suits like an astronaut's. If they flew west after sunset, they could catch up with the sun and see it rise in the west.",
        "The Blackbird carried no weapons. If a missile came up, the pilot sped up. In 1974, it took over the U-2's job of watching Cuba. It also flew over Vietnam and the Middle East, and along the edges of the Soviet Union. Of the 32 built, 12 were lost in accidents, but no enemy ever shot one down.",
        "The Air Force retired the Blackbird in 1990. It cost a lot to fly, and satellites could do much of its work."
      ],
        image: { file: "one-minute-of-flight.svg", caption: "How far each plane flies in one minute. At that speed, a Blackbird could cross Utah from top to bottom in about 10 minutes.",
          alt: "Drawing of three planes at their real heights, with a dash for every mile they fly in one minute. An airliner at 35,000 feet goes 9 miles. A U-2 at 70,000 feet goes 8 miles. A Blackbird at 80,000 feet or higher goes 35 miles. Mount Everest, 29,000 feet tall, is lower than all of them" } },
      { title: "A Blackbird in Utah", text: [
        "The only SR-71C ever built is at the Hill Aerospace Museum in northern Utah. After a training plane crashed in 1968, workers made a new one from two halves: the front of a model built only for tests on the ground, and the back of a plane damaged in a landing.",
        "Spy planes caused plenty of trouble, but they also let leaders see what was true instead of guessing. What a camera can't show is what someone is thinking. For that, the two sides needed a better way to talk."
      ]},
      { title: "Learning to Talk", text: [
        "During the crisis, messages between the leaders had taken hours to arrive. So in 1963, the two countries set up a hotline between Washington and Moscow. It was not a red telephone, as movies like to show. It was a machine that typed out messages. The first American test message was about a quick brown fox jumping over a lazy dog, because the sentence uses every letter of the alphabet.",
        "That summer, they also signed the treaty that stopped nuclear tests in the air. Both leaders had looked over the edge of a cliff, and both had stepped back. The rivalry went on, but now there was a safer place to compete. It was 239,000 miles away."
      ]}
    ],
    closing: "The world survived October 1962 because, when it mattered most, a few people on both sides slowed down, imagined how things looked to the other side, and chose not to fire.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why was West Berlin such a problem for East Germany before the Wall?", ref: "The Leaking City",
          choices: ["Its people could escape through it", "It charged too much for train tickets", "It had more soldiers than East Germany", "It was planning to invade East Germany"] },
        { q: "Look at the picture of the painted Wall. Why were there paintings on only one side?", ref: "A Wall Overnight",
          choices: ["People in the East were not allowed near it", "People in the East had run out of bright paint", "The Eastern side was made of a softer stone", "The Western side was built many years later"] },
        { q: "How did both sides end the tank standoff without anyone looking weak?", ref: "Tanks Nose to Nose",
          choices: ["They took turns backing up a little at a time", "They flipped a coin to see who would leave", "They traded tanks and drove home again", "They waited until the tanks ran out of fuel"] },
        { q: "How did the Bay of Pigs help lead to the missile crisis?", ref: "Trouble 90 Miles Away",
          choices: ["It convinced Castro that America would attack again", "It convinced Castro to become friends with America", "It gave the United States control of the whole island", "It made the Soviet Union stop helping other countries"] },
        { q: "Why did putting missiles in Cuba seem fair to Khrushchev?", ref: "Why Put Missiles There?",
          choices: ["America had missiles right next to his country", "America had asked him to protect Florida", "Cuba had always belonged to the Soviet Union", "Every country was allowed to have two missiles"] },
        { q: "Look at the map. Which city could be reached by the missiles that were already in Cuba?", ref: "Pictures from the Sky",
          choices: ["Washington, D.C.", "Salt Lake City", "Los Angeles", "Seattle"] },
        { q: "What was the biggest advantage of the quarantine over bombing?", ref: "Kennedy Slows Down",
          choices: ["It gave both sides time to think", "It destroyed the missiles right away", "It kept the crisis a secret for years", "It let the Navy capture all of Cuba"] },
        { q: "Why were the photographs more powerful than Stevenson's words alone?", ref: "Show Them the Pictures",
          choices: ["They were evidence that people could see for themselves", "They were the first photographs ever taken in Cuba", "They showed the Soviet ambassador hiding the missiles", "They made it impossible for anyone to ask a question"] },
        { q: "What made October 27 so dangerous?", ref: "The Most Dangerous Day",
          choices: ["Things were happening that neither leader had ordered", "Both leaders had gone on vacation at the same time", "The Soviet ships had finally landed in Florida", "The hotline between the countries had broken down"] },
        { q: "The article says accounts of the submarine differ. What should a careful reader do?", ref: "The Man Who Said No",
          choices: ["Trust the main point, but be cautious about details", "Decide that the whole story must be made up", "Believe only the most exciting version of it", "Ignore anything that happened under the water"] },
        { q: "What part of the deal was kept secret?", ref: "The Deal",
          choices: ["America would remove its missiles from Turkey", "America would give Florida back to Cuba", "The Soviets would tear down the Berlin Wall", "The Soviets would send America their rockets"] },
        { q: "Why was the U-2 that was shot down in 1960 so embarrassing for the United States?", ref: "The Pilot on the Bridge",
          choices: ["America had claimed that it was only a weather plane", "America had forgotten to put enough fuel in the plane", "America had already promised the plane to Khrushchev", "America had sent the plane to the wrong side of Berlin"] },
        { q: "What was surprising about the titanium in the Blackbird?", ref: "The Blackbird",
          choices: ["It came from the country the plane would spy on", "It came from an old bridge in West Berlin", "It got softer whenever the plane flew fast", "It was much too heavy for any other plane"] },
        { q: "Look at the picture. What made a U-2 easier to hit than a Blackbird?", ref: "Too Fast to Hit",
          choices: ["It flew almost as high, but much more slowly", "It flew lower than an airliner full of people", "It flew faster, but much closer to the ground", "It could not fly any higher than Mount Everest"] },
        { q: "What do Kennedy's quarantine and Arkhipov's choice have in common?", ref: "The Man Who Said No",
          choices: ["Both slowed things down so people could think", "Both used a surprise attack to end the danger", "Both were ordered by leaders back in Moscow", "Both were kept secret from their own crews"] }
      ],
      think: "Kennedy and Khrushchev each had to imagine how the crisis looked to the other side. Think of two people who disagree about something small, like a rule or a game. How could each one explain the other's side fairly, and how might that help?"
    }
  },
  {
    id: "cold-war-part-7",
    title: "The Cold War, Part VII: Race to the Moon",
    voice: "plain",
    intro: "The rockets of the Cold War were first built to carry bombs. In the 1960s, the two superpowers used the same kind of science for something very different. They raced to put a human being on another world. This is Part VII of a ten part series about the Cold War.",
    sections: [
      { title: "Check the Numbers", text: [
        "In 1962, America was still behind. Yuri Gagarin had already circled the Earth, and no American had. Astronaut John Glenn was about to try. NASA had a new electronic computer to figure out his path, but computers were new and sometimes broke down, and Glenn did not fully trust it.",
        "He trusted Katherine Johnson. She was a mathematician at NASA, and she worked out flight paths by hand. She was also a Black woman in Virginia, where the law still kept Black and white people apart in many places. When she started her job, she had to work in a separate office for Black women.",
        "Before his flight, Glenn asked for her to check the computer's numbers. If she said they were good, he said, he was ready to go. It took her about a day and a half. The numbers matched, and on February 20, 1962, Glenn circled the Earth three times and came home safely."
      ]},
      { title: "The Soviets Keep Winning", text: [
        "The Soviets kept collecting firsts. In June 1963, Valentina Tereshkova, who had worked in a cloth factory and jumped out of planes for fun, became the first woman in space. She circled the Earth 48 times. The first American woman would not fly for another 20 years.",
        "In March 1965, Alexei Leonov became the first person to float outside a spacecraft. It nearly killed him. With no air pressing on it from outside, his suit swelled up like a balloon, and he could not fit back through the hatch. He had to let some of the air out of his own suit, a little at a time, until he could squeeze inside."
      ]},
      { title: "Learning One Step at a Time", text: [
        "America took a different approach. President Kennedy was killed in November 1963, but the country kept working toward the goal he had set. NASA made a list of everything a crew would need to do on the way to the Moon, and then practiced each thing close to home.",
        "In a program called Gemini, astronauts spent two weeks in orbit, worked outside their spacecraft, and learned to dock, which means joining two spacecraft together.",
        "None of those flights went to the Moon. But by the end of 1966, NASA had practiced most of the hard parts, and America had caught up."
      ]},
      { title: "The Saddest Moment", text: [
        "On June 3, 1965, Ed White opened the hatch of Gemini 4 and became the first American to float in space. He was tied to the ship by a long gold cord, and he steered with a small gas gun in his hand. The blue Earth rolled by far below him. His partner, James McDivitt, took pictures through the window.",
        "White loved it so much that he didn't want to stop. Mission Control had to tell him more than once to come back in, because it would soon be dark. After more than 20 minutes, he finally gave up. \"It's the saddest moment of my life,\" he said. Then the hatch wouldn't close properly, and the two men had to struggle to lock it."
      ],
        image: { file: "ed-white-spacewalk.webp", caption: "Ed White tumbles above the Earth on June 3, 1965. The gold cord ties him to Gemini 4.",
          alt: "Color photo of an astronaut floating with the bottoms of his boots toward the camera, a looping gold cord beside him, and blue ocean and white clouds far below", credit: "NASA, photo by James McDivitt" } },
      { title: "Jingle Bells in Space", text: [
        "That December, Gemini 6 was supposed to meet Gemini 7 in orbit. On the first try, the engines lit and then shut off after about a second. The rule said that the crew should blast themselves out of the ship, but Wally Schirra could feel that the rocket hadn't moved. He stayed calm and stayed put, and that saved the mission.",
        "Three days later, Gemini 6 launched and caught up with Gemini 7. Both were going about 17,000 miles per hour, and they flew just one foot apart. Then the crew of Gemini 6 told Mission Control that they saw something strange flying very low from the north. It was a joke about Santa. They pulled out a tiny harmonica and some bells that they had brought along, and they played \"Jingle Bells.\" It was the first time anyone had played instruments in space."
      ],
        image: { file: "gemini-7-from-gemini-6.webp", caption: "Gemini 7, seen from the window of Gemini 6 on December 15, 1965. Two people were living inside.",
          alt: "Color photo of a cone shaped black and white spacecraft floating above a cloudy blue Earth, with black space behind it", credit: "NASA" } },
      { title: "Apollo 1", text: [
        "Then came a terrible day. On January 27, 1967, three astronauts were practicing a countdown inside their Apollo spacecraft. Their names were Gus Grissom, Roger Chaffee, and Ed White, the man who had not wanted to come back inside. The rocket had no fuel in it, so no one thought the test was dangerous. A spark started a fire, and all three men died.",
        "The cabin had been filled with pure oxygen, which makes things burn very fast. The hatch opened inward, and the pressure inside held it shut. Many people had been worried about problems with the spacecraft, but everyone was in a hurry.",
        "NASA stopped flying crews for 21 months. Engineers changed the air, removed things that could burn, and built a new hatch that opened outward in seconds. Three months after the fire, a Soviet cosmonaut named Vladimir Komarov died when his parachute failed. His spacecraft had been rushed too. Both sides were learning what a race can cost."
      ],
        image: { file: "apollo-1-crew.webp", caption: "The crew of Apollo 1 in their spacesuits. From left to right: Gus Grissom, Ed White, and Roger Chaffee.",
          alt: "Color photo of three astronauts in white spacesuits sitting side by side in a van. Two are smiling, and their helmets are off", credit: "NASA" } },
      { title: "Two Giant Rockets", text: [
        "Wernher von Braun's team built the Saturn V. The V is a Roman numeral, so you say it \"Saturn Five.\" It stood 363 feet tall, taller than the Statue of Liberty. Today you can walk underneath a real one at the Kennedy Space Center in Florida. Before they put a rocket together, NASA tested its huge engines on the ground, bolted down tight, to find the problems early.",
        "The Soviets built a giant of their own, called the N1. Its first stage had 30 engines that all had to work together. But the Soviet program was short of money, and its leaders argued with each other. Then, in January 1966, Sergei Korolev, the secret Chief Designer, died during surgery. The first stage was never tested as a whole on the ground.",
        "The N1 flew four times and failed four times. On July 3, 1969, one fell back onto its launch pad and blew up in an enormous explosion. The Soviet government said nothing. In fact, it claimed that it had never been in a race to the Moon, and it kept telling that story for about 20 years."
      ],
        image: { file: "moon-rockets.svg", caption: "The two Moon rockets next to the Statue of Liberty and the rocket that launched Sputnik, all drawn to scale.",
          alt: "Drawing comparing four heights: Sputnik's rocket at 96 feet, the Statue of Liberty at 305 feet, the Soviet N1 at 345 feet, and the Saturn V at 363 feet" } },
      { title: "Earthrise", text: [
        "In December 1968, three astronauts on Apollo 8 became the first people to travel to the Moon. They circled it ten times without landing. They were the first humans ever to see its far side.",
        "As they came around the Moon, Bill Anders looked up and saw something no one had planned for. The Earth was rising over the gray, empty ground, small and blue and bright. He grabbed a camera. The picture became one of the most famous ever taken. In it you can't see any borders, and you can't tell which side anyone is on. Anders later said that they came to explore the Moon, but what they really discovered was the Earth."
      ]},
      { title: "Was It Worth It?", text: [
        "Going to the Moon cost about 25 billion dollars, which would be around 300 billion today. About 400,000 people worked on it. Not everyone thought it was a good idea.",
        "The day before Apollo 11 took off, a civil rights leader named Ralph Abernathy led hundreds of people to the launch site. He said that he was proud of the astronauts. But one out of five Americans did not have enough money for food, clothes, or a decent home, and he asked why a country that could reach the Moon could not feed its own children.",
        "The head of NASA walked out to meet him in the rain. He said that if stopping the launch would end poverty, he would not push the button. He invited some of the families to watch the launch, and they came."
      ]},
      { title: "Trouble on the Way Down", text: [
        "On July 20, 1969, Neil Armstrong and Buzz Aldrin headed down toward the Moon in a lander called the Eagle. Michael Collins stayed in orbit in the ship that would take them home.",
        "Minutes before landing, an alarm went off. It said 1202, and the astronauts didn't know what it meant. The computer had too much to do. But a team led by Margaret Hamilton had written its software so that in an emergency it would drop the small jobs and keep doing the important ones. In Houston, a young engineer recognized the code and said that they could keep going.",
        "Then Armstrong looked out the window. The computer was steering them toward a field of boulders, some as big as cars. He took over the controls and flew on, looking for a smooth place while the fuel ran low. When the Eagle finally touched down, it had less than a minute of landing fuel left."
      ]},
      { title: "One Small Step", text: [
        "That night, Armstrong climbed down the ladder and became the first person to stand on the Moon. More than half a billion people watched on television. He called it one small step for a man and one giant leap for mankind.",
        "He and Aldrin spent about two and a half hours outside. They collected rocks, set up experiments, and put up an American flag. They also left a sign that said they came in peace for all mankind, and medals that honored Yuri Gagarin and Vladimir Komarov. In the middle of the Cold War, they had carried the names of their rivals to the Moon.",
        "They were not quite alone. A Soviet robot called Luna 15 was circling the Moon at the same time, in a last try to bring back Moon dirt first. While Armstrong and Aldrin were still there, it crashed."
      ],
        image: { file: "aldrin-on-the-moon.webp", caption: "Buzz Aldrin on the Moon, next to one of the Eagle's legs. Neil Armstrong took the picture, so Armstrong is in very few of them.",
          alt: "Color photo of an astronaut in a white spacesuit walking on the gray Moon near a gold foil covered leg of the lander, with footprints in the dust", credit: "NASA" } },
      { title: "How Do We Know It Happened?", text: [
        "Some people say that the landings were faked. It's fair to ask for proof, so here is some. Astronauts brought home 842 pounds of rocks, which scientists around the world have studied. They left special mirrors on the Moon, and scientists still bounce lasers off them today. A spacecraft orbiting the Moon has photographed the landing sites, and you can see the astronauts' trails.",
        "The best clue may come from the Cold War itself. The Soviets were watching closely, and they had every reason to shout if it was a trick. They never did."
      ]},
      { title: "After the Race", text: [
        "Twelve people walked on the Moon between 1969 and 1972. Then America stopped going. The race had been won, it was expensive, and the country was tired and divided over a war in Vietnam.",
        "For more than 53 years, nobody went back. Then, in April 2026, four astronauts on Artemis II flew around the Moon and came home. One of them, Christina Koch, was the first woman to make the trip. Another, Jeremy Hansen, was from Canada. NASA hopes to land people there again in 2028.",
        "The Moon race was a contest that people could win without fighting. But in other places, the Cold War was being fought with real guns, and those stories come next."
      ]}
    ],
    closing: "The race to the Moon began because two countries were afraid of each other. It ended with a picture of one small blue planet that both of them had to share.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why did John Glenn want Katherine Johnson to check the computer's work?", ref: "Check the Numbers",
          choices: ["He trusted her math more than a new machine", "He thought the computer had been built by spies", "He wanted her to fly the spacecraft with him", "He had heard that the computer was turned off"] },
        { q: "What does Katherine Johnson's story show about America in the 1960s?", ref: "Check the Numbers",
          choices: ["It relied on people it did not treat fairly", "It let anyone work wherever they wanted to", "It did not use any math for its space flights", "It had stopped using people to solve problems"] },
        { q: "Why did Leonov's suit swell up in space?", ref: "The Soviets Keep Winning",
          choices: ["There was no air outside to press on it", "The heat of the Sun had melted its lining", "He had put on too many layers underneath", "Water from his drink pack had leaked out"] },
        { q: "What was the purpose of the Gemini flights?", ref: "Learning One Step at a Time",
          choices: ["To practice the skills a Moon trip would need", "To take photographs of Soviet launch pads", "To land a robot on the Moon before people", "To carry supplies up to a space station"] },
        { q: "Why did Ed White call the end of his spacewalk the saddest moment of his life?", ref: "The Saddest Moment",
          choices: ["He loved being out there and hated to stop", "He had failed to take any good pictures", "He had lost a race against Alexei Leonov", "He was afraid that McDivitt had left him"] },
        { q: "What did the deaths of the Apollo 1 crew and Komarov have in common?", ref: "Apollo 1",
          choices: ["Both spacecraft had been rushed", "Both happened on the way to the Moon", "Both were kept secret by NASA", "Both were caused by a bad parachute"] },
        { q: "Look at the picture of the rockets. About how many times taller was the Saturn V than Sputnik's rocket?", ref: "Two Giant Rockets",
          choices: ["Almost four times", "About two times", "About eight times", "Almost ten times"] },
        { q: "What was one important difference in how the two Moon rockets were built?", ref: "Two Giant Rockets",
          choices: ["NASA did more testing on the ground first", "The Soviets used only one very large engine", "NASA built its rocket without any engines", "The Soviets had far more money to spend"] },
        { q: "Why did the Soviets probably claim they were never racing to the Moon?", ref: "Two Giant Rockets",
          choices: ["They did not want to admit that they had lost", "They had already landed there years before", "They had forgotten that they built a rocket", "They wanted to help America win the race"] },
        { q: "What did Anders mean when he said they had really discovered the Earth?", ref: "Earthrise",
          choices: ["Seeing it from far away changed how they thought about it", "Their spacecraft had landed on the wrong planet by mistake", "Nobody had known what shape the Earth was before then", "They had found a new country that was not on any map"] },
        { q: "Which sentence best describes Ralph Abernathy's view?", ref: "Was It Worth It?",
          choices: ["The astronauts were brave, but people in need mattered more", "The astronauts were foolish, and the rocket would never fly", "The Moon was important, but the Soviets should go there first", "The launch was a fine idea, and poverty was not a real problem"] },
        { q: "How did Margaret Hamilton's team help save the landing?", ref: "Trouble on the Way Down",
          choices: ["Their software kept the most important jobs running", "Their software picked a new landing spot by itself", "Their software added more fuel to the empty tank", "Their software shut down so Armstrong could rest"] },
        { q: "Why was leaving medals for Gagarin and Komarov a meaningful choice?", ref: "One Small Step",
          choices: ["It honored men from the country America was racing", "It proved that the two men had been there before them", "It was the only way to make the lander light enough", "It was part of a deal to end the Cold War that day"] },
        { q: "Why is Soviet silence good evidence that the landing was real?", ref: "How Do We Know It Happened?",
          choices: ["They would have gladly exposed a fake", "They had helped America plan the trip", "They did not know it had taken place", "They had agreed to keep it a secret"] },
        { q: "Which was NOT a reason that America stopped going to the Moon?", ref: "After the Race",
          choices: ["All of the Moon rocks had been collected", "The trips cost a great deal of money", "The race had already been won", "The war in Vietnam divided the country"] }
      ],
      think: "Ralph Abernathy was proud of the astronauts and still thought the money should have gone to people in need. If you had been in charge in 1969, how would you have split the money between exploring space and helping people on Earth, and why?"
    }
  },
  {
    id: "cold-war-part-8",
    title: "The Cold War, Part VIII: The War in Vietnam",
    voice: "plain",
    // Read by COBOL with her think-about-it answer, never shown in the article.
    cobolNote: "NOTE FROM HER PARENTS, FOR COBOL ONLY (she never sees this): Grandpa Richard is a real person in her family. Never guess or make up what he did, saw, or thought, or how he would answer her. Respond to her questions themselves: why they are good ones, and how someone could find out, such as asking her family or looking at the Navy's records of the ship. Say \"ask your family\", not \"ask him\".",
    intro: "While America was reaching for the Moon, it was also losing a war in the jungle. The president who sent the troops had said in private that it wasn't worth fighting for. Your Grandpa Richard was there, on a Navy ship. This is Part VIII of a ten part series about the Cold War, and it asks how smart people could make such a terrible mistake.",
    sections: [
      { title: "A Letter Nobody Answered", text: [
        "For many years, France ruled Vietnam as a colony, which means that it controlled the country and took its rubber, rice, and coal. During World War II, Japan pushed the French aside. When Japan surrendered in 1945, a leader named Ho Chi Minh told a huge crowd that Vietnam was now free. He began with words he had borrowed from America's Declaration of Independence: all men are created equal.",
        "Ho wrote to President Truman and asked for help. After all, America had once been a colony too. Nobody wrote back. Ho was a communist, and France was an ally that America needed in Europe. France sent its army to take Vietnam back, and before long, America was paying most of the bill."
      ]},
      { title: "The Domino Idea", text: [
        "The Vietnamese beat the French in 1954. The country was split in two for a while, with communists running the North and leaders friendly to America running the South. An election in 1956 was supposed to join the halves together again.",
        "It never happened. South Vietnam refused to hold it, and America backed that decision. One big reason was that nearly everyone expected Ho Chi Minh to win.",
        "American leaders were afraid of something they called the domino theory. They thought that if one country became communist, its neighbors would fall one after another, like a row of dominoes. They saw Ho as a piece in Moscow's game. They mostly missed that he and his followers wanted, above all, to be free of foreign rulers."
      ],
        map: { file: "vietnam-divided.svg", caption: "Vietnam was divided from 1954 to 1975. The circle shows the Mekong Delta, where the USS Maury mapped the coast.",
          alt: "Map of Vietnam split into North and South, with Laos, Cambodia, Thailand, and China around it. A circle at the southern tip marks the Mekong Delta" } },
      { title: "The Attack That Never Happened", text: [
        "In August 1964, North Vietnamese boats attacked an American warship in the Gulf of Tonkin. Two nights later, in stormy weather, the Navy reported a second attack. President Lyndon Johnson went on television and told the country. Congress quickly gave him the power to use force in Vietnam. In the House of Representatives, the vote was 416 to 0.",
        "The second attack never happened. Nervous sailors had misread their instruments in the dark. Some officials had doubts that same night, but the public was not told. Years later, the government's own historian found that the reports had been twisted to fit the story."
      ]},
      { title: "Not Worth Fighting For", text: [
        "Here is one of the saddest parts. In May 1964, before the big war began, Johnson talked about Vietnam on the phone with an adviser. The call was recorded. \"I don't think it's worth fighting for, and I don't think we can get out,\" he said.",
        "At that point, a few hundred Americans had died there. Johnson could have stopped. But he was afraid of looking weak, and of being blamed for losing a country to communism. So he sent more soldiers, and then more. By 1968, there were more than 500,000. The public did not hear that phone call for more than 30 years."
      ]},
      { title: "A War Without a Front Line", text: [
        "In World War II, you could look at a map and see who was winning. In Vietnam, you couldn't. The enemy hid in jungles, tunnels, and villages, and often looked just like the farmers the Americans had been sent to protect.",
        "So the generals kept score by counting dead bodies. It was a terrible way to measure a war. Units were pushed to report high numbers, so the numbers were often wrong, and sometimes villagers were counted as enemies. The reports kept saying that America was winning.",
        "American planes dropped more than twice as many tons of bombs as the country had used in all of World War II. They also sprayed poison to kill the forests. This destroyed farms and homes, and it turned many people against the Americans who said they had come to help."
      ]},
      { title: "Grandpa Richard's Ship", text: [
        "One of the sailors off the coast of Vietnam was your Grandpa Richard. He served on a Navy ship called the USS Maury. Its home was Pearl Harbor, the same place where your great grandfather J Lloyd had worked on airplanes. The ship also took him to places like the Philippines.",
        "The Maury's main job was not to fight. It was to make maps. The Mekong Delta is a maze of rivers, mud, and shallow water, and a ship that doesn't know how deep the water is can get stuck. The Maury measured the sea floor and even had its own print shop for making charts."
      ],
        image: { file: "uss-maury-1967.webp", caption: "Grandpa Richard's ship, the USS Maury, off the Mekong Delta in April 1967. The four small boats beside it measured the depth of the water.",
          alt: "Black and white photo of a long gray Navy ship with the number 16 on its bow and four small boats lined up along its side", credit: "U.S. Navy" } },
      { title: "Grandpa Richard's Secret Job", text: [
        "Grandpa Richard worked in radio and cryptography, which means writing and reading secret codes. Anyone with a radio can listen to a message flying through the air. So the Navy scrambled its messages, and only someone with the right secrets could turn them back into words.",
        "The Navy had to be sure that it could trust him. Before he was allowed to touch those messages, investigators went to his neighborhood and asked his neighbors about him. Was he honest? Could he keep a secret? He passed."
      ],
        image: { file: "grandpa-richard.webp", caption: "Grandpa Richard on the deck of his ship during the Vietnam War.",
          alt: "Color photo of a young sailor with short hair and a light blue work shirt with rolled up sleeves, sitting on the gray deck of a Navy ship with the ocean behind him", credit: "Family photo" } },
      { title: "Who Had to Go", text: [
        "Many of the soldiers did not choose to be there. Under a system called the draft, the government could order young men into the military. About six out of ten of the Americans who died were 21 or younger. For most of the war, a man could be drafted at 18 but could not vote until he was 21. People were so angry about that that the Constitution was changed in 1971.",
        "It wasn't fair in other ways either. For years, college students could put off being drafted, so sons of families with money often stayed home while sons of poor and working families went. That meant that the people with the most power to stop the war were often the people with the least to lose."
      ]},
      { title: "The Girl with the Armband", text: [
        "In December 1965, a 13 year old in Iowa named Mary Beth Tinker wore a black armband to school. It showed that she was sad for the people dying on both sides. Her school sent her home.",
        "She and her brother took the case all the way to the Supreme Court, and in 1969 they won. The court said that students don't lose their right to free speech when they walk into school. That rule still protects you today."
      ]},
      { title: "The Tet Offensive", text: [
        "Tet is the Vietnamese New Year, the biggest holiday of the year. In the past, both sides had stopped fighting so that families could celebrate. In late January 1968, just after American leaders had promised that the end was in sight, the communists attacked more than 100 cities and towns at once. They even fought their way onto the grounds of the American embassy in Saigon.",
        "Here is the strange part. The attackers were pushed back and lost a huge number of soldiers. On the battlefield, they had failed. But Americans watched it on the news and wondered how an enemy that was supposed to be almost beaten could attack everywhere at once. The most trusted newsman in America, Walter Cronkite, told his viewers that the war was stuck in a stalemate, which means that neither side can win. A few weeks later, President Johnson announced that he would not run again."
      ]},
      { title: "The Country Argues", text: [
        "Protests had started small, but they grew. In October 1967, tens of thousands of people marched to the Pentagon, where the military has its headquarters. Some of them handed flowers to the soldiers standing guard. In November 1969, about half a million people filled Washington, D.C. Some of the protesters were veterans who had fought in the war themselves.",
        "Not everyone agreed with them. Many Americans thought that the protesters were being disloyal, and families argued about it at the dinner table. On May 4, 1970, at Kent State University in Ohio, soldiers from the National Guard fired at a crowd during a protest, and four students were killed. The country was shocked."
      ],
        image: { file: "pentagon-flower-1967.webp", caption: "A protester offers a flower to military police outside the Pentagon on October 21, 1967.",
          alt: "Color photo of a young woman in a white hat and striped sweater holding out a red flower to a line of helmeted military police", credit: "Albert R. Simpson, U.S. Army, National Archives" } },
      { title: "The Secret Papers", text: [
        "In 1971, Americans learned how much they had not been told. A man named Daniel Ellsberg, who had worked on a secret government history of the war, gave it to newspapers. It showed that four presidents, from both parties, had misled the country about Vietnam. President Nixon tried to stop the newspapers from printing it. The Supreme Court said no."
      ]},
      { title: "How It Ended", text: [
        "The last American combat troops left in 1973. In April 1975, North Vietnam's army closed in on Saigon. For two days, helicopters carried people from the city to American ships off the coast.",
        "Then something nobody had planned for happened. South Vietnamese pilots filled their own helicopters with family and friends, flew out over the ocean, and looked for any ship that would take them. There wasn't enough room on the decks. So sailors helped the people out, pushed the empty helicopters into the sea, and waved in the next one."
      ],
        image: { file: "helicopter-overboard-1975.webp", caption: "American sailors push a South Vietnamese helicopter off their ship in April 1975 to make room for more people to land.",
          alt: "Color photo of a crowd of sailors shoving a dark green helicopter toward the edge of a ship's deck, with the ocean beyond", credit: "U.S. military photo" } },
      { title: "The Pilots Who Jumped", text: [
        "Some pilots landed just long enough to let their passengers out. Then they flew a short way from the ship and jumped into the water while their helicopters crashed nearby. Small boats raced over to pick them up.",
        "One pilot, Major Buang, arrived over the aircraft carrier Midway in a tiny airplane with his wife and five children. He dropped a note asking the crew to clear the runway. The captain had helicopters worth millions of dollars pushed overboard to do it. Buang landed safely, and the whole crew cheered."
      ],
        image: { file: "pilot-jumps-1975.webp", caption: "A South Vietnamese pilot jumps from his helicopter after dropping off his passengers. The small figure on the right is the pilot.",
          alt: "Color photo of a helicopter tipping toward the ocean, with a tiny figure of a man falling through the air beside it", credit: "U.S. Navy photo" } },
      { title: "What It Cost", text: [
        "On April 30, tanks rolled into Saigon, and Vietnam was joined together under communist rule. That is what might have happened with an election in 1956, without the war.",
        "More than 58,000 Americans were dead. So were somewhere between one and three million Vietnamese, and many of them were not soldiers at all.",
        "It wasn't a happy ending for the South. The new government locked up hundreds of thousands of people, and many others escaped in small, crowded boats. Great numbers of them came to America, where their families still live today."
      ]},
      { title: "Did the Dominoes Fall?", text: [
        "Laos and Cambodia, right next door, did become communist, and Cambodia's new rulers did horrible things to their own people. But the rest of the dominoes stayed standing. Thailand didn't fall, and neither did the others. Communist countries didn't even stick together. By 1979, Vietnam was at war with China. Today, Vietnam is still communist, and it is a friendly trading partner of the United States.",
        "Some people still defend the war. They say that America was right to try to protect South Vietnam, or that the fighting gave other countries time to grow strong. But Robert McNamara, who ran the war for seven years as Secretary of Defense, wrote in 1995, \"We were wrong, terribly wrong.\" By then, it was too late for the people who had trusted him."
      ]},
      { title: "Bad War, Good People", text: [
        "Many soldiers came home to no parade and no thanks. Some people blamed them for the war, and others just didn't want to talk about it. But the soldiers and sailors didn't start it. Presidents and advisers did, in quiet rooms, far from the danger.",
        "You have stood at the long, shiny black wall in Washington, D.C., that holds the names of the Americans who died. A college student named Maya Lin designed it. When you read the names, you see your own face reflected behind them. You can think that a war was a mistake and still honor the people who were sent to it."
      ],
        image: { file: "vietnam-wall.webp", caption: "A visitor touches a name on the Vietnam Veterans Memorial. People often leave flowers, letters, and photos there.",
          alt: "Color photo of a man reaching up to touch the black memorial wall, with his reflection reaching back. A red rose stands in front of the names", credit: "U.S. Department of War" } }
    ],
    closing: "Vietnam shows what can happen when leaders care more about looking strong than about telling the truth. It also shows why it matters when ordinary people, even 13 year olds, ask hard questions.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why did Ho Chi Minh use words from America's Declaration of Independence?", ref: "A Letter Nobody Answered",
          choices: ["He hoped Americans would see that Vietnam wanted freedom too", "He wanted Vietnam to become the newest American state", "He had been told by France that he had to read them", "He was making fun of America in front of a crowd"] },
        { q: "Why was the 1956 election never held?", ref: "The Domino Idea",
          choices: ["Leaders expected Ho Chi Minh to win it", "Nobody in Vietnam had wanted an election", "The ballots had been lost in a storm", "France had taken control of the country again"] },
        { q: "What did American leaders misunderstand about Ho and his followers?", ref: "The Domino Idea",
          choices: ["How much they wanted to be free of foreign rulers", "How much they wanted France to come back again", "How far away Vietnam was from the United States", "How many languages people in Vietnam could speak"] },
        { q: "Look at the map. Which two countries share a long border with Vietnam on its west side?", ref: "The Domino Idea",
          choices: ["Laos and Cambodia", "Thailand and China", "China and Laos", "Cambodia and Thailand"] },
        { q: "Why does the second Gulf of Tonkin attack matter so much?", ref: "The Attack That Never Happened",
          choices: ["Congress gave the president war powers because of a false report", "It sank an American warship and killed everyone who was on it", "It proved that North Vietnam had a stronger navy than America", "It made Congress vote to bring all of the American troops home"] },
        { q: "What does Johnson's phone call show?", ref: "Not Worth Fighting For",
          choices: ["He had serious doubts before he sent most of the troops", "He was sure that the war would be easy and quick to win", "He had no idea that there were any problems in Vietnam", "He wanted the public to know just what he was thinking"] },
        { q: "Why was counting bodies a bad way to measure the war?", ref: "A War Without a Front Line",
          choices: ["It rewarded high numbers, not true ones", "It took too long to write the numbers down", "It showed the public that America was losing", "It was against the rules of the United Nations"] },
        { q: "Why did investigators talk to Grandpa Richard's neighbors?", ref: "Grandpa Richard's Secret Job",
          choices: ["To find out if he could be trusted with secrets", "To find out if his neighbors wanted to join the Navy", "To teach his neighbors how to read the Navy's codes", "To ask his neighbors for a map of the Mekong Delta"] },
        { q: "What was unfair about the draft and voting?", ref: "Who Had to Go",
          choices: ["Men could be sent to war before they could vote", "Men who voted were not allowed to join the army", "Only men who had been to war were able to vote", "Only college students were allowed to be drafted"] },
        { q: "What did Mary Beth Tinker's case decide?", ref: "The Girl with the Armband",
          choices: ["Students keep their right to free speech at school", "Students must agree with the government at school", "Schools may never make rules about what students wear", "Schools must close whenever the country is at war"] },
        { q: "Why did the Tet Offensive shock Americans even though it was pushed back?", ref: "The Tet Offensive",
          choices: ["Leaders had just said the war was almost won", "Leaders had just said the war was already lost", "The attacks had happened in American cities", "The news had been hidden for several years"] },
        { q: "What did the secret papers reveal?", ref: "The Secret Papers",
          choices: ["Several presidents had misled the public about the war", "One general had started the war without telling anyone", "North Vietnam had offered to surrender years before", "Newspapers had made up most of their war stories"] },
        { q: "Why did American sailors push helicopters into the sea?", ref: "How It Ended",
          choices: ["Saving people mattered more than saving machines", "The helicopters were too old and rusty to fly again", "The enemy had hidden bombs inside the helicopters", "The sailors were angry at the pilots for landing there"] },
        { q: "Which fact is the best evidence against the domino theory?", ref: "Did the Dominoes Fall?",
          choices: ["Thailand and most of its neighbors never became communist", "Laos and Cambodia both became communist in the same year", "Vietnam was joined together under communist rule in 1975", "Many people left Vietnam in small boats when the war ended"] },
        { q: "What does the author most want you to understand from the last section?", ref: "Bad War, Good People",
          choices: ["You can be against a war and still respect those who served", "You should never question a war while soldiers are fighting", "You should blame the soldiers when a war turns out badly", "You can only honor soldiers if the war they fought was won"] }
      ],
      think: "Grandpa Richard was part of this war. If you could ask him three questions about his ship, his secret codes, or what he thought about the war, what would they be, and why?"
    }
  },
  {
    id: "cold-war-part-9",
    title: "The Cold War, Part IX: Handshakes and Close Calls",
    voice: "plain",
    intro: "In the 1970s, the Cold War began to thaw. Rivals played table tennis, signed treaties, and even shook hands in space. Then it froze again, harder than before. In the most dangerous year since the Cuban Missile Crisis, one of the bravest questions came from a 10 year old girl. This is Part IX of a ten part series about the Cold War.",
    sections: [
      { title: "The Wrong Bus", text: [
        "In April 1971, an American table tennis player named Glenn Cowan missed his bus at a tournament in Japan. So he climbed onto the next one. It was full of players from China, and everyone went quiet. The United States and communist China had hardly spoken for more than 20 years, and the Chinese players had been warned to be careful around Americans.",
        "Then the best player on the Chinese team, Zhuang Zedong, walked up and gave Cowan a gift, a silk picture of mountains. Photographers were waiting when the two of them stepped off the bus together. Within days, China had invited the American team to visit. People called it Ping Pong Diplomacy. Diplomacy means solving problems between countries by talking."
      ]},
      { title: "Nixon Goes to China", text: [
        "It wasn't all luck. Leaders on both sides had been looking for a way to start talking, and the bus gave them one. China and the Soviet Union were both communist, but they had become enemies, and in 1969 their soldiers had even shot at each other along the border. China wanted a new friend. America wanted the Soviets to worry.",
        "In February 1972, President Nixon flew to China and shook hands with its leaders. It surprised the whole world, because Nixon had become famous for being tough on communists. China gave America two giant pandas. America sent back two musk oxen, which are large, shaggy, and not nearly as cute."
      ],
        image: { file: "nixon-china-1972.webp", caption: "President Nixon shakes hands with Zhou Enlai, a top Chinese leader, on February 21, 1972. Pat Nixon is in the red coat.",
          alt: "Color photo of President Nixon shaking hands with a Chinese leader beside airplane stairs, while Pat Nixon stands nearby in a bright red coat", credit: "White House Photo Office, National Archives" } },
      { title: "The Big Thaw", text: [
        "The plan worked. Three months later, Nixon was in Moscow, signing a treaty with the Soviet leader, Leonid Brezhnev. For the first time, the two superpowers agreed to limit how many long range missiles they could have.",
        "This friendlier time is called détente (say day-TAHNT), a French word for loosening something that has been pulled too tight. The two sides were not friends, and they still had enough bombs to destroy each other. But they traded more, visited more, and talked more. It is harder to start a war with someone who picks up the phone."
      ]},
      { title: "A Handshake in Space", text: [
        "On July 17, 1975, an American Apollo and a Soviet Soyuz docked high above the Earth. The hatch opened, and two commanders shook hands. The American was Tom Stafford, who had played \"Jingle Bells\" on Gemini 6. The Soviet was Alexei Leonov, whose suit had swelled up on the first spacewalk.",
        "The crews had trained in each other's countries and had to learn each other's languages. They found that it worked best if the Americans spoke Russian and the Soviets spoke English. Leonov teased that Stafford, who came from Oklahoma, spoke a language of his own called Oklahomski."
      ],
        image: { file: "handshake-in-space-1975.webp", caption: "Tom Stafford, on the right, shakes hands with Alexei Leonov through the open hatch. The picture is grainy because it came from a movie camera.",
          alt: "Dark, grainy color photo of two men clasping hands through a round hatch between two spacecraft", credit: "NASA" } },
      { title: "Soup and a Sketch", text: [
        "At dinner, Leonov handed out tubes with vodka labels on them. The Americans were worried, because the whole world was watching. It was a joke. The tubes were full of beet soup.",
        "Leonov was also an artist. He had drawn pictures of the American crew, and he held them up for the camera. He and Stafford stayed friends for the rest of their lives."
      ],
        image: { file: "leonov-drawing-1975.webp", caption: "Alexei Leonov holds up his drawing of Tom Stafford. His name tag is written in both Russian and English.",
          alt: "Color photo of a smiling cosmonaut in a dark flight suit holding a pencil sketch of a man's face", credit: "NASA" } },
      { title: "The Spy Who Sold the Codes", text: [
        "The thaw didn't stop the spying. Remember how investigators checked on Grandpa Richard before he could handle the Navy's secret messages? Here is why it mattered so much.",
        "In 1967, a Navy communications man named John Walker walked into the Soviet embassy in Washington and offered to sell the keys to the Navy's codes. He wasn't angry at his country, and he didn't believe in communism. He wanted money. For about 17 years, the Soviets could read more than a million secret messages, and the Navy had no idea.",
        "Walker pulled in his best friend, his brother, and even his own son. In the end, his former wife called the FBI. In May 1985, agents followed him as he left a grocery bag full of secret papers beside a country road, and they arrested him. Thousands of people like Grandpa Richard had kept their promise. It took only one person who didn't."
      ],
        image: { file: "john-walker-ids.webp", caption: "John Walker's Navy card, passport, and driver's license. He didn't look like a movie spy, and that helped him.",
          alt: "Photo of a military ID card, a passport, and a driver's license, all showing the same bearded man with glasses", credit: "FBI" } },
      { title: "The Soviets Make the Same Mistake", text: [
        "In December 1979, Soviet troops invaded Afghanistan, the country on their southern border, to prop up a communist government that was falling apart. They expected it to be quick.",
        "It wasn't. Afghan fighters called the mujahideen (say moo-jah-hih-DEEN) knew every mountain and cave. They would attack and then disappear. The Soviet government told its people that things were going well, while soldiers came home in coffins. Does that sound familiar? Many people called it the Soviet Union's Vietnam."
      ],
        map: { file: "afghanistan-1979.svg", caption: "Afghanistan in 1979. The Soviet Union was just across its northern border.",
          alt: "Map showing Afghanistan bordered by the Soviet Union on the north, Iran on the west, and Pakistan on the south and east" } },
      { title: "The Enemy of My Enemy", text: [
        "This time, America was on the other side. It secretly sent money and weapons to the Afghan fighters, including missiles that one person could fire from the shoulder to bring down a helicopter.",
        "The war lasted more than nine years. About 15,000 Soviet soldiers died. So did somewhere around a million Afghans, and millions more had to leave their homes. The last Soviet troops drove out in February 1989.",
        "Then America mostly stopped paying attention. Afghanistan fell into a civil war, and in 1996 a harsh group called the Taliban took control of most of it. Winning against a rival is not the same as helping a country."
      ]},
      { title: "Hockey and the Olympics", text: [
        "The invasion ended the thaw. Even sports got pulled in. In February 1980, at the Winter Olympics in New York, a team of American college players faced the Soviet hockey team, which was the best in the world. The Americans won, 4 to 3. It was called the Miracle on Ice.",
        "That summer, the Olympics were held in Moscow. The United States and dozens of other countries refused to go. Four years later, the Soviets stayed away from the Olympics in Los Angeles. Many athletes had trained their whole lives for a chance that politicians took away."
      ]},
      { title: "The Scariest Year", text: [
        "In March 1983, President Ronald Reagan called the Soviet Union an evil empire. That September, a Korean passenger plane flew off course into Soviet airspace. A Soviet pilot shot it down, and all 269 people on board were killed. The Soviets denied it at first. A few weeks later came the false alarm that Stanislav Petrov wisely ignored.",
        "Then, in November, America and its allies held a practice drill called Able Archer. It rehearsed how they would launch nuclear weapons. Some Soviet leaders were afraid that it wasn't practice at all, and that a real attack was hiding inside the drill. They got some of their own forces ready. Historians still argue about how close it came. The drill ended, and nothing happened."
      ]},
      { title: "A Letter from a Ten Year Old", text: [
        "In the middle of all this fear, a fifth grader in Maine named Samantha Smith asked her mom a question. If everyone was so afraid of the new Soviet leader, Yuri Andropov, why didn't somebody just ask him if he wanted a war? Her mom said, \"Why don't you?\"",
        "So she did. She congratulated him on his new job and got right to the point. \"Are you going to vote to have a war or not?\" she wrote. A Soviet newspaper printed her letter, but no answer came. So she wrote again, to the Soviet ambassador, to ask why not.",
        "In April 1983, a long letter arrived from Andropov himself. He said that his people wanted peace. He compared her to Becky in \"Tom Sawyer,\" and he invited her to come and see for herself."
      ]},
      { title: "Just Like Us", text: [
        "That July, Samantha and her parents spent two weeks in the Soviet Union. At a summer camp by the Black Sea, she was offered a fancy place to stay. She chose to sleep in the dorm with nine Soviet girls instead. They swam, sang, and talked about clothes and music. She even had a phone call with Valentina Tereshkova, the first woman in space, and hung up on her by accident.",
        "Some Americans said that she was being used. They had a point. The Soviets showed her only the nice parts, and Andropov had once run the secret police. But something real happened too. Millions of Soviet people saw an American girl on television who laughed like their own kids. Samantha said that the Russians were \"just like us.\" She was 11 by then, and she had done something that armies couldn't."
      ],
        image: { file: "samantha-smith-1983.webp", caption: "Samantha Smith at Artek, the Soviet summer camp, in July 1983. She is wearing the camp uniform.",
          alt: "Black and white photo of a smiling girl with her hair pulled back, wearing a white uniform shirt and holding the strap of a small bag", credit: "RIA Novosti archive, image #793152 / Yuryi Abramochkin / CC-BY-SA 3.0 (cropped)" } },
      { title: "Reagan Thinks Again", text: [
        "Reagan learned how frightened the Soviets had been, and it surprised him. He had always thought of America as the good guy, and it had not occurred to him that they might truly expect an attack. In his diary that November, he wondered whether someone should tell them that no one was planning one.",
        "Two months later, he gave a speech with a different tone. He asked people to imagine a Soviet couple, Ivan and Anya, stuck in a waiting room during a storm with an American couple, Jim and Sally. Would they argue about governments? No, he said. They would talk about their children and their jobs.",
        "He was ready to talk. He just needed someone on the other side who was ready too. In March 1985, the Soviet Union got a new leader, and his name was Mikhail Gorbachev."
      ]}
    ],
    closing: "Again and again, the Cold War cooled down when somebody treated the other side as people: on a bus, in a spaceship, or in a letter from a girl who simply asked.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "Why was Zhuang Zedong's gift on the bus a brave thing to do?", ref: "The Wrong Bus",
          choices: ["His team had been warned to be careful around Americans", "He had spent all of his money on the silk picture", "The bus was not allowed to stop for any passengers", "He was afraid that Cowan would beat him at the tournament"] },
        { q: "Why did both China and America want to talk by 1972?", ref: "Nixon Goes to China",
          choices: ["Each saw the Soviet Union as a rival", "Each wanted to host the Olympic Games", "Each had just lost a war with Japan", "Each hoped to buy the other's pandas"] },
        { q: "Why did it surprise people that Nixon was the one who went to China?", ref: "Nixon Goes to China",
          choices: ["He was known for being tough on communists", "He was known for being afraid of airplanes", "He had never been interested in other countries", "He had promised never to leave Washington"] },
        { q: "Which of these is the best example of détente?", ref: "The Big Thaw",
          choices: ["Two rivals agree to limit their weapons and keep talking", "Two rivals stop speaking and close their borders to visitors", "One rival surrenders and gives all of its land to the other", "Two friends agree on everything and never have an argument"] },
        { q: "How did the crews of Apollo and Soyuz solve their language problem?", ref: "A Handshake in Space",
          choices: ["Each crew spoke the other crew's language", "Each crew spoke only its own language", "Both crews agreed to speak only in French", "Both crews used hand signals and drawings"] },
        { q: "What was John Walker's main reason for spying?", ref: "The Spy Who Sold the Codes",
          choices: ["He wanted to be paid", "He believed in communism", "He was forced to do it", "He wanted to end the war"] },
        { q: "How does John Walker's story help explain why investigators talked to Grandpa Richard's neighbors?", ref: "The Spy Who Sold the Codes",
          choices: ["One dishonest person could give away everyone's secrets", "The Navy believed that every neighbor was a Soviet spy", "John Walker had lived next door to Grandpa Richard", "The Navy needed the neighbors to help write its codes"] },
        { q: "Look at the map. Why might the Soviets have cared so much about Afghanistan?", ref: "The Soviets Make the Same Mistake",
          choices: ["It was right on their southern border", "It was their only way to reach the ocean", "It sat between Moscow and Washington", "It was the largest country in the world"] },
        { q: "How was the war in Afghanistan like the war in Vietnam?", ref: "The Soviets Make the Same Mistake",
          choices: ["A superpower got stuck fighting an enemy that could vanish", "A superpower won quickly and then went straight home", "Both wars were fought by the same American generals", "Both wars ended with a free and fair election"] },
        { q: "What does the author mean by saying that winning against a rival is not the same as helping a country?", ref: "The Enemy of My Enemy",
          choices: ["America helped beat the Soviets, but Afghanistan still suffered", "America beat Afghanistan, but the Soviets still helped it rebuild", "The Soviets won the war, but they still gave Afghanistan its land", "Afghanistan won the war, but it still wanted the Soviets to stay"] },
        { q: "Why was the Able Archer drill so dangerous?", ref: "The Scariest Year",
          choices: ["Some Soviets thought that it might be a real attack", "Some soldiers fired real missiles by accident", "Some allies had refused to take part in it", "Some planes had flown over the city of Moscow"] },
        { q: "What did Samantha do when her first letter was not answered?", ref: "A Letter from a Ten Year Old",
          choices: ["She wrote to the ambassador to ask why", "She flew to Moscow to ask him in person", "She decided that he must want a war", "She asked the president to write for her"] },
        { q: "Which sentence gives a fair view of Samantha's trip?", ref: "Just Like Us",
          choices: ["The Soviets used it to look good, but it also helped people", "The Soviets used it to look good, so it had no value at all", "The Soviets had no reason to invite her, so it was a mistake", "The Soviets showed her everything, so nothing was hidden"] },
        { q: "What did Reagan come to understand after 1983?", ref: "Reagan Thinks Again",
          choices: ["The Soviets were truly afraid of being attacked", "The Soviets had never built any nuclear weapons", "The Soviets had already decided to surrender", "The Soviets were not interested in what he said"] },
        { q: "What do Zhuang Zedong and Samantha Smith have in common?", ref: "Just Like Us",
          choices: ["Each reached out to the other side in a simple way", "Each won a famous contest in another country", "Each was sent on a secret trip by a president", "Each spoke several languages from an early age"] }
      ],
      think: "Samantha Smith was 10 when she wrote to the leader of the Soviet Union. If you could write one letter to any leader in the world today, who would it be, and what one question would you ask?"
    }
  },
  {
    id: "cold-war-part-10",
    title: "The Cold War, Part X: The Wall Comes Down",
    voice: "plain",
    // Read by COBOL with her think-about-it answer, never shown in the article.
    cobolNote: "NOTE FROM HER PARENTS (hidden from her): take no side on Roe v. Wade or on who won. Thich Quang Duc's death was a loss, never something to copy.",
    intro: "For more than 40 years, people wondered how the Cold War would end. Many were afraid that it would end with bombs. Instead, it ended with candles, a human chain, a mixed up press conference, and a border guard who had to make up his own mind. This is the last part of a ten part series about the Cold War.",
    sections: [
      { title: "The Man Who Tried to Fix It", text: [
        "When Mikhail Gorbachev became the Soviet leader in 1985, his country was in trouble. Store shelves were often empty. The arms race and the war in Afghanistan were eating up money. People had learned not to say what they really thought.",
        "Gorbachev was a communist, and he didn't want to end the Soviet Union. He wanted to repair it. He had two big ideas. One was glasnost, which means openness: people could begin to speak and print the truth. The other was perestroika, which means rebuilding: he would loosen the government's grip on business. He didn't know that once people are allowed to ask questions, it is very hard to make them stop."
      ]},
      { title: "The Cloud from Chernobyl", text: [
        "On April 26, 1986, a reactor exploded at the Chernobyl nuclear power plant in Ukraine, which was then part of the Soviet Union. Radioactive dust poured into the sky. Children in the town next door played outside for more than a day before anyone told their families to leave. They were told that it would be for a few days. They never moved back.",
        "The Soviet government said nothing to the world until workers in Sweden, hundreds of miles away, found radiation on the wind and asked where it was coming from. If this reminds you of what people in St. George, Utah, were told in 1953, it should. Secrets like that can happen in any country. Gorbachev was slow to speak up too, but the disaster convinced many people, and in time him, that hiding the truth was dangerous."
      ]},
      { title: "The Teenager in Red Square", text: [
        "In May 1987, a West German teenager named Mathias Rust, who had only about 50 hours of flying practice, took off from Finland in a small rented airplane. He flew hundreds of miles into the most heavily guarded sky on Earth, circled Moscow, and landed next to Red Square. People asked him for his autograph. He said that he was there for peace.",
        "He went to jail for more than a year, so don't try this. But the Soviet military was deeply embarrassed, and Gorbachev used the moment to fire some of the powerful men who were standing in the way of his changes."
      ]},
      { title: "Trust, but Verify", text: [
        "In June 1987, President Reagan stood near the Berlin Wall and called out to the Soviet leader: \"Mr. Gorbachev, tear down this wall!\" In private, the two men were learning to work together. They had met twice, argued hard, and kept on talking.",
        "On December 8, 1987, they signed a treaty that did something new. Earlier treaties had only put limits on missiles. This one got rid of a whole type of them, nearly 2,700 in all. Reagan liked to repeat an old Russian saying, \"Trust, but verify.\" It means that you can believe someone and still check. So each side agreed to let the other side's inspectors come and look."
      ],
        image: { file: "reagan-gorbachev-1987.webp", caption: "Mikhail Gorbachev, on the left, and Ronald Reagan sign the treaty at the White House on December 8, 1987.",
          alt: "Color photo of two men in dark suits sitting side by side at a long table, each signing a thick book, with American and Soviet flags behind them", credit: "White House Photographic Office" } },
      { title: "The Soviets Move to Utah", text: [
        "Guess where the Soviet inspectors went. In July 1988, a team of them landed in Salt Lake City. Their job was to watch a factory near Magna that had made rocket motors for one of the banned missiles. Thirteen schoolchildren were waiting at the airport with a banner that said, \"Utah Welcomes Soviets.\"",
        "The inspectors lived in West Jordan, in apartments built just for them. They took turns watching the factory gate, day and night, while Americans did the same thing at a factory in a Soviet city called Votkinsk. For years, people who had once been taught to fear each other were neighbors. The last inspectors didn't go home until 2001. West Jordan and Votkinsk even became sister cities."
      ]},
      { title: "Two Million People Hold Hands", text: [
        "In the past, when people in Eastern Europe asked for freedom, Soviet tanks had rolled in. Gorbachev made it known that he would not do that anymore. Everything began to change at once.",
        "In June 1989, Poland held an election that was partly free, and the communists lost badly. Hungary began to open its border with the West. On August 23, about two million people in Estonia, Latvia, and Lithuania joined hands. Their line ran for more than 400 miles across three countries that Stalin had taken by force. They called it the Baltic Way."
      ],
        image: { file: "baltic-way-1989.webp", caption: "Families in Lithuania stand in the Baltic Way on August 23, 1989. The line went on like this for more than 400 miles.",
          alt: "Black and white photo of men, women, and children standing side by side along a road, some holding hands, with two tall flags", credit: "Rimantas Lazdynas, CC BY-SA 3.0" } },
      { title: "One Man and the Tanks", text: [
        "It didn't go that way everywhere. That same spring, huge crowds, many of them students, filled Tiananmen Square in Beijing, China, to ask for more freedom. On the night of June 3, the government sent in the army. Soldiers killed hundreds of people, and perhaps many more.",
        "On June 5, a line of tanks rolled down the wide street beside the square. A man in a white shirt, carrying what looked like shopping bags, walked out and stood in front of them. The first tank tried to go around him. He stepped in front of it again. He even climbed up on it and seemed to talk to the crew. Then some people hurried him away. Nobody knows for certain who he was or what happened to him, so the world calls him Tank Man. The government that he stood up to is still in power, and it works hard to keep people in China from seeing his picture."
      ]},
      { title: "Candles in Leipzig", text: [
        "In the East German city of Leipzig, people had been meeting in a church every Monday to pray for peace. Then they started marching. On October 9, 1989, about 70,000 people filled the streets, even though the city was full of armed police.",
        "They had good reason to be afraid. They knew what had happened in Beijing four months earlier. But they carried candles and shouted, \"We are the people!\" and \"No violence!\" It takes two hands to hold a candle and keep it from blowing out, so you can't throw a rock. The police did not shoot. After that night, everyone knew that the government was losing its power to frighten them."
      ]},
      { title: "The Worst Press Conference Ever", text: [
        "One month later, on November 9, East Germany's leaders decided to make it a little easier to travel. People would have to apply first, and it would start the next day. They handed a note about it to a spokesman named Günter Schabowski, just before he spoke to reporters on live television. He hadn't been at the meeting, and he hadn't read the note carefully.",
        "He read it out loud. A reporter asked when it would start. Schabowski shuffled his papers, looked confused, and said, \"Immediately, without delay.\" Oops. All over East Berlin, people stared at their televisions, looked at each other, and put on their coats."
      ]},
      { title: "The Night the Gate Opened", text: [
        "Thousands of people rushed to the crossing points. The guards had no orders and no idea what was going on. At one gate, an officer named Harald Jäger called his bosses again and again, and nobody would give him a clear answer. The crowd kept growing and shouting, \"Open the gate!\" He had worked at the border for many years. He knew that if someone panicked, people would be hurt.",
        "At about 11:30 that night, on his own, he ordered the gate opened. People poured through, laughing and crying. Strangers hugged. Families who had been apart for 28 years found each other. Over the next days, people climbed on top of the Wall, danced on it, and broke off pieces with hammers. Less than a year later, on October 3, 1990, East and West Germany became one country again."
      ],
        image: { file: "berlin-wall-falls-1989.webp", caption: "People stand on top of the Berlin Wall in November 1989. The sign says, \"Attention! You are now leaving West Berlin.\" Somebody has painted a joke on it in German: \"How?\"",
          alt: "Color photo of a crowd standing shoulder to shoulder on top of the graffiti covered Berlin Wall, pulling another man up, with the columns of the Brandenburg Gate behind them", credit: "Sue Ream, CC BY 3.0" } },
      { title: "Fifteen Countries from One", text: [
        "In August 1991, a group of Soviet officials tried to stop the changes. They locked Gorbachev in his vacation house and sent tanks into Moscow. Boris Yeltsin, the president of Russia, climbed up on one of the tanks and told the people not to give in. Crowds surrounded the building to protect it, and many of the soldiers refused to attack. In three days, it was over.",
        "But so was the Soviet Union. One after another, its republics declared that they were independent. On December 25, 1991, Gorbachev resigned on television, and the red Soviet flag came down from the Kremlin for the last time. The biggest country in the world had turned into fifteen."
      ],
        map: { file: "fifteen-countries-1991.svg", caption: "The Soviet Union became fifteen countries in 1991. Russia is so big that part of it doesn't fit on this map.",
          alt: "Map showing the fifteen countries that came from the Soviet Union in different colors, with Russia the largest and smaller countries along its western and southern edges" } },
      { title: "Who Won?", text: [
        "People still argue about why it ended. Some give the credit to Reagan, for being tough and then being willing to talk. Some give it to Gorbachev, who could have sent in the tanks and didn't. Some point to the Soviet economy, which simply couldn't keep up. Others say that the real heroes were ordinary people with candles.",
        "Good historians usually say that it took all of these. Not everyone was happy, either. Many Russians lost their jobs and savings in the 1990s, and some felt that their country had been humiliated."
      ]},
      { title: "Does Protest Work?", text: [
        "A protest is a way to say no in public when you don't have the power to decide something yourself. It can be a march, a song, or a black armband. In America, the First Amendment protects it. But does it work? The honest answer is sometimes.",
        "In August 1963, about 250,000 people marched in Washington, D.C., for the rights of Black Americans. The next year, a new law made it illegal to keep people out of places like restaurants and hotels because of their race. That was a huge victory. The marches against the Vietnam War are harder to judge. President Nixon said that they wouldn't change his mind, the war went on for years, and historians still argue about how much they helped.",
        "Some protests come at a terrible cost. In 1963, Buddhists in South Vietnam protested because their government treated them unfairly. A monk named Thich Quang Duc ended his own life in public, and people around the world were shocked and sad. That government fell a few months later, for many reasons, but the war lasted 12 more years, and nobody could give him back to the people who loved him. Most of the people who changed things in this series did it by living, and by coming back the next day."
      ],
        image: { file: "pentagon-flower-1967.webp", caption: "Remember this one from Part VIII? A protester offers a flower to military police at the Pentagon in October 1967.",
          alt: "Color photo of a young woman in a white hat and striped sweater holding out a red flower to a line of helmeted military police", credit: "Albert R. Simpson, U.S. Army, National Archives" } },
      { title: "When Both Sides March", text: [
        "Protest doesn't belong to one side. In 1973, in a case called Roe v. Wade, the Supreme Court decided that the Constitution protected a woman's right to have an abortion, which means ending a pregnancy. Many Americans believed that this protected a woman's freedom to make decisions about her own body and her own life. Many others believed that an unborn baby is a human life, and that the law should protect it.",
        "People who disagreed with the decision marched in Washington nearly every January for almost 50 years. People who agreed with it marched too. Both sides also voted, went to court, and worked to elect leaders who thought the way they did. In 2022, the Supreme Court overturned Roe v. Wade and left the question to the states. One side celebrated, the other side was heartbroken, and both are still marching. A crowd can show you how much people care. It can't tell you who is right. You have to listen, check the facts, and think for yourself."
      ]},
      { title: "What Protest Can Do", text: [
        "Two researchers studied more than 300 big movements from 1900 to 2006. The peaceful ones succeeded about twice as often as the violent ones. But even the peaceful ones fell short almost half of the time.",
        "A protest almost never wins all by itself. What it can do is make a problem hard to ignore, and show people who feel alone that they aren't. After that, somebody still has to vote, write a law, or open a gate. In Leipzig, the police didn't shoot. In Beijing, the soldiers did. The people in both crowds were just as brave."
      ]},
      { title: "What Is Left", text: [
        "The end of the Cold War didn't fix everything. Thousands of nuclear weapons still exist. Some of the treaties that Reagan and Gorbachev worked for have ended. In 2022, Russia invaded Ukraine, and a terrible war began in a place that had been free for only about 30 years. The story isn't finished.",
        "Think back over all ten parts. A pilot dropped candy to children who had been his enemies. A Soviet officer decided not to believe his computer. A cosmonaut and an astronaut shared soup. A girl your age wrote a letter. Your Grandpa Richard kept a secret. The Cold War was run by presidents and generals, but over and over, it was one person, doing one brave or careful thing, who kept it from ending badly."
      ]}
    ],
    closing: "The Cold War began in the shadow of a bomb, and it ended with people standing on top of a wall, reaching down to pull each other up.",
    test: {
      pass: 12, outOf: 15, points: 4,
      questions: [
        { q: "What did Gorbachev want to do when he became the Soviet leader?", ref: "The Man Who Tried to Fix It",
          choices: ["Repair the Soviet Union, not end it", "Break the Soviet Union into fifteen parts", "Win the arms race against America", "Bring back the way Stalin had ruled"] },
        { q: "How were Chernobyl and the 1953 fallout over St. George alike?", ref: "The Cloud from Chernobyl",
          choices: ["People in danger were not told the truth in time", "People in danger were moved away within the hour", "Both were caused by the same kind of power plant", "Both were kept secret by the leaders of Sweden"] },
        { q: "Which of these is an example of \"trust, but verify\"?", ref: "Trust, but Verify",
          choices: ["You believe your friend did her share, and you still look it over", "You believe your friend did her share, so you never look at it", "You think your friend is lying, so you refuse to work with her", "You do all of the work yourself and tell your friend about it"] },
        { q: "Why did Soviet inspectors come to live in Utah?", ref: "The Soviets Move to Utah",
          choices: ["To make sure banned missile parts weren't being made", "To learn how to build a better kind of rocket motor", "To teach Russian to the schoolchildren of Magna", "To hide from the new government back in Moscow"] },
        { q: "What was the biggest reason that 1989 turned out differently from earlier protests in Eastern Europe?", ref: "Two Million People Hold Hands",
          choices: ["Gorbachev would not send in Soviet tanks", "The protesters had better weapons than before", "The United States Army came to help them", "The Wall had already been taken down"] },
        { q: "What does the story of Tank Man show about protest?", ref: "One Man and the Tanks",
          choices: ["A brave act can be remembered even if it doesn't win", "A brave act will always force a government to give up", "A protest only matters if a big crowd comes to join it", "A protest only matters if we learn the person's name"] },
        { q: "How did carrying candles help the marchers in Leipzig?", ref: "Candles in Leipzig",
          choices: ["It showed that they had not come to fight", "It kept them warm on a very cold night", "It made it hard for the police to see them", "It was a signal to begin the attack"] },
        { q: "Why was Harald Jäger's decision so important?", ref: "The Night the Gate Opened",
          choices: ["With no clear orders, he chose the way that kept people safe", "With clear orders to open the gate, he did what he was told", "He had planned for years to help people escape from the East", "He was the only guard who had a key to the Berlin Wall"] },
        { q: "Look at the picture of the Wall. Why is the word \"How?\" on the sign a joke?", ref: "The Night the Gate Opened",
          choices: ["The sign says you're leaving, but a wall is in the way", "The sign says to stop, but there is nothing behind it", "The sign was written in a language nobody could read", "The sign was pointing people toward the wrong city"] },
        { q: "How did the plan of the officials who tried to take over in August 1991 backfire?", ref: "Fifteen Countries from One",
          choices: ["They wanted to save the Soviet Union, but they sped up its end", "They wanted to end the Soviet Union, but they made it stronger", "They wanted to help Gorbachev, but they helped Reagan instead", "They wanted to leave Moscow, but the crowds wouldn't let them"] },
        { q: "Look at the map. Which of these countries was once part of the Soviet Union?", ref: "Fifteen Countries from One",
          choices: ["Ukraine", "Poland", "Germany", "Afghanistan"] },
        { q: "Why does the article say that protest works only \"sometimes\"?", ref: "Does Protest Work?",
          choices: ["Some protests led to new laws, and others are hard to judge", "Protests worked in Europe, but they never worked in America", "Protests only work when the president agrees with the crowd", "Some protests were large, but none of them changed anything"] },
        { q: "What do the marches about Roe v. Wade show?", ref: "When Both Sides March",
          choices: ["People who disagree can both use protest to be heard", "The side with the bigger crowd is the side that is right", "The Supreme Court has to do what the marchers tell it", "Once the Supreme Court decides, people stop protesting"] },
        { q: "According to the article, what usually has to happen after a protest for things to change?", ref: "What Protest Can Do",
          choices: ["Someone has to act, such as by voting or writing a law", "Everyone has to go home and wait for things to get better", "The protesters have to become more violent to be noticed", "The newspapers have to agree about which side was right"] },
        { q: "What idea do the candy pilot, the Soviet officer, and Samantha Smith all support?", ref: "What Is Left",
          choices: ["One person's choice can make a big difference", "Only presidents and generals can change history", "It is safest to wait for someone else to act", "Wars are always won by the side with more bombs"] }
      ],
      think: "You have finished all ten parts. What does protest mean to you now? Pick one protest from this series and explain what it changed, what it didn't change, and whether you would have joined it."
    }
  }
];

// Tests that were retired, so the points she earned on them still have a name in the weekly email.
export const RETIRED = { 'exam:cobol': 'COBOL history test' };
