// Everything the player reads before and after the Soviet flight. Written for a 10-year-old who has read "The Cold War, Part VI".
// Facts were checked against the sources in SOURCES.md. If the article that unlocks the game changes, change only OPENING.
export const OPENING = { title: 'Proof from the Sky', text: [
  'In October 1962, photographs from a U-2 spy plane showed the world that there were Soviet missiles in Cuba. Pictures were proof that no one could talk their way around.',
  'But the U-2 was slow. One had been shot down over the Soviet Union in 1960, and another over Cuba in 1962. America wanted a plane that could fly higher and much, much faster.'
] };
// These two pages are shared by every mission.
export const BLACKBIRD = { title: 'Meet the Blackbird', text: [
    'The SR-71 Blackbird flew more than three times the speed of sound, about 16 miles up. It carried two people: a pilot, and an officer in the back seat who ran the cameras.',
    'It had no guns and no bombs. Its job was to look. Twelve were lost in accidents, but no enemy ever shot one down.'
  ] };
export const MISSILE = { title: 'If a Missile Comes', text: [
    'You will see a warning. Stay high, go to full power, turn gently, and switch on the jammer, which confuses the missile\'s radar.',
    'The missile has to guess where you will be when it arrives. Every mile you race ahead makes its guess worse.'
  ] };
export const BRIEFING = [
  BLACKBIRD,
  { title: 'Why Look?', text: [
    'During the Cold War, the United States and the Soviet Union raced to build nuclear weapons. Each side was afraid of falling behind, so each built more, and that scared the other side into building more too. This was called the arms race.',
    'Guessing made it worse. When people don\'t know, they often imagine the worst. A clear photograph could show what was really there.'
  ] },
  { title: 'Your Mission', text: [
    'Take off, fill up from a flying tanker, climb to the edge of space, and photograph three places: a submarine harbor, a bomber airfield, and a field of missile silos. Then land and pop the parachute.',
    'This mission is made up, and so are the places. Real Blackbirds did not make flights like this into the Soviet Union. They flew along its coast and looked in from the side.'
  ] },
  MISSILE
];
export const SITE_NOTES = {
  harbor: { title: 'Submarine Harbor', text: 'Submarines could hide under the ocean for months with nuclear missiles on board. No one could be sure of finding them all, so no one could hope to win by attacking first.' },
  airfield: { title: 'Bomber Airfield', text: 'Bombers were slow compared to missiles, but they could be called back. Counting them mattered. In the 1950s, American leaders feared that the Soviets were building far more bombers. By 1960, U-2 photos had shown that they weren\'t.' },
  silos: { title: 'Missile Silos', text: 'A silo is a deep hole with a heavy lid and a missile inside. A missile could cross the world in about half an hour, and it could not be called back. That left leaders very little time to think.' }
};
export const DEBRIEF = [
  { title: 'What the Pictures Were For', text: [
    'At the highest point, in the 1980s, the world had about 70,000 nuclear weapons. Today there are about 12,000. That is far fewer, and still a great many.',
    'Leaders on both sides signed treaties to limit these weapons. A treaty only works if each side can check on the other, and pictures from high above were one way to check. Looking carefully helped make it safer to stop building.'
  ] }
];
export const THINK = 'If you could show one of your photos to the leaders of both countries, which would you pick, and what would you say?';
