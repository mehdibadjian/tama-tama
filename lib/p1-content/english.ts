import type { P1Lesson, P1QuestionItem } from '../p1-curriculum-types';
import { lesson, mc } from './helpers';

// Singapore MOE Primary 1 English (EL Syllabus 2020 / STELLAR) question bank
// and Teacher Tama's lessons. Every question has exactly one defensible answer;
// the wrong options are mistakes a six-year-old really makes.

const SOUNDS = 'Letter sounds';
const BLENDS = 'Blends & digraphs';
const SIGHT = 'Sight words';
const NAMING = 'Naming words & a / an';
const PLURAL = 'One and many';
const PRONOUN = 'Pronouns';
const TENSE = 'Action words & tense';
const POSITION = 'Position words';
const PUNCT = 'Capital letters & punctuation';
const JOIN = 'Joining words';
const MEANING = 'Word meanings';
const READING = 'Reading for meaning';

export const ENGLISH_TOPICS: string[] = [
  SOUNDS,
  BLENDS,
  SIGHT,
  NAMING,
  PLURAL,
  PRONOUN,
  TENSE,
  POSITION,
  PUNCT,
  JOIN,
  MEANING,
  READING,
];

// ── Authoring shorthands ────────────────────────────────────────────────────

/** Listen to a word, tap it among look-alikes. */
function hear(id: string, topic: string, word: string, wrong: string[], explain: string, emoji?: string): P1QuestionItem {
  return mc({
    id,
    topic,
    type: 'sight_word_audio',
    prompt: 'Listen and tap the word you hear!',
    audio: word,
    answer: word,
    wrong,
    explain,
    emoji,
  });
}

/** Which letters start (or end) the pictured word? */
function blend(
  id: string,
  word: string,
  emoji: string,
  answer: string,
  wrong: string[],
  where: 'start' | 'end' = 'start',
): P1QuestionItem {
  return mc({
    id,
    topic: BLENDS,
    type: 'phonics_blend',
    prompt: `Which letters ${where} this word?`,
    audio: `${word}. Which letters ${where} ${word}?`,
    emoji,
    answer,
    wrong,
    explain: `${word[0].toUpperCase()}${word.slice(1)} ${where === 'start' ? 'starts' : 'ends'} with ${answer.split('').join(' ')}.`,
  });
}

/** A short passage to read, then one question about it. */
function read(id: string, passage: string, question: string, answer: string, wrong: string[], explain: string): P1QuestionItem {
  return mc({
    id,
    topic: READING,
    prompt: question,
    audio: `${passage} ${question}`,
    visual: { kind: 'text', text: passage },
    answer,
    wrong,
    explain,
  });
}

// ── 1. Letter sounds ────────────────────────────────────────────────────────

const soundQuestions: P1QuestionItem[] = [
  mc({
    id: 'eng_sound_01',
    topic: SOUNDS,
    prompt: 'Which word starts with the same sound as "ball"?',
    emoji: '🏀',
    answer: 'bed',
    wrong: ['cat', 'sun', 'fish'],
    explain: 'Ball and bed both start with the b sound.',
  }),
  mc({
    id: 'eng_sound_02',
    topic: SOUNDS,
    prompt: 'Which word starts with the same sound as "sun"?',
    emoji: '☀️',
    answer: 'sock',
    wrong: ['moon', 'top', 'hat'],
    explain: 'Sun and sock both start with the s sound.',
  }),
  mc({
    id: 'eng_sound_03',
    topic: SOUNDS,
    prompt: 'Which letter does "dog" start with?',
    audio: 'Which letter does dog start with?',
    emoji: '🐶',
    answer: 'd',
    wrong: ['b', 'g', 'p'],
    explain: 'Dog starts with the d sound, d, d, dog.',
  }),
  mc({
    id: 'eng_sound_04',
    topic: SOUNDS,
    prompt: 'Which letter does "cat" end with?',
    audio: 'Which letter does cat end with?',
    emoji: '🐱',
    answer: 't',
    wrong: ['c', 'a', 'k'],
    explain: 'Cat ends with the t sound, c, a, t.',
  }),
  mc({
    id: 'eng_sound_05',
    topic: SOUNDS,
    prompt: 'Which word ends with the same sound as "hen"?',
    emoji: '🐔',
    answer: 'pin',
    wrong: ['hat', 'pig', 'hug'],
    explain: 'Hen and pin both end with the n sound.',
  }),
  hear('eng_sound_06', SOUNDS, 'cat', ['cot', 'cut', 'cap'], 'The word was cat, c, a, t.', '🐱'),
  hear('eng_sound_07', SOUNDS, 'pig', ['peg', 'pug', 'pin'], 'The word was pig, p, i, g.', '🐷'),
  hear('eng_sound_08', SOUNDS, 'bed', ['bad', 'bud', 'bid'], 'The word was bed, b, e, d.', '🛏️'),
  hear('eng_sound_09', SOUNDS, 'sun', ['sin', 'sap', 'bun'], 'The word was sun, s, u, n.', '☀️'),
  mc({
    id: 'eng_sound_10',
    topic: SOUNDS,
    prompt: 'Which letter is in the middle of "hot"?',
    audio: 'Which letter is in the middle of hot?',
    emoji: '🔥',
    answer: 'o',
    wrong: ['a', 'i', 'u'],
    explain: 'Hot is h, o, t, so the middle sound is o.',
  }),
  mc({
    id: 'eng_sound_11',
    topic: SOUNDS,
    prompt: 'Which word has the same middle sound as "cat"?',
    emoji: '🐱',
    answer: 'map',
    wrong: ['pin', 'dog', 'cup'],
    explain: 'Cat and map both have the a sound in the middle.',
  }),
  mc({
    id: 'eng_sound_12',
    topic: SOUNDS,
    prompt: 'Which word starts with the same sound as "mango"?',
    emoji: '🥭',
    answer: 'milk',
    wrong: ['nose', 'bag', 'sun'],
    explain: 'Mango and milk both start with the m sound.',
  }),
];

// ── 2. Blends & digraphs ───────────────────────────────────────────────────

const blendQuestions: P1QuestionItem[] = [
  blend('eng_blend_01', 'frog', '🐸', 'fr', ['fl', 'gr', 'dr']),
  blend('eng_blend_02', 'ship', '🚢', 'sh', ['ch', 'th', 'wh']),
  blend('eng_blend_03', 'chair', '🪑', 'ch', ['sh', 'th', 'wh']),
  blend('eng_blend_04', 'thumb', '👍', 'th', ['sh', 'ch', 'wh']),
  blend('eng_blend_05', 'whale', '🐋', 'wh', ['sh', 'ch', 'th']),
  blend('eng_blend_06', 'duck', '🦆', 'ck', ['sh', 'th', 'ng'], 'end'),
  blend('eng_blend_07', 'ring', '💍', 'ng', ['ck', 'sh', 'ch'], 'end'),
  blend('eng_blend_08', 'flower', '🌷', 'fl', ['fr', 'bl', 'cl']),
  blend('eng_blend_09', 'clock', '🕐', 'cl', ['cr', 'bl', 'fl']),
  blend('eng_blend_10', 'tree', '🌳', 'tr', ['dr', 'gr', 'fr']),
  blend('eng_blend_11', 'drum', '🥁', 'dr', ['tr', 'br', 'gr']),
  blend('eng_blend_12', 'grapes', '🍇', 'gr', ['cr', 'br', 'dr']),
  blend('eng_blend_13', 'star', '⭐', 'st', ['sp', 'sn', 'sw']),
  blend('eng_blend_14', 'spoon', '🥄', 'sp', ['st', 'sn', 'sw']),
  blend('eng_blend_15', 'snake', '🐍', 'sn', ['sm', 'st', 'sp']),
  blend('eng_blend_16', 'swim', '🏊', 'sw', ['sn', 'sl', 'st']),
  blend('eng_blend_17', 'blue', '🔵', 'bl', ['cl', 'fl', 'br']),
  blend('eng_blend_18', 'fish', '🐟', 'sh', ['ch', 'th', 'ck'], 'end'),
];

// ── 3. Sight words ─────────────────────────────────────────────────────────

const sightQuestions: P1QuestionItem[] = [
  hear('eng_sight_01', SIGHT, 'the', ['then', 'they', 'this'], 'The word was the, t h e.'),
  hear('eng_sight_02', SIGHT, 'said', ['sad', 'sand', 'side'], 'The word was said, s a i d.'),
  hear('eng_sight_03', SIGHT, 'was', ['saw', 'wash', 'as'], 'The word was was, w a s.'),
  hear('eng_sight_04', SIGHT, 'they', ['then', 'them', 'the'], 'The word was they, t h e y.'),
  hear('eng_sight_05', SIGHT, 'have', ['has', 'had', 'hive'], 'The word was have, h a v e.'),
  hear('eng_sight_06', SIGHT, 'come', ['came', 'cone', 'some'], 'The word was come, c o m e.'),
  hear('eng_sight_07', SIGHT, 'where', ['were', 'there', 'here'], 'The word was where, w h e r e.'),
  hear('eng_sight_08', SIGHT, 'what', ['that', 'want', 'wait'], 'The word was what, w h a t.'),
  hear('eng_sight_09', SIGHT, 'who', ['how', 'why', 'hop'], 'The word was who, w h o.'),
  hear('eng_sight_10', SIGHT, 'because', ['became', 'beside', 'before'], 'The word was because, b e c a u s e.'),
  hear('eng_sight_11', SIGHT, 'friend', ['fried', 'find', 'front'], 'The word was friend, f r i e n d.'),
  hear('eng_sight_12', SIGHT, 'here', ['her', 'there', 'three'], 'The word was here, h e r e.'),
  hear('eng_sight_13', SIGHT, 'one', ['on', 'own', 'once'], 'The word was one, o n e.'),
  hear('eng_sight_14', SIGHT, 'two', ['ten', 'twin', 'tap'], 'The word was two, t w o.'),
  hear('eng_sight_15', SIGHT, 'could', ['cold', 'cloud', 'would'], 'The word was could, c o u l d.'),
  hear('eng_sight_16', SIGHT, 'want', ['went', 'what', 'wait'], 'The word was want, w a n t.'),
  hear('eng_sight_17', SIGHT, 'little', ['litter', 'title', 'later'], 'The word was little, l i t t l e.'),
  hear('eng_sight_18', SIGHT, 'many', ['money', 'man', 'may'], 'The word was many, m a n y.'),
  hear('eng_sight_19', SIGHT, 'people', ['purple', 'pebble', 'puddle'], 'The word was people, p e o p l e.'),
  hear('eng_sight_20', SIGHT, 'school', ['stool', 'cool', 'scoop'], 'The word was school, s c h o o l.'),
];

// ── 4. Naming words & a / an ───────────────────────────────────────────────

const namingQuestions: P1QuestionItem[] = [
  mc({
    id: 'eng_noun_01',
    topic: NAMING,
    prompt: 'I eat ___ apple.',
    audio: 'I eat blank apple. Which word goes in the blank?',
    emoji: '🍎',
    answer: 'an',
    wrong: ['a', 'am', 'and'],
    explain: 'Apple starts with a vowel sound, so we say an apple.',
  }),
  mc({
    id: 'eng_noun_02',
    topic: NAMING,
    prompt: 'I have ___ ball.',
    audio: 'I have blank ball. Which word goes in the blank?',
    emoji: '⚽',
    answer: 'a',
    wrong: ['an', 'am', 'and'],
    explain: 'Ball starts with the b sound, so we say a ball.',
  }),
  mc({
    id: 'eng_noun_03',
    topic: NAMING,
    prompt: 'Which one is correct?',
    emoji: '🥚',
    answer: 'an egg',
    wrong: ['a egg', 'an eggs', 'a eggs'],
    explain: 'Egg starts with a vowel sound, so we say an egg.',
  }),
  mc({
    id: 'eng_noun_04',
    topic: NAMING,
    prompt: 'Which one is correct?',
    emoji: '🐱',
    answer: 'a cat',
    wrong: ['an cat', 'a cats', 'an cats'],
    explain: 'Cat starts with the c sound, so we say a cat.',
  }),
  mc({
    id: 'eng_noun_05',
    topic: NAMING,
    prompt: 'There is ___ umbrella by the door.',
    audio: 'There is blank umbrella by the door. Which word goes in the blank?',
    emoji: '☂️',
    answer: 'an',
    wrong: ['a', 'am', 'and'],
    explain: 'Umbrella starts with a vowel sound, so we say an umbrella.',
  }),
  mc({
    id: 'eng_noun_06',
    topic: NAMING,
    prompt: 'I see ___ ant.',
    audio: 'I see blank ant. Which word goes in the blank?',
    emoji: '🐜',
    answer: 'an',
    wrong: ['a', 'am', 'and'],
    explain: 'Ant starts with a vowel sound, so we say an ant.',
  }),
  mc({
    id: 'eng_noun_07',
    topic: NAMING,
    prompt: 'Which is a naming word?',
    answer: 'teacher',
    wrong: ['eat', 'sing', 'sit'],
    explain: 'Teacher names a person, so it is a naming word.',
  }),
  mc({
    id: 'eng_noun_08',
    topic: NAMING,
    prompt: 'Which is a naming word?',
    answer: 'table',
    wrong: ['write', 'sit', 'sing'],
    explain: 'Table names a thing, so it is a naming word.',
  }),
  mc({
    id: 'eng_noun_09',
    topic: NAMING,
    prompt: 'Which naming word should always start with a capital letter?',
    answer: 'Singapore',
    wrong: ['school', 'park', 'beach'],
    explain: 'Singapore is the name of a special place, so it gets a capital letter.',
  }),
  mc({
    id: 'eng_noun_10',
    topic: NAMING,
    prompt: "Which naming word is a person's name?",
    answer: 'Siti',
    wrong: ['sister', 'sun', 'sofa'],
    explain: "Siti is a girl's name, and names start with a capital letter.",
  }),
  mc({
    id: 'eng_noun_11',
    topic: NAMING,
    prompt: 'Find the naming word: "The dog runs fast."',
    audio: 'Find the naming word. The dog runs fast.',
    emoji: '🐕',
    answer: 'dog',
    wrong: ['runs', 'fast', 'the'],
    explain: 'Dog names an animal, so it is the naming word.',
  }),
  mc({
    id: 'eng_noun_12',
    topic: NAMING,
    prompt: 'Find the naming word: "The baby is sleeping."',
    audio: 'Find the naming word. The baby is sleeping.',
    emoji: '👶',
    answer: 'baby',
    wrong: ['is', 'sleeping', 'the'],
    explain: 'Baby names a person, so it is the naming word.',
  }),
  mc({
    id: 'eng_noun_13',
    topic: NAMING,
    prompt: 'Mum buys ___ orange.',
    audio: 'Mum buys blank orange. Which word goes in the blank?',
    emoji: '🍊',
    answer: 'an',
    wrong: ['a', 'am', 'and'],
    explain: 'Orange starts with a vowel sound, so we say an orange.',
  }),
];

// ── 5. One and many ────────────────────────────────────────────────────────

function many(id: string, prompt: string, emoji: string, answer: string, wrong: string[], explain: string): P1QuestionItem {
  return mc({
    id,
    topic: PLURAL,
    prompt,
    audio: `${prompt.replace('___', 'blank')} Which word goes in the blank?`,
    emoji,
    answer,
    wrong,
    explain,
  });
}

const pluralQuestions: P1QuestionItem[] = [
  many('eng_plural_01', 'One cat, two ___.', '🐱', 'cats', ['cat', 'cates', 'caties'], 'For more than one cat, we add s to make cats.'),
  many('eng_plural_02', 'One box, two ___.', '📦', 'boxes', ['boxs', 'box', 'boxies'], 'Words ending in x add es, so box becomes boxes.'),
  many('eng_plural_03', 'One bus, many ___.', '🚌', 'buses', ['bus', 'buss', 'busis'], 'Words ending in s add es, so bus becomes buses.'),
  many('eng_plural_04', 'One child, two ___.', '🧒', 'children', ['childs', 'childes', 'child'], 'We say one child and many children.'),
  many('eng_plural_05', 'One foot, two ___.', '🦶', 'feet', ['foots', 'feets', 'footes'], 'We say one foot and two feet.'),
  many('eng_plural_06', 'One mouse, three ___.', '🐭', 'mice', ['mouses', 'mices', 'mouse'], 'We say one mouse and many mice.'),
  many('eng_plural_07', 'One man, two ___.', '👨', 'men', ['mans', 'mens', 'man'], 'We say one man and two men.'),
  many('eng_plural_08', 'One tooth, many ___.', '🦷', 'teeth', ['tooths', 'teeths', 'toothes'], 'We say one tooth and many teeth.'),
  many('eng_plural_09', 'One sheep, five ___.', '🐑', 'sheep', ['sheeps', 'sheepes', 'shoop'], 'Sheep stays the same, so we say one sheep and five sheep.'),
  many('eng_plural_10', 'One brush, two ___.', '🪥', 'brushes', ['brushs', 'brush', 'brushies'], 'Words ending in sh add es, so brush becomes brushes.'),
  mc({
    id: 'eng_plural_11',
    topic: PLURAL,
    prompt: 'Which word means more than one?',
    emoji: '✏️',
    answer: 'pencils',
    wrong: ['pencil', 'book', 'ruler'],
    explain: 'Pencils ends with s, so it means more than one pencil.',
  }),
  many('eng_plural_12', 'There are three ___ on the plate.', '🍌', 'bananas', ['banana', 'bananes', 'bananaes'], 'For more than one banana, we add s to make bananas.'),
  many('eng_plural_13', 'One glass, two ___.', '🥛', 'glasses', ['glass', 'glasss', 'glassies'], 'Words ending in s add es, so glass becomes glasses.'),
];

// ── 6. Pronouns ────────────────────────────────────────────────────────────

function blank(id: string, topic: string, prompt: string, answer: string, wrong: string[], explain: string, emoji?: string): P1QuestionItem {
  return mc({
    id,
    topic,
    prompt,
    audio: `${prompt.replace('___', 'blank')} Which word goes in the blank?`,
    emoji,
    answer,
    wrong,
    explain,
  });
}

const pronounQuestions: P1QuestionItem[] = [
  blank('eng_pron_01', PRONOUN, 'Mei Ling has a bag. ___ bag is red.', 'Her', ['His', 'Their', 'Our'], 'Mei Ling is a girl, so we say her bag.', '🎒'),
  blank('eng_pron_02', PRONOUN, 'Ravi is my friend. ___ likes to play football.', 'He', ['She', 'It', 'They'], 'Ravi is a boy, so we use he.', '⚽'),
  blank('eng_pron_03', PRONOUN, 'Siti is kind. ___ helps her mum.', 'She', ['He', 'It', 'They'], 'Siti is a girl, so we use she.'),
  blank('eng_pron_04', PRONOUN, 'The ball is red. ___ is round.', 'It', ['He', 'She', 'They'], 'A ball is a thing, so we use it.', '🔴'),
  blank('eng_pron_05', PRONOUN, 'Ali and Ravi are friends. ___ play together.', 'They', ['He', 'She', 'It'], 'Ali and Ravi are two people, so we use they.'),
  blank('eng_pron_06', PRONOUN, 'My brother and I go to school. ___ walk there together.', 'We', ['He', 'She', 'It'], 'My brother and I means me too, so we use we.'),
  blank('eng_pron_07', PRONOUN, '___ am six years old.', 'I', ['He', 'She', 'They'], 'We always say I am when we talk about ourselves.'),
  blank('eng_pron_08', PRONOUN, 'Ali has a new cap. ___ cap is blue.', 'His', ['Her', 'Their', 'Our'], 'Ali is a boy, so we say his cap.', '🧢'),
  blank('eng_pron_09', PRONOUN, 'The children have a ball. ___ ball is big.', 'Their', ['His', 'Her', 'My'], 'The ball belongs to many children, so we say their ball.'),
  blank('eng_pron_10', PRONOUN, 'I have a pencil. This is ___ pencil.', 'my', ['his', 'her', 'their'], 'When the pencil belongs to me, I say my pencil.', '✏️'),
  blank('eng_pron_11', PRONOUN, 'My sister and I have a cat. ___ cat is white.', 'Our', ['Their', 'His', 'Her'], 'The cat belongs to my sister and me, so we say our cat.', '🐈'),
  mc({
    id: 'eng_pron_12',
    topic: PRONOUN,
    prompt: 'Which word can take the place of "Grandma"?',
    emoji: '👵',
    answer: 'she',
    wrong: ['he', 'it', 'they'],
    explain: 'Grandma is a lady, so we can say she.',
  }),
];

// ── 7. Action words & tense ────────────────────────────────────────────────

const tenseQuestions: P1QuestionItem[] = [
  blank('eng_tense_01', TENSE, 'The bird ___ singing.', 'is', ['are', 'am', 'be'], 'One bird, so we say the bird is singing.', '🐦'),
  blank('eng_tense_02', TENSE, 'The boys ___ playing football.', 'are', ['is', 'am', 'be'], 'Many boys, so we say the boys are playing.', '⚽'),
  blank('eng_tense_03', TENSE, 'I ___ happy today.', 'am', ['is', 'are', 'be'], 'We always say I am.', '😊'),
  blank('eng_tense_04', TENSE, 'Yesterday, I ___ with my friends.', 'played', ['play', 'plays', 'playing'], 'Yesterday is in the past, so play becomes played.'),
  blank('eng_tense_05', TENSE, 'Yesterday, we ___ to the zoo.', 'went', ['go', 'goes', 'going'], 'Yesterday is in the past, so go becomes went.', '🦁'),
  blank('eng_tense_06', TENSE, 'Yesterday, Ravi ___ chicken rice.', 'ate', ['eat', 'eats', 'eating'], 'Yesterday is in the past, so eat becomes ate.', '🍚'),
  blank('eng_tense_07', TENSE, 'Yesterday, I ___ a rainbow.', 'saw', ['see', 'sees', 'seeing'], 'Yesterday is in the past, so see becomes saw.', '🌈'),
  blank('eng_tense_08', TENSE, 'Last week, Mei Ling ___ sick.', 'was', ['were', 'am', 'be'], 'Last week is in the past and Mei Ling is one person, so we say was.', '🤒'),
  blank('eng_tense_09', TENSE, 'Last night, they ___ at home.', 'were', ['was', 'is', 'am'], 'Last night is in the past and they means many, so we say were.', '🏠'),
  blank('eng_tense_10', TENSE, 'Siti ___ a red bag.', 'has', ['have', 'having', 'haves'], 'Siti is one person, so we say Siti has.', '🎒'),
  blank('eng_tense_11', TENSE, 'We ___ two cats.', 'have', ['has', 'having', 'haves'], 'With we, we say we have.', '🐈'),
  blank('eng_tense_12', TENSE, 'Look! The dog is ___.', 'running', ['run', 'runs', 'ran'], 'The dog is doing it now, so we say is running.', '🐕'),
  mc({
    id: 'eng_tense_13',
    topic: TENSE,
    prompt: 'Which is an action word?',
    answer: 'jump',
    wrong: ['chair', 'blue', 'tall'],
    explain: 'Jump is something we can do, so it is an action word.',
  }),
  blank('eng_tense_14', TENSE, 'Ali ___ his teeth every morning.', 'brushes', ['brush', 'brushing', 'to brush'], 'Ali is one person, so we say Ali brushes.', '🪥'),
];

// ── 8. Position words ──────────────────────────────────────────────────────

const positionQuestions: P1QuestionItem[] = [
  blank('eng_pos_01', POSITION, 'The fish swims ___ the water.', 'in', ['on', 'above', 'between'], 'Fish live in the water.', '🐟'),
  blank('eng_pos_02', POSITION, 'We wear a hat ___ our head.', 'on', ['under', 'in', 'between'], 'A hat sits on top of our head.', '👒'),
  blank('eng_pos_03', POSITION, 'The plane flies high ___ the houses.', 'above', ['under', 'in', 'between'], 'The plane is high up, above the houses.', '✈️'),
  mc({
    id: 'eng_pos_04',
    topic: POSITION,
    prompt: 'The number 2 is ___ 1 and 3.',
    audio: 'The number 2 is blank 1 and 3. Which word goes in the blank?',
    visual: { kind: 'text', text: '1   2   3' },
    answer: 'between',
    wrong: ['above', 'under', 'in'],
    explain: 'The 2 is in the middle, between 1 and 3.',
  }),
  blank('eng_pos_05', POSITION, 'Mei Ling stands next to Siti. Mei Ling is ___ Siti.', 'beside', ['under', 'above', 'in'], 'Next to means beside.', '👭'),
  blank('eng_pos_06', POSITION, 'Ali hides ___ the tree so his friends cannot see him.', 'behind', ['beside', 'above', 'between'], 'When you are behind the tree, your friends cannot see you.', '🌳'),
  blank('eng_pos_07', POSITION, 'We put our food ___ the fridge to keep it cold.', 'in', ['on', 'under', 'behind'], 'Food goes inside the fridge to keep cold.'),
  blank('eng_pos_08', POSITION, 'When it rains, I stand ___ my umbrella.', 'under', ['on', 'in', 'behind'], 'The umbrella is over my head, so I am under it.', '☂️'),
  blank('eng_pos_09', POSITION, 'The sky is ___ us.', 'above', ['under', 'in', 'between'], 'The sky is high up, above us.', '🌤️'),
  blank('eng_pos_10', POSITION, 'We put our socks ___ our feet.', 'on', ['under', 'between', 'above'], 'We put socks on our feet.', '🧦'),
];

// ── 9. Capital letters & punctuation ───────────────────────────────────────

const punctQuestions: P1QuestionItem[] = [
  mc({
    id: 'eng_punct_01',
    topic: PUNCT,
    prompt: 'Which sentence is correct?',
    answer: 'I like to swim.',
    wrong: ['i like to swim.', 'I like to swim', 'i like to swim'],
    explain: 'I is always a capital letter, and the sentence ends with a full stop.',
  }),
  mc({
    id: 'eng_punct_02',
    topic: PUNCT,
    prompt: 'Which mark goes at the end? "Where is my bag"',
    audio: 'Which mark goes at the end? Where is my bag',
    answer: 'question mark ?',
    wrong: ['full stop .', 'comma ,', 'exclamation mark !'],
    explain: 'Where is my bag is asking something, so it ends with a question mark.',
  }),
  mc({
    id: 'eng_punct_03',
    topic: PUNCT,
    prompt: 'Which sentence asks a question?',
    answer: 'Can you swim?',
    wrong: ['I can swim.', 'You can swim.', 'Swim fast!'],
    explain: 'Can you swim is asking something, and it ends with a question mark.',
  }),
  mc({
    id: 'eng_punct_04',
    topic: PUNCT,
    prompt: 'Which sentence is correct?',
    answer: 'My name is Ali.',
    wrong: ['my name is Ali.', 'My name is ali.', 'my name is ali'],
    explain: 'A sentence starts with a capital letter, and names start with a capital letter too.',
  }),
  mc({
    id: 'eng_punct_05',
    topic: PUNCT,
    prompt: 'Which day is written correctly?',
    answer: 'Monday',
    wrong: ['monday', 'mONDAY', 'monDay'],
    explain: 'Days of the week always start with a capital letter.',
  }),
  mc({
    id: 'eng_punct_06',
    topic: PUNCT,
    prompt: 'Which sentence is correct?',
    answer: 'We go to school on Friday.',
    wrong: ['we go to school on Friday.', 'We go to school on friday.', 'We go to school on Friday'],
    explain: 'It starts with a capital letter, Friday has a capital F, and it ends with a full stop.',
  }),
  mc({
    id: 'eng_punct_07',
    topic: PUNCT,
    prompt: 'Which sentence shows a strong feeling, like a shout?',
    answer: 'Look out, a car is coming!',
    wrong: ['The car is red.', 'Is the car red?', 'I like cars.'],
    explain: 'An exclamation mark shows a strong feeling, like a shout.',
  }),
  mc({
    id: 'eng_punct_08',
    topic: PUNCT,
    prompt: 'Which mark ends a telling sentence?',
    answer: 'full stop .',
    wrong: ['question mark ?', 'comma ,', 'exclamation mark !'],
    explain: 'A telling sentence ends with a full stop.',
  }),
  mc({
    id: 'eng_punct_09',
    topic: PUNCT,
    prompt: 'Which word should start with a capital letter?',
    answer: 'ravi',
    wrong: ['boy', 'cup', 'tree'],
    explain: 'Ravi is a name, so it starts with a capital R.',
  }),
  mc({
    id: 'eng_punct_10',
    topic: PUNCT,
    prompt: 'Which sentence is correct?',
    answer: 'Siti and I play at the void deck.',
    wrong: ['Siti and i play at the void deck.', 'siti and I play at the void deck.', 'Siti and I play at the void deck'],
    explain: 'Siti and I both need capital letters, and the sentence ends with a full stop.',
  }),
  mc({
    id: 'eng_punct_11',
    topic: PUNCT,
    prompt: 'How does a sentence start?',
    answer: 'with a capital letter',
    wrong: ['with a full stop', 'with a question mark', 'with a small letter'],
    explain: 'Every sentence starts with a capital letter.',
  }),
  mc({
    id: 'eng_punct_12',
    topic: PUNCT,
    prompt: 'Which sentence is correct?',
    answer: 'Do you like rice?',
    wrong: ['Do you like rice.', 'do you like rice?', 'Do you like rice'],
    explain: 'It is a question, so it starts with a capital letter and ends with a question mark.',
  }),
];

// ── 10. Joining words ──────────────────────────────────────────────────────

const joinQuestions: P1QuestionItem[] = [
  blank('eng_join_01', JOIN, 'I like apples ___ bananas.', 'and', ['but', 'because', 'so'], 'And joins two things we like together.', '🍎'),
  blank('eng_join_02', JOIN, 'I want to play outside, ___ it is raining.', 'but', ['and', 'because', 'so'], 'But shows something different from what we want.', '🌧️'),
  blank('eng_join_03', JOIN, 'I wear a jacket ___ it is cold.', 'because', ['but', 'so', 'or'], 'Because tells us why I wear a jacket.', '🧥'),
  blank('eng_join_04', JOIN, 'It is raining, ___ I take my umbrella.', 'so', ['but', 'because', 'or'], 'So tells us what happens next because of the rain.', '☂️'),
  blank('eng_join_05', JOIN, 'Ravi is tired, ___ he goes to bed.', 'so', ['but', 'because', 'or'], 'So tells us what Ravi does because he is tired.', '😴'),
  blank('eng_join_06', JOIN, 'The cake is small ___ it is yummy.', 'but', ['because', 'so', 'or'], 'But joins two ideas that are different.', '🍰'),
  blank('eng_join_07', JOIN, 'Ali has a cat ___ a dog.', 'and', ['but', 'because', 'so'], 'And joins the cat and the dog together.', '🐶'),
  blank('eng_join_08', JOIN, 'Mei Ling is happy ___ it is her birthday.', 'because', ['but', 'so', 'or'], 'Because tells us why Mei Ling is happy.', '🎂'),
];

// ── 11. Word meanings ──────────────────────────────────────────────────────

const meaningQuestions: P1QuestionItem[] = [
  mc({
    id: 'eng_mean_01',
    topic: MEANING,
    prompt: 'What is the opposite of "big"?',
    emoji: '🐘',
    answer: 'small',
    wrong: ['huge', 'long', 'round'],
    explain: 'Big and small are opposites.',
  }),
  mc({
    id: 'eng_mean_02',
    topic: MEANING,
    prompt: 'What is the opposite of "hot"?',
    emoji: '🔥',
    answer: 'cold',
    wrong: ['warm', 'wet', 'fast'],
    explain: 'Hot and cold are opposites.',
  }),
  mc({
    id: 'eng_mean_03',
    topic: MEANING,
    prompt: 'What is the opposite of "open"?',
    emoji: '🚪',
    answer: 'close',
    wrong: ['push', 'jump', 'stand'],
    explain: 'Open and close are opposites.',
  }),
  mc({
    id: 'eng_mean_04',
    topic: MEANING,
    prompt: 'What is the opposite of "up"?',
    emoji: '⬆️',
    answer: 'down',
    wrong: ['on', 'top', 'high'],
    explain: 'Up and down are opposites.',
  }),
  mc({
    id: 'eng_mean_05',
    topic: MEANING,
    prompt: 'What is the opposite of "happy"?',
    emoji: '😊',
    answer: 'sad',
    wrong: ['glad', 'funny', 'kind'],
    explain: 'Happy and sad are opposites.',
  }),
  mc({
    id: 'eng_mean_06',
    topic: MEANING,
    prompt: 'What is the opposite of "fast"?',
    emoji: '🐇',
    answer: 'slow',
    wrong: ['quick', 'tall', 'loud'],
    explain: 'Fast and slow are opposites.',
  }),
  mc({
    id: 'eng_mean_07',
    topic: MEANING,
    prompt: 'Which word rhymes with "cat"?',
    emoji: '🐱',
    answer: 'hat',
    wrong: ['cot', 'cap', 'car'],
    explain: 'Cat and hat both end with the at sound.',
  }),
  mc({
    id: 'eng_mean_08',
    topic: MEANING,
    prompt: 'Which word rhymes with "bee"?',
    emoji: '🐝',
    answer: 'tree',
    wrong: ['bed', 'bat', 'bin'],
    explain: 'Bee and tree both end with the ee sound.',
  }),
  mc({
    id: 'eng_mean_09',
    topic: MEANING,
    prompt: 'Which word rhymes with "cake"?',
    emoji: '🎂',
    answer: 'lake',
    wrong: ['cook', 'kite', 'cap'],
    explain: 'Cake and lake both end with the ake sound.',
  }),
  mc({
    id: 'eng_mean_10',
    topic: MEANING,
    prompt: 'Which one is NOT a colour?',
    answer: 'apple',
    wrong: ['red', 'blue', 'green'],
    explain: 'Red, blue and green are colours, but apple is a fruit.',
  }),
  mc({
    id: 'eng_mean_11',
    topic: MEANING,
    prompt: 'Which one is NOT an animal?',
    answer: 'chair',
    wrong: ['tiger', 'cow', 'monkey'],
    explain: 'A chair is a thing we sit on, not an animal.',
  }),
  mc({
    id: 'eng_mean_12',
    topic: MEANING,
    prompt: 'Which one is a fruit?',
    answer: 'mango',
    wrong: ['carrot', 'bread', 'egg'],
    explain: 'A mango is a sweet fruit.',
  }),
  mc({
    id: 'eng_mean_13',
    topic: MEANING,
    prompt: 'What day comes after Monday?',
    emoji: '📅',
    answer: 'Tuesday',
    wrong: ['Sunday', 'Wednesday', 'Friday'],
    explain: 'Monday, then Tuesday, then Wednesday.',
  }),
  mc({
    id: 'eng_mean_14',
    topic: MEANING,
    prompt: 'What day comes before Saturday?',
    emoji: '📅',
    answer: 'Friday',
    wrong: ['Sunday', 'Thursday', 'Monday'],
    explain: 'Friday comes just before Saturday.',
  }),
  mc({
    id: 'eng_mean_15',
    topic: MEANING,
    prompt: 'Which day is on the weekend?',
    emoji: '📅',
    answer: 'Sunday',
    wrong: ['Monday', 'Wednesday', 'Thursday'],
    explain: 'Saturday and Sunday are the weekend days.',
  }),
  mc({
    id: 'eng_mean_16',
    topic: MEANING,
    prompt: 'Which word means the same as "little"?',
    emoji: '🐜',
    answer: 'small',
    wrong: ['big', 'tall', 'long'],
    explain: 'Little and small mean the same thing.',
  }),
];

// ── 12. Reading for meaning ────────────────────────────────────────────────

const readingQuestions: P1QuestionItem[] = [
  read(
    'eng_read_01',
    'Ali has a red ball. He plays with it at the playground.',
    "What colour is Ali's ball?",
    'red',
    ['blue', 'green', 'yellow'],
    'The story says Ali has a red ball.',
  ),
  read(
    'eng_read_02',
    'Mei Ling goes to the hawker centre with Grandpa. She eats chicken rice. Grandpa drinks hot tea.',
    'What does Mei Ling eat?',
    'chicken rice',
    ['hot tea', 'noodles', 'bread'],
    'The story says Mei Ling eats chicken rice.',
  ),
  read(
    'eng_read_03',
    'Ravi takes the MRT to the zoo with Mum. He sees an elephant and a tiger.',
    'How does Ravi go to the zoo?',
    'by MRT',
    ['by bus', 'by taxi', 'by bicycle'],
    'The story says Ravi takes the MRT to the zoo.',
  ),
  read(
    'eng_read_04',
    'Siti plays at the void deck with her friends. It starts to rain. They run home.',
    'What do the children do when it rains?',
    'They run home.',
    ['They swim.', 'They eat lunch.', 'They go to the zoo.'],
    'The story says they run home when it starts to rain.',
  ),
  read(
    'eng_read_05',
    'Wei Jie has three goldfish. They live in a small tank. Wei Jie feeds them every morning.',
    'How many goldfish does Wei Jie have?',
    'three',
    ['two', 'four', 'five'],
    'The story says Wei Jie has three goldfish.',
  ),
  read(
    'eng_read_06',
    "It is Siti's birthday. Mum makes a big chocolate cake. Siti is very happy.",
    'How does Siti feel?',
    'happy',
    ['sad', 'angry', 'scared'],
    'The story says Siti is very happy.',
  ),
  read(
    'eng_read_07',
    'Ali drops his ice cream at the playground. He starts to cry. His friend Ravi gives him a hug.',
    'Why does Ali cry?',
    'His ice cream fell down.',
    ['He fell down.', 'He lost his bag.', 'Ravi took his ball.'],
    'Ali cries because he drops his ice cream.',
  ),
  read(
    'eng_read_08',
    "Mei Ling wakes up at 7 o'clock. She brushes her teeth. Then she eats breakfast.",
    'What does Mei Ling do after she brushes her teeth?',
    'She eats breakfast.',
    ['She wakes up.', 'She goes to sleep.', 'She takes a bath.'],
    'The story says then she eats breakfast.',
  ),
  read(
    'eng_read_09',
    "Ravi has a cat called Mimi. Mimi is black and white. Mimi likes to sleep in the sun.",
    "What is the name of Ravi's cat?",
    'Mimi',
    ['Kiki', 'Lulu', 'Coco'],
    "The story says Ravi's cat is called Mimi.",
  ),
  read(
    'eng_read_10',
    'Siti and Dad go to the library on Saturday. Siti borrows two books about dinosaurs.',
    "What are Siti's books about?",
    'dinosaurs',
    ['cats', 'cars', 'fish'],
    'The story says the books are about dinosaurs.',
  ),
  read(
    'eng_read_11',
    'It is a hot day. Wei Jie drinks lots of water. He sits under a big tree to keep cool.',
    'Why does Wei Jie sit under the tree?',
    'to keep cool',
    ['to sleep', 'to read a book', 'to eat lunch'],
    'The story says he sits under the tree to keep cool.',
  ),
  read(
    'eng_read_12',
    "Ali's family has a picnic at East Coast Park. They fly a kite. The kite looks like a fish.",
    'What does the kite look like?',
    'a fish',
    ['a bird', 'a star', 'a heart'],
    'The story says the kite looks like a fish.',
  ),
];

export const ENGLISH_QUESTIONS: P1QuestionItem[] = [
  ...soundQuestions,
  ...blendQuestions,
  ...sightQuestions,
  ...namingQuestions,
  ...pluralQuestions,
  ...pronounQuestions,
  ...tenseQuestions,
  ...positionQuestions,
  ...punctQuestions,
  ...joinQuestions,
  ...meaningQuestions,
  ...readingQuestions,
];

// ── Teacher Tama's lessons ─────────────────────────────────────────────────

export const ENGLISH_LESSONS: P1Lesson[] = [
  lesson(SOUNDS, [
    { say: 'Every letter makes a sound. B says b, like in ball!', visual: { kind: 'emoji', emoji: '🏀' } },
    { say: 'Listen to the start of a word. Sun and sock both start with s.', visual: { kind: 'text', text: 'sun   sock' } },
    { say: 'Words have a middle sound too. Cat, map and hat all have a in the middle.', visual: { kind: 'text', text: 'c a t' } },
    { say: 'Now you try! Listen carefully to each sound.' },
  ]),
  lesson(BLENDS, [
    { say: 'Some letters are best friends and stick together. S and h make sh, like in ship!', visual: { kind: 'emoji', emoji: '🚢' } },
    { say: 'C and h say ch, like chair. T and h say th, like thumb.', visual: { kind: 'text', text: 'ch   th   sh   wh' } },
    { say: 'Two sounds can blend together. F and r make fr, like in frog!', visual: { kind: 'emoji', emoji: '🐸' } },
    { say: 'Some words end with two letters, like duck ends with ck.', visual: { kind: 'text', text: 'du ck' } },
    { say: 'Now you try! Say the word slowly and listen to the start.' },
  ]),
  lesson(SIGHT, [
    { say: 'Sight words are words we see all the time, like the and said.', visual: { kind: 'text', text: 'the   said   was' } },
    { say: 'Some look alike. Said and sad look nearly the same, so look carefully!', visual: { kind: 'text', text: 'said   sad' } },
    { say: 'Was and saw use the same letters, but in a different order.', visual: { kind: 'text', text: 'was   saw' } },
    { say: 'Now you try! Listen, then find the word.' },
  ]),
  lesson(NAMING, [
    { say: 'Naming words tell us the name of a person, animal, place or thing, like teacher, dog and school.', visual: { kind: 'text', text: 'teacher   dog   school' } },
    { say: 'Special names like Siti and Singapore start with a capital letter.', visual: { kind: 'text', text: 'Siti   Singapore' } },
    { say: 'We say a before most words, like a ball.', visual: { kind: 'emoji', emoji: '⚽' } },
    { say: 'We say an before a, e, i, o, u sounds, like an apple and an egg.', visual: { kind: 'text', text: 'a apple ✗   an apple ✓' } },
    { say: 'Now you try!' },
  ]),
  lesson(PLURAL, [
    { say: 'One cat, two cats. For more than one, we often add s.', visual: { kind: 'count', emoji: '🐱', count: 2 } },
    { say: 'Words ending in s, x or sh add es. One box, two boxes. One bus, two buses.', visual: { kind: 'text', text: 'box → boxes   bus → buses' } },
    { say: 'Some words change. One child, many children. One foot, two feet. One mouse, many mice.', visual: { kind: 'text', text: 'child → children   foot → feet' } },
    { say: 'And sheep stays the same! One sheep, five sheep.', visual: { kind: 'emoji', emoji: '🐑' } },
    { say: 'Now you try!' },
  ]),
  lesson(PRONOUN, [
    { say: 'Instead of saying Ravi again and again, we can say he. For a girl like Siti, we say she.', visual: { kind: 'text', text: 'Ravi → he   Siti → she' } },
    { say: 'For a thing, like a ball, we say it. For many people, we say they.', visual: { kind: 'text', text: 'ball → it   Ali and Ravi → they' } },
    { say: 'To show whose it is, we say his bag, her bag, my bag or their bag.', visual: { kind: 'emoji', emoji: '🎒' } },
    { say: 'Now you try!' },
  ]),
  lesson(TENSE, [
    { say: 'Action words tell us what we do, like run, jump and eat.', visual: { kind: 'text', text: 'run   jump   eat' } },
    { say: 'We say I am, he is, and they are.', visual: { kind: 'text', text: 'I am   he is   they are' } },
    { say: 'Things that are happening now use ing. The dog is running!', visual: { kind: 'emoji', emoji: '🐕' } },
    { say: 'Yesterday is in the past. Play becomes played, go becomes went, eat becomes ate.', visual: { kind: 'text', text: 'play → played   go → went   eat → ate' } },
    { say: 'Now you try!' },
  ]),
  lesson(POSITION, [
    { say: 'Position words tell us where things are. The fish is in the water.', visual: { kind: 'emoji', emoji: '🐟' } },
    { say: 'A hat is on your head. When it rains, you stand under an umbrella.', visual: { kind: 'emoji', emoji: '☂️' } },
    { say: 'The sky is above us. The number 2 is between 1 and 3.', visual: { kind: 'text', text: '1   2   3' } },
    { say: 'Now you try!' },
  ]),
  lesson(PUNCT, [
    { say: 'Every sentence starts with a capital letter. And the word I is always a capital!', visual: { kind: 'text', text: 'I like to swim.' } },
    { say: 'Names and days start with a capital letter too, like Ali and Monday.', visual: { kind: 'text', text: 'Ali   Monday' } },
    { say: 'A telling sentence ends with a full stop. A question ends with a question mark.', visual: { kind: 'text', text: 'I can swim.   Can you swim?' } },
    { say: 'A shout or a strong feeling ends with an exclamation mark. Look out!', visual: { kind: 'text', text: 'Look out!' } },
    { say: 'Now you try!' },
  ]),
  lesson(JOIN, [
    { say: 'Joining words join two ideas. And adds things together. I like apples and bananas.', visual: { kind: 'text', text: 'and' } },
    { say: 'But shows something different. I want to play, but it is raining.', visual: { kind: 'text', text: 'but' } },
    { say: 'Because tells us why. So tells us what happens next.', visual: { kind: 'text', text: 'because   so' } },
    { say: 'Now you try!' },
  ]),
  lesson(MEANING, [
    { say: 'Opposites are words that mean very different things, like big and small, hot and cold.', visual: { kind: 'text', text: 'big ↔ small   hot ↔ cold' } },
    { say: 'Rhyming words end with the same sound. Cat, hat and mat all rhyme!', visual: { kind: 'text', text: 'cat   hat   mat' } },
    { say: 'Things can be in groups, like colours, animals and fruits. Red and blue are colours.', visual: { kind: 'row', emojis: ['🔴', '🔵', '🟢'] } },
    { say: 'The days go in order. Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.', visual: { kind: 'emoji', emoji: '📅' } },
    { say: 'Now you try!' },
  ]),
  lesson(READING, [
    { say: 'When we read a story, we think about who, what and where.', visual: { kind: 'emoji', emoji: '📖' } },
    { say: 'Listen. Ali has a red ball. What colour is the ball? Red! The story tells us.', visual: { kind: 'text', text: 'Ali has a red ball.' } },
    { say: 'If you are not sure, read the story again and look for the answer.' },
    { say: 'Now you try!' },
  ]),
];
