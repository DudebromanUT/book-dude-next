// What the terrier in the back seat says, and when. No graphics, tested in Node.
// Each entry: lines to pick from, how much it matters (3 interrupts, 1 waits), and the shortest gap in seconds before the same thing is said again.
export const LINES = {
  waiting: { p: 1, gap: 90, text: ['Engines are running, pilot. So is my tail.', 'Any time you like. I have already sniffed the whole cockpit.'] },
  takeoff: { p: 2, gap: 60, text: ['Wheels up! That was a proper leap.', 'We are off the ground. Ears back!', 'And up we go. Good pilot.'] },
  gear: { p: 3, gap: 40, text: ['Our paws are still down. Tap Gear.', 'The wheels are still out. Fold them away before we go faster.'] },
  gearUpLow: { p: 3, gap: 40, text: ['We are low and slow. If you mean to land, put the wheels down.'] },
  sound: { p: 1, gap: 300, text: ['Faster than sound! They will hear that in the next county.', 'Mach 1. I just barked, and we left it behind.'] },
  mach3: { p: 1, gap: 300, text: ['Mach 3. Head out of the window? Better not.', 'Mach 3! A squirrel would have no chance.'] },
  high: { p: 1, gap: 600, text: ['Look up. The sky is nearly black, and it is the middle of the day.'] },
  strain: { p: 3, gap: 15, text: ['She is creaking! Power back, air brake out!', 'Too fast down here! Slow her down!'] },
  saved: { p: 2, gap: 30, text: ['Phew. I may have chewed my seat belt.', 'Nicely saved. My fur is standing up.'] },
  unstart: { p: 3, gap: 20, text: ['Whoa! Feel which way she swings. That is the dead one.', 'That bang was an engine. Stay calm, and look which way the nose went.'] },
  relit: { p: 2, gap: 20, text: ['Both engines back. Good girl. The jet, I mean. You too.', 'That is the stuff. Two engines, four paws, all working.'] },
  bank: { p: 1, gap: 120, text: ['That is a steep turn. My water bowl has left us.', 'Steep! I am looking straight down at the ground.'] },
  low: { p: 2, gap: 75, text: ['We are low enough to chase cows.', 'Very low! I can smell the grass.'] },
  pullup: { p: 3, gap: 12, text: ['Ground! Ground! Pull up!', 'Up! Up! Up!'] },
  slow: { p: 3, gap: 30, text: ['We are getting slow. More power, please.', 'She is running out of speed. Push the power up.'] },
  lowfuel: { p: 2, gap: 120, text: ['The fuel is low. Mine too. Look for the tanker, or somewhere to land.'] },
  fuelled: { p: 2, gap: 120, text: ['A full tank. I had a biscuit as well.'] },
  soft: { p: 2, gap: 10, text: ['I did not even wake up. Perfect landing.', 'Soft as a dog bed. Beautiful.'] },
  firm: { p: 2, gap: 10, text: ['Down in one piece. Good landing.', 'That will do nicely. Drag chute, then brakes.'] },
  hard: { p: 2, gap: 10, text: ['Oof. We have landed. I felt that in my whiskers.'] },
  ringsGood: { p: 1, gap: 18, text: ['Lovely line. Keep it there.', 'Straight through, like a dog through a cat door.', 'Good. Now look ahead to the next one.'] },
  ringsMiss: { p: 2, gap: 12, text: ['Missed it. Never mind, look for the next one.', 'Never mind. Ease the power back and she turns tighter.'] },
  ringsDone: { p: 2, gap: 5, text: ['That was the best walk of my life.'] },
  migs: { p: 2, gap: 60, text: ['I smell visitors. Burners, please!', 'Those are not friends. Run!'] },
  missile: { p: 3, gap: 14, text: ['Here it comes. Turn hard, and hold it!', 'Missile! Stick all the way over, and keep it there!'] },
  dodged: { p: 2, gap: 8, text: ['Missed us! Catch THAT, I said.', 'Gone! Now climb while they are sulking.'] },
  gotaway: { p: 2, gap: 5, text: ['Nobody catches a Blackbird. Or a terrier.'] },
};
/** Quiet moments in free flight only. The facts are true; the rest is terrier. */
export const CHAT = {
  fast: ['Our skin is hotter than a kitchen oven right now. Noses off the glass.', 'This jet grows a few inches longer when it gets hot. I only grow after dinner.', 'Real crews warmed their food by holding the tube against the hot window.', 'Some of the titanium in this jet was bought in secret from the Soviet Union, the very country it was built to spy on.', 'We cross a whole town in the time it takes me to scratch one ear.'],
  slow: ['On the ground this jet drips fuel. The gaps close up when it gets hot. I blame nobody.', 'I am the instructor. You can tell by the goggles.', 'Nice view. Not one squirrel, though.', 'If you want a challenge, there are canyons to run. Tap Pause and see.', 'One Blackbird flew from Los Angeles to Washington in 64 minutes. I have had longer naps.'],
};
/** Decides whether something gets said. `now` is in the player's own seconds. */
export function createTalker(random = Math.random) {
  const last = {}, used = {}; let busyUntil = 0, level = 0, spoke = -1e9, seen = { fast: [], slow: [] };
  const pick = (list, key) => { const u = used[key]; let i = Math.floor(random() * list.length); if (list.length > 1 && i === u) i = (i + 1) % list.length; used[key] = i; return list[i]; };
  const start = (text, p, now) => { level = p; spoke = now; busyUntil = now + 2.2 + text.length * 0.055; return { text, secs: busyUntil - now, urgent: p === 3 }; };
  return {
    say(key, now) {
      const L = LINES[key]; if (!L || now - (last[key] ?? -1e9) < L.gap) return null; if (now < busyUntil && L.p <= level) return null; if (L.p === 1 && now - spoke < 8) return null;
      last[key] = now; return start(pick(L.text, key), L.p, now);
    },
    /** Each remark once, until all have been said. */
    chat(kind, now, wait = 45) {
      if (now < busyUntil || now - spoke < wait) return null; if (seen[kind].length >= CHAT[kind].length) seen[kind] = []; const left = CHAT[kind].map((_, i) => i).filter(i => !seen[kind].includes(i)), i = left[Math.floor(random() * left.length)]; seen[kind].push(i); return start(CHAT[kind][i], 1, now);
    },
    hush() { busyUntil = 0; level = 0; },
  };
}
