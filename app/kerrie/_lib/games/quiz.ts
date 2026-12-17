/* The pub quiz: general knowledge, ten at a time. First answer is the right one; they're shuffled on the way out. */
import { hashString, seeded } from "../util";

export interface Ask { id: string; question: string; options: string[]; answer: string; ours: boolean }

const BANK = `
Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
How many strings does a standard violin have?|Four|Five|Six|Three
Which river flows through Belfast?|The Lagan|The Foyle|The Bann|The Erne
What is the chemical symbol for gold?|Au|Ag|Go|Gd
Who painted Girl with a Pearl Earring?|Johannes Vermeer|Rembrandt|Frans Hals|Jan Steen
What is the longest river in Ireland?|The Shannon|The Liffey|The Lee|The Boyne
How many bones are in the adult human body?|206|186|226|256
What is the largest ocean on Earth?|The Pacific|The Atlantic|The Indian|The Southern
Who wrote Frankenstein?|Mary Shelley|Bram Stoker|Emily Brontë|Edgar Allan Poe
What is the smallest country in the world?|Vatican City|Monaco|San Marino|Liechtenstein
Which gas do plants take in to make food?|Carbon dioxide|Oxygen|Nitrogen|Hydrogen
How many sides does a hexagon have?|Six|Five|Seven|Eight
What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
Which Irish writer wrote Ulysses?|James Joyce|Samuel Beckett|Oscar Wilde|Flann O'Brien
What colour do you get by mixing blue and yellow paint?|Green|Purple|Orange|Brown
Which shipyard built the Titanic?|Harland & Wolff|Cammell Laird|John Brown & Company|Swan Hunter
What is the main ingredient of hummus?|Chickpeas|Lentils|Butter beans|Split peas
How many players does a football team have on the pitch?|Eleven|Ten|Twelve|Nine
Which animal is the tallest in the world?|The giraffe|The elephant|The ostrich|The camel
In which city would you find the Sagrada Família?|Barcelona|Madrid|Seville|Lisbon
What is the hardest natural substance?|Diamond|Quartz|Granite|Topaz
Who wrote Pride and Prejudice?|Jane Austen|Charlotte Brontë|George Eliot|Elizabeth Gaskell
How many minutes are there in a day?|1,440|1,240|1,600|1,360
What is the highest mountain in Northern Ireland?|Slieve Donard|Cave Hill|Slemish|Cuilcagh
Which instrument has 88 keys?|The piano|The accordion|The harpsichord|The organ
What is a baby kangaroo called?|A joey|A kit|A cub|A pup
Which country gave the Statue of Liberty to the United States?|France|Britain|Italy|Spain
What is the freezing point of water in Fahrenheit?|32|0|100|12
Who sang Jolene?|Dolly Parton|Loretta Lynn|Patsy Cline|Tammy Wynette
How many legs does a spider have?|Eight|Six|Ten|Twelve
Which bean is tofu made from?|Soya|Mung|Kidney|Broad
What is the capital of Portugal?|Lisbon|Porto|Faro|Braga
Which planet is known as the Red Planet?|Mars|Jupiter|Saturn|Mercury
Who created Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Wilkie Collins|Dorothy L. Sayers
In what year did the first person walk on the Moon?|1969|1965|1972|1959
Which sea creature has three hearts?|The octopus|The dolphin|The seahorse|The lobster
What is the national animal of Scotland?|The unicorn|The red deer|The golden eagle|The wildcat
Which cheese is traditionally used in a Greek salad?|Feta|Mozzarella|Halloumi|Brie
How many Harry Potter novels are there in the main series?|Seven|Six|Eight|Nine
What is the largest bird in the world?|The ostrich|The emu|The albatross|The condor
Which city hosted the 2012 Summer Olympics?|London|Beijing|Rio de Janeiro|Athens
What does a sommelier know all about?|Wine|Cheese|Chocolate|Perfume
Which band released the album Rumours?|Fleetwood Mac|The Eagles|ABBA|Blondie
How many wings does a bee have?|Four|Two|Six|Eight
What is the currency of Japan?|The yen|The won|The yuan|The baht
Which Irish county is the Giant's Causeway in?|Antrim|Down|Derry|Donegal
What kind of pastry is used for profiteroles?|Choux|Puff|Filo|Shortcrust
Who wrote Normal People?|Sally Rooney|Anna Burns|Maggie O'Farrell|Claire Keegan
Anna Burns won the Booker Prize in 2018 for which novel?|Milkman|No Bones|Little Constructions|Shuggie Bain
What is the study of weather called?|Meteorology|Geology|Astrology|Ecology
Which vitamin do we get from sunlight?|Vitamin D|Vitamin C|Vitamin A|Vitamin K
What is the biggest planet in our solar system?|Jupiter|Saturn|Neptune|Uranus
What are baby goats called?|Kids|Calves|Fawns|Foals
Which fruit is traditionally in a tarte Tatin?|Apple|Pear|Plum|Apricot
How many rings are on the Olympic flag?|Five|Four|Six|Seven
The Irish for 'thank you', go raibh maith agat, literally means…|May you have good|I owe you one|You are kind|God be with you
Which sport uses a shuttlecock?|Badminton|Squash|Tennis|Lacrosse
What is the capital of Iceland?|Reykjavík|Oslo|Nuuk|Tórshavn
Which artist cut off part of his own ear?|Vincent van Gogh|Paul Gauguin|Claude Monet|Edvard Munch
How many squares are there on a chessboard?|64|48|72|81
Which spice is the most expensive by weight?|Saffron|Vanilla|Cardamom|Cinnamon
What is a group of crows called?|A murder|A parliament|A gaggle|A pride
Which country does halloumi come from?|Cyprus|Greece|Turkey|Lebanon
What is measured in decibels?|Sound|Light|Weight|Heat
Which ship's wreck was found on the seabed in 1985?|Titanic|Lusitania|Mary Rose|Endurance
Who played Dana Scully in The X-Files?|Gillian Anderson|Jodie Foster|Kate Mulgrew|Sigourney Weaver
What is the only mammal that can truly fly?|The bat|The flying squirrel|The sugar glider|The colugo
Which two colours are on the flag of Poland?|White and red|Blue and white|Red and gold|Green and white
In a pack of cards, which suit is missing from this list: hearts, clubs, spades?|Diamonds|Cups|Stars|Crowns
What is the tallest breed of dog on average?|The Irish wolfhound|The greyhound|The Dalmatian|The boxer
How long does the Earth take to go round the Sun?|A year|A month|A day|A decade
Which nut is used to make marzipan?|Almond|Hazelnut|Walnut|Cashew
What is the Italian word for 'milk', which gives a coffee its name?|Latte|Crema|Panna|Dolce
`;

const bank: Omit<Ask, "ours">[] = BANK.trim()
  .split("\n")
  .map((l) => l.split("|"))
  .filter((p) => p.length === 5)
  .map(([question, answer, ...wrong]) => ({ id: `q-${hashString(question).toString(36)}`, question, answer, options: [answer, ...wrong] }));

export const BANK_SIZE = bank.length;

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A round of `n`. The same seed always gives the same round, so tonight's
 * quiz is the same for both of us. Up to three of our own questions get in.
 */
export function roundFor(seed: string, ours: { id: string; question: string; answer: string; wrongA: string; wrongB: string; wrongC: string }[], n = 10): Ask[] {
  const random = seeded(hashString(`quiz:${seed}`));
  const own = shuffle([...ours].sort((a, b) => (a.id < b.id ? -1 : 1)), random)
    .slice(0, 3)
    .map((q) => ({ id: q.id, question: q.question, answer: q.answer, options: [q.answer, q.wrongA, q.wrongB, q.wrongC].filter(Boolean), ours: true }));
  const rest = shuffle(bank, random)
    .slice(0, n - own.length)
    .map((q) => ({ ...q, ours: false }));
  return shuffle([...own, ...rest], random).map((q) => ({ ...q, options: shuffle(q.options, random) }));
}

/** Ten for being right, and up to five more for being quick about it. */
export const pointsForAnswer = (right: boolean, seconds: number) => (right ? 10 + Math.max(0, Math.min(5, Math.ceil(5 - seconds / 3))) : 0);
