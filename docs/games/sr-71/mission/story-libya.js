// Everything the player reads around the Libya mission. Written for a 10-year-old. Sources: SOURCES.md, "Libya, 1986".
import { BLACKBIRD, MISSILE } from './story.js';
export const LIBYA_PAGES = [
  { title: 'A Bomb in Berlin', text: [
    'It is April 1986. Berlin is a city cut in two by a wall. West Berlin is free. East Berlin belongs to a communist country, East Germany.',
    'On April 5, a bomb went off in a West Berlin dance club where American soldiers liked to go. It killed two American soldiers and a Turkish woman, and hurt more than 200 people. Attacking ordinary people to frighten others is called terrorism.',
    'American leaders said secret messages showed that Libya, a country in North Africa, was behind it.'
  ] },
  { title: 'The Strike', text: [
    'Libya\'s ruler was Muammar Khaddafi. Ten days after the bomb, President Reagan sent planes to strike five places in and around two Libyan cities, Tripoli and Benghazi. They attacked at two in the morning. One target was the walled base where Khaddafi lived. He survived.',
    'France and Spain would not let the American jets from England cross their land. So the crews flew the long way around, about 6,000 miles there and back.'
  ] },
  BLACKBIRD,
  { title: 'Your Mission', text: [
    'It is the morning after. Did the bombs hit what they were aimed at? Nobody will know for sure until someone looks. That is your job.',
    'Fill up from the tanker, then race over Libya and photograph three places: Benina airfield near Benghazi, Tripoli airfield, and a training camp called Sidi Bilal.',
    'Real Blackbirds did fly from England to photograph Libya that week. This game shortens the trip and simplifies the map.'
  ] },
  { title: MISSILE.title, text: [...MISSILE.text, 'On the real flight, warning lights came on in the cockpit, but the crew never saw a missile. In this game, you will.'] }
];
export const LIBYA_NOTES = {
  benina: { title: 'Benina Airfield', text: 'Look for black burn marks and broken shapes where jets were parked. Navy planes struck here so that Libyan fighters could not take off and chase the others. Many of the jets here were MiGs, which were built in the Soviet Union.' },
  tripoli: { title: 'Tripoli Airfield', text: 'The big planes here carried cargo and soldiers. Compare the whole ones with the burned ones. Counting them is how photo experts worked out what the strike had done.' },
  sidibilal: { title: 'Sidi Bilal Camp', text: 'The United States said that people were trained for attacks here. Look for roofs with holes, and for round craters where bombs landed in the sand and hit nothing.' }
};
export const LIBYA_DEBRIEF = [
  { title: 'What Photos Leave Out', text: [
    'Some bombs missed. They fell on a neighborhood in Tripoli, and ordinary people were killed there. Reports of how many Libyans died in the whole strike range from about 40 to 60. Two American airmen also died when their jet was lost.',
    'Khaddafi said that his adopted baby daughter was killed too. That is disputed. In 2011, reporters found signs that she was still alive.',
    'A photo from 15 miles up shows buildings and planes. It does not show people. Good leaders have to remember that when they look at one.'
  ] },
  { title: 'A Customer, Not an Ally', text: [
    'Most of Libya\'s weapons came from the Soviet Union. So why didn\'t the Soviets fight back? Libya was more like a customer than an ally. The two had talked about a friendship treaty, but it was dropped. Nobody had promised to fight for Khaddafi.',
    'He wasn\'t a communist, either. He wrote his own Green Book, which turned down both communism and capitalism. The Soviets answered the strike with angry words and canceled one meeting.'
  ] },
  { title: 'The Secret Files', text: [
    'The real Cold War clue was in Berlin. In 1989 the Wall came down, and later the files of East Germany\'s secret police, the Stasi, were opened. They helped lead investigators to the bombers, and they listed one of the bombers as a Stasi agent.',
    'In 2001, a court sent four people to prison. The judge said Libya\'s secret service and workers at its embassy in East Berlin had planned the bombing. But the court did not find proof that Khaddafi himself gave the order.'
  ] }
];
export const LIBYA_THINK = 'It took 15 years to prove in court who set the bomb, but the strike came after 10 days. How sure should a leader be before acting? What could go wrong with waiting, and with not waiting?';
