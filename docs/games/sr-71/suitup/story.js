// Everything the player reads while suiting up. Facts are sourced in README.md.
export const STEPS = [
  { shot: 'suit', title: 'Dressed for the Edge of Space', next: 'Lock on the gloves', text: [
    'Today you will fly about 16 miles up. The air there is far too thin to breathe, so ordinary clothes are not enough. You need a pressure suit.',
    'It has six layers. One is a rubber layer that holds air like a balloon. Another is a net that stops the balloon from getting too big.'] },
  { shot: 'gloves', title: 'Sealed In', next: 'Lower the helmet', text: [
    'Metal rings lock the gloves to the sleeves, so no air can leak out.',
    'You can\'t put this suit on by yourself. Trained helpers dress you and check every seal.'] },
  { shot: 'helmet', title: 'Pure Oxygen', next: 'Meet your instructor', text: [
    'The helmet locks onto a ring at your neck, and the clear window swings shut. From now on you breathe pure oxygen.',
    'This clears a gas called nitrogen out of your blood. If you went up without doing this, the nitrogen could make bubbles in your body, like opening a bottle of soda. U-2 pilots breathe oxygen for a whole hour before they take off.'] },
  { shot: 'dog', title: 'Your Instructor', next: 'Test the suits', text: [
    'Every new pilot flies with an instructor. Yours is a Welsh terrier, with a suit in the same mint green. The clear helmet leaves room for the beard.',
    'Dogs really have flown higher than this. In 1960 the Soviet Union sent two, named Belka and Strelka, around the Earth 17 times. They came home safe.'] },
  { shot: 'test', title: 'The Squeeze Test', next: 'Walk to the jet', text: [
    'Now the suits fill with air. Watch them swell and go stiff.',
    'Above about 63,000 feet, the air presses on you so weakly that water boils at the temperature of your body. If the cockpit ever lost its air, the suit would fill in an instant and press back.'] },
  { shot: 'walk', title: 'Your Own Cool Air', next: 'Climb in', text: [
    'A sealed suit gets hot fast. The box in your hand blows cool air through it until you plug into the jet. Look at the nose of the jet: somebody painted your instructor there.',
    'Do you look like an astronaut? You should. The first four Space Shuttle crews wore suits based on this one.'] },
  { shot: 'crew', title: 'Instructor Aboard', next: 'Go up high', text: [
    'The training Blackbird, the SR-71B, has a second cockpit, raised up behind the pilot so the instructor can see ahead.',
    'That seat is taken. To check on your instructor while you fly, tap the view button until it says Instructor.'] },
  { shot: 'high', title: 'Almost Space', ladder: true, text: [
    'This is you at 85,000 feet. The sky is nearly black at noon, and you can see the Earth curve. Almost all of the air is below you.',
    'U-2 spy plane pilots fly up here too, in a suit much like yours. You are not quite in space. But you are dressed for it. Down comes the sunshade.'] }
];
// Heights for the drawing beside the last step, in feet. Marks are to scale; nudge moves a label (not its mark) up by that many pixels.
export const LADDER = [
  { feet: 328000, name: 'Space begins', note: '62 miles' }, { feet: 85000, name: 'You, in the SR-71', note: '16 miles', you: true, nudge: 7 }, { feet: 70000, name: 'U-2', note: '13 miles', nudge: -2 },
  { feet: 35000, name: 'Airliner', note: '7 miles' }
];
