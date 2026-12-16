import type { Theme } from '../state';

export type ThemeIdea = Omit<Theme, 'source'>;
type Icebreaker = ThemeIdea['icebreaker'];

const ice = (title: string, description: string): Icebreaker => ({ title, description, minutes: 10 });
const main = (title: string, description: string): ThemeIdea['mainActivity'] => ({ title, description, minutes: 30 });

/** Complete built-in themes; the generator mixes in an extra icebreaker or prop for variety. */
export const THEMES: ThemeIdea[] = [
  {
    name: 'Trivia Night Arcade',
    hype: 'Buzzers ready: five rounds, one champion, infinite bragging rights.',
    icebreaker: ice('Fun-fact roulette', 'Everyone shares one weird fact; the group guesses if it is true.'),
    mainActivity: main('Five-round trivia', 'The host runs five themed rounds of five questions; teams answer in the chat.'),
    dressCode: 'Wear your thinking cap: any hat counts.',
  },
  {
    name: 'Show Your Desk',
    hype: 'MTV Cribs, but for your workspace. Plants, cables, chaos — we want it all.',
    icebreaker: ice('Desk in three words', 'Describe your desk in three words before showing it.'),
    mainActivity: main('Desk tour', 'Each person gives a two-minute camera tour; the group votes on awards like "Most Cables".'),
    dressCode: 'Bring the weirdest object on your desk.',
  },
  {
    name: 'Two Truths and a Lie',
    hype: 'Who on your team secretly lived on a boat? Time to find out.',
    icebreaker: ice('Warm-up lie', 'Everyone says one tiny lie about their week; the group spots it.'),
    mainActivity: main('Truth tournament', 'Each person shares two truths and a lie; points for every correct guess.'),
    dressCode: 'Wear your best poker face (sunglasses encouraged).',
  },
  {
    name: 'Pet Cameo',
    hype: 'The real stars of every call finally get the spotlight.',
    icebreaker: ice('Pet name origin', 'Share how your pet (or dream pet) got its name.'),
    mainActivity: main('Pet parade', 'Each pet gets a camera cameo and a trick; no pet? Present a plant or a stuffed animal.'),
    dressCode: 'Bring a pet, a plant or a stuffed animal.',
  },
  {
    name: 'Home-Cooked Snack Show-and-Tell',
    hype: 'Bring a bite from your kitchen and the story behind it.',
    icebreaker: ice('Comfort food', 'Name the food that tastes like home to you.'),
    mainActivity: main('Snack showcase', 'Everyone shows their snack, shares the recipe in one sentence, and the group picks one to try.'),
    dressCode: 'Bring a homemade snack (toast counts).',
  },
  {
    name: '90s Music Guess',
    hype: 'Rewind the tape: name that tune before the chorus drops.',
    icebreaker: ice('First album', 'Share the first album or song you ever bought or loved.'),
    mainActivity: main('Name that 90s tune', 'The host plays five-second clips; first correct answer in the chat scores.'),
    dressCode: 'Wear something 90s: flannel, scrunchie or bucket hat.',
  },
  {
    name: 'Travel Mug Tales',
    hype: 'Every souvenir has a story. Tonight we hear them.',
    icebreaker: ice('Dream ticket', 'If you could fly anywhere tomorrow, where would you go?'),
    mainActivity: main('Souvenir stories', 'Each person shows a souvenir and tells its story in two minutes; others guess the country first.'),
    dressCode: 'Bring a mug from a trip.',
  },
  {
    name: 'Hat Parade',
    hype: 'Hats on, cameras on. The fanciest head wins.',
    icebreaker: ice('Hat history', 'Share the story of the hat you are wearing.'),
    mainActivity: main('Hat-titude charades', 'Act out a character that matches your hat; the team guesses who you are.'),
    dressCode: 'Wear a hat. Any hat.',
  },
  {
    name: 'Baby Photo Guess',
    hype: 'Cute faces, big reveal: who was that toddler?',
    icebreaker: ice('Childhood dream job', 'Share what you wanted to be as a kid.'),
    mainActivity: main('Who is that baby?', 'The host shows baby photos sent in advance; the team guesses who is who.'),
    dressCode: 'Bring a childhood photo (send it to the host beforehand).',
  },
  {
    name: 'Desert Island Picks',
    hype: 'Stranded with one song, one book and one snack. Choose wisely.',
    icebreaker: ice('Survival skill', 'Name one skill that would keep you alive on an island.'),
    mainActivity: main('Island draft', 'Everyone presents three picks; the group drafts a shared island survival kit.'),
    dressCode: 'Wear beachwear or a Hawaiian shirt.',
  },
  {
    name: 'Emoji Movie Night',
    hype: 'Films told in emoji only. Decode them faster than anyone else.',
    icebreaker: ice('Life in emoji', 'Describe your week in three emoji in the chat.'),
    mainActivity: main('Emoji movie quiz', 'Take turns posting movie plots as emoji; first correct guess earns a point.'),
    dressCode: 'Bring popcorn.',
  },
  {
    name: 'Bookshelf Brag',
    hype: 'Judge us by our covers. We dare you.',
    icebreaker: ice('Last great read', 'Share the last book, comic or article you loved.'),
    mainActivity: main('Shelf swap pitch', 'Everyone pitches one book in 90 seconds; the team votes on the must-read.'),
    dressCode: 'Bring your favourite book.',
  },
  {
    name: 'Pictionary Party',
    hype: 'Stick figures welcome. Artistic talent strictly optional.',
    icebreaker: ice('Doodle yourself', 'Draw a 30-second self-portrait and hold it up to the camera.'),
    mainActivity: main('Online Pictionary', 'Play a free online drawing game in teams; rotate the drawer every round.'),
    dressCode: 'Bring paper and a marker.',
  },
  {
    name: 'Mystery Object',
    hype: 'Something is hiding in your house. Let us guess what it is.',
    icebreaker: ice('Best find', 'Share the best thing you ever found by chance.'),
    mainActivity: main('Twenty questions', 'Each person hides an object off-camera; the team has 20 yes/no questions to guess it.'),
    dressCode: 'Bring an object nobody would expect.',
  },
  {
    name: 'Karaoke Lite',
    hype: 'One verse each, zero judgment, maximum volume.',
    icebreaker: ice('Shower anthem', 'Name the song you sing when nobody is listening.'),
    mainActivity: main('Lip-sync battle', 'Each person lip-syncs a 45-second clip; the team votes on the best performance.'),
    dressCode: 'Wear something sparkly or bring a hairbrush microphone.',
  },
  {
    name: 'Around the World Tasting',
    hype: 'One call, many countries, a dozen flavours.',
    icebreaker: ice('Local treat', 'Name the snack every visitor to your city must try.'),
    mainActivity: main('Blind taste test', 'Everyone tastes a local drink or snack on camera; others guess where it is from.'),
    dressCode: 'Bring a drink or snack from where you live.',
  },
  {
    name: 'Retro Game Night',
    hype: 'Insert coin, press start, relive the glory days.',
    icebreaker: ice('First console', 'Share your first game or console and your best memory of it.'),
    mainActivity: main('Browser game tournament', 'Play a quick multiplayer browser game in rounds; top score wins the crown.'),
    dressCode: 'Wear a gaming T-shirt or bring a controller.',
  },
  {
    name: 'Window View Swap',
    hype: 'Point your camera outside. Let us see your world.',
    icebreaker: ice('Weather report', 'Give a dramatic weather report for where you are right now.'),
    mainActivity: main('Guess the view', 'Everyone shows their window; the team guesses the city and time of day.'),
    dressCode: 'Bring a sunrise or sunset photo from your city.',
  },
  {
    name: 'Talent Show Minute',
    hype: 'Juggling? Whistling? Folding a paper crane? Sixty seconds of fame.',
    icebreaker: ice('Useless talent', 'Name your most useless skill.'),
    mainActivity: main('One-minute talents', 'Each person performs a one-minute talent; everyone gets an award.'),
    dressCode: 'Wear a costume piece: cape, crown or bow tie.',
  },
  {
    name: 'Fake Podcast Live',
    hype: 'Your team is on air. The topic: completely made up.',
    icebreaker: ice('Podcast name', 'Invent a podcast name that describes you.'),
    mainActivity: main('Live panel', 'Three panelists debate a silly topic like "Is cereal soup?"; the audience asks questions.'),
    dressCode: 'Bring headphones and your best radio voice.',
  },
  {
    name: 'Collab Story Chain',
    hype: 'One story, many authors, zero plot control.',
    icebreaker: ice('Opening line', 'Write the first sentence of a story about your week.'),
    mainActivity: main('Story relay', 'Each person adds two sentences in turn; the last one has to end it.'),
    dressCode: 'Bring a random object to work into the story.',
  },
  {
    name: 'Scavenger Hunt Sprint',
    hype: 'Something red, something old, something weird: go!',
    icebreaker: ice('Lost and found', 'Share the strangest thing you ever lost.'),
    mainActivity: main('Home scavenger hunt', 'The host calls out items; first to show it on camera scores a point.'),
    dressCode: 'Wear comfy shoes: you will be running.',
  },
];

/** Extra icebreakers mixed into built-in themes. */
export const EXTRA_ICEBREAKERS: Icebreaker[] = [
  ice('Rose and thorn', 'Share the best and worst moment of your week.'),
  ice('Hidden talent', 'Reveal a skill your teammates do not know about.'),
  ice('Would you rather', 'Answer a silly "would you rather" question the host picks.'),
  ice('Time machine', 'Which year would you visit, and why?'),
  ice('Superpower draft', 'Pick one superpower that would help you at work.'),
  ice('Hometown in one word', 'Describe where you grew up in a single word.'),
  ice('Last photo', 'Show the last photo on your phone you are willing to share.'),
  ice('Theme song', 'What song would play when you enter a room?'),
];

/** Extra dress codes and props mixed into built-in themes. */
export const EXTRA_PROPS: string[] = [
  'Bring a mug from a trip.',
  'Wear a hat.',
  'Wear your favourite colour head to toe.',
  'Bring a plant to the call.',
  'Wear sunglasses indoors.',
  'Bring your favourite snack.',
  'Wear a team T-shirt or jersey.',
  'Use a virtual background from a place you have visited.',
];
