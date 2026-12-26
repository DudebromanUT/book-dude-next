// Everything the player reads around the two bomber flights. Written for a 10-year-old. Sources: SOURCES.md, "Hanoi, 1972".
// Dude's rule for real missions: be honest about what happened, including who was killed on the ground.
const BOMBER = { title: 'The B-52', text: [
  'The B-52 is as wide as a 14-story building is tall. It has eight engines and a crew of six. It first flew in 1952, and the Air Force still flies it today.',
  'It was built to carry nuclear bombs to the Soviet Union, so that nobody would dare to start a nuclear war. It never dropped one in a war. But it dropped millions of ordinary bombs.',
  'It feels nothing like a Blackbird. It is heavy and slow to turn, so steer early and gently.'
] };
export const RANGE_PAGES = [
  BOMBER,
  { title: 'How a Bomb Falls', text: [
    'A bomb does not fall straight down. When it leaves the plane it is already moving as fast as the plane, so it keeps going forward while it falls.',
    'That means you have to let go miles before the target. The Bombsight does the math. Its cross shows where your bombs would land if you dropped them right now.'
  ] },
  { title: 'Bomb School', text: [
    'Fly west over the Great Salt Lake to the North Range, near Lakeside. Your bombs are real ones, and old fuel tanks wait at each of the three targets. Hit them well!',
    'Fly at the target and keep her steady. The Bombsight comes up by itself. Steer until the target runs into the cross, then tap Drop.',
    'The North Range is a real bombing range, and Clover Control really is its voice on the radio. The big circle is a real one. The other two targets are made up.'
  ] }
];
export const RANGE_NOTES = {
  ring: { title: 'The Big Circle', text: 'This is a real bombing circle on the range. Rings like these let crews measure how far off they were. B-52s still practice in Utah. In January 2013 their bombs rattled windows from Bountiful to West Point.' },
  runway: { title: 'The Practice Runway', text: 'A long, thin target is easy to hit if you fly along it and hard if you fly across it. That is why bombers lined up with runways and train tracks.' },
  convoy: { title: 'The Old Trucks', text: 'This is the smallest target. From four miles up, one degree of wrong heading is enough to miss it.' }
};
export const RANGE_THINK = 'You had clear skies, daylight and nobody shooting. How much harder would it be at night, through clouds, with missiles coming up?';

export const HANOI_PAGES = [
  { title: 'A Hot Part of the Cold War', text: [
    'In the Cold War, the United States and the Soviet Union never fought each other directly. But they took sides in other countries\' wars. The biggest was in Vietnam.',
    'Communist North Vietnam wanted to rule the whole country. The Soviet Union and China gave it weapons. The United States fought beside South Vietnam.',
    'By December 1972 the war had gone on for years, and millions of people had died. A peace deal was close. Then the talks broke down.'
  ] },
  { title: 'The Christmas Bombing', text: [
    'President Nixon sent B-52s to bomb around Hanoi, North Vietnam\'s capital. They came night after night for 11 days, with a stop at Christmas.',
    'Some Americans thought it was the way to end the war. Many people around the world, and in America, thought it was cruel.',
    'Tonight is December 26. After the Christmas stop, 120 bombers are going at once. They will come from different directions and all strike within about 15 minutes.'
  ] },
  BOMBER,
  { title: 'Missiles', text: [
    'Hanoi was guarded by Soviet S-75 missiles, the same kind that shot down U-2 spy planes. A Blackbird can outrun them. A B-52 can\'t.',
    'So B-52s flew in threes, close together. Each had jammers, which fill the enemy\'s radar with noise, and three together hid each other. That is why crews were ordered not to dodge on the way to the target.',
    'When a missile comes up, tap Jammer and hold her steady.'
  ] },
  { title: 'Your Mission', text: [
    'Your target is the rail yard at Kinh No, just north of Hanoi. Trains there carried weapons and supplies. There are homes all around it.',
    'Real crews were ordered to bring their bombs back if they were not completely sure they were on target. You have the same order. If you are not lined up, don\'t drop.',
    'B-52s really did bomb Kinh No that night. This game shortens the trip, and the map and the homes are only a sketch of the real place.'
  ] }
];
export const HANOI_NOTES = { kinhno: { title: 'Kinh No Rail Yard', text: 'Planes flew over in daylight to photograph what the bombs had hit, just as your Blackbird did over Libya. Each dark spot is one of your bombs.' } };
export const HANOI_DEBRIEF = [
  { title: 'What Happened That Night', text: [
    'On the real December 26, bombs did not only hit rail yards. Some fell on Kham Thien, a crowded shopping street in Hanoi. About 280 people were killed there and about 290 were hurt. Many were women and children.',
    'Two B-52s were lost that same night.'
  ] },
  { title: 'Counting the Cost', text: [
    'North Vietnam counted at least 1,624 ordinary people killed in Hanoi and the port of Haiphong during the 11 days. Bombs also hit Bach Mai, the city\'s big hospital, and killed about 30 doctors, nurses and other workers.',
    'The United States lost 15 B-52s. More than 30 of their crew members were killed or never found. About the same number were captured.'
  ] },
  { title: 'Did It Work?', text: [
    'The talks started again, and a peace agreement was signed on January 27, 1973. American leaders said the bombing had brought North Vietnam back to the table. North Vietnam said the bombing had nothing to do with it. Historians still argue about it.',
    'American soldiers went home. But the peace didn\'t last. North and South Vietnam went on fighting until 1975, when the North won.'
  ] }
];
export const HANOI_THINK = 'The crews were told to avoid homes and hospitals, and to bring their bombs home if they weren\'t sure. Homes and a hospital were still hit. How can that happen? And who is responsible when it does?';
