import type { P1Lesson, P1QuestionItem, P1ShapeName } from '../p1-curriculum-types';
import { formatCents } from '../p1-curriculum-logic';
import { seededRng, shuffleWith, type Rng } from '../p1-session';
import { lesson, mc, nearNumbers, pad, randInt } from './helpers';

// Primary 1 Mathematics, following the strands of the MOE 2021 Primary
// Mathematics syllabus for P1: whole numbers to 100, addition and subtraction,
// multiplication and division (within 40, with pictures), money (cents up to
// $1 and dollars up to $100, kept separate), length (comparing and measuring
// with non-standard units — cm starts in P2), time, 2D shapes and patterns,
// and picture graphs.
//
// Questions are generated from a fixed seed, so ids are stable across builds
// and a child's "already seen" list stays meaningful.

export const MATH_TOPICS = [
  'Numbers to 100',
  'Number bonds',
  'Adding & subtracting',
  'Word problems',
  'Groups & sharing',
  'Money',
  'Length',
  'Telling time',
  'Shapes & patterns',
  'Picture graphs',
] as const;

const [T_NUM, T_BOND, T_ADDSUB, T_WORD, T_MULDIV, T_MONEY, T_LEN, T_TIME, T_SHAPE, T_GRAPH] = MATH_TOPICS;

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberWord(n: number): string {
  if (n < 20) return ONES[n];
  if (n === 100) return 'one hundred';
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
}

const strs = (ns: number[]) => ns.map(String);
const COUNTABLES = ['🍎', '🍓', '⭐', '🐟', '🎈', '🌸', '🚗', '🍪', '🐥', '⚽'];

// ── Numbers to 100 ──────────────────────────────────────────────────────────
function numbers(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_num_${pad(++k)}`;

  for (let i = 0; i < 6; i++) {
    const n = randInt(rng, 7, 20);
    const emoji = COUNTABLES[i % COUNTABLES.length];
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: `How many are there? Count carefully!`,
      answer: String(n), wrong: strs(nearNumbers(n, 3, rng, 1, 25)),
      explain: `Point and count one by one: there are ${n}.`,
      visual: { kind: 'count', emoji, count: n },
    }));
  }

  for (let i = 0; i < 8; i++) {
    const t = randInt(rng, 1, 9);
    const o = randInt(rng, 0, 9);
    const n = t * 10 + o;
    const wrong = new Set<number>();
    if (o > 0 && o * 10 + t !== n) wrong.add(o * 10 + t);
    for (const w of nearNumbers(n, 4, rng, 1, 99)) if (wrong.size < 3) wrong.add(w);
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: 'What number do the blocks show?',
      audio: 'Each long stick is ten. Each small block is one. What number is it?',
      answer: String(n), wrong: strs([...wrong].slice(0, 3)),
      explain: `${t} tens and ${o} ones make ${n}.`,
      visual: { kind: 'tensOnes', tens: t, ones: o },
    }));
  }

  for (let i = 0; i < 8; i++) {
    const n = randInt(rng, 11, 98);
    const kind = i % 3;
    const answer = kind === 0 ? n + 1 : kind === 1 ? n - 1 : n;
    const prompt =
      kind === 0 ? `What number comes just after ${n}?`
      : kind === 1 ? `What number comes just before ${n}?`
      : `What number is between ${n - 1} and ${n + 1}?`;
    out.push(mc({
      id: id(), topic: T_NUM, prompt,
      answer: String(answer), wrong: strs(nearNumbers(answer, 3, rng, 1, 100).filter(x => x !== answer)),
      explain: kind === 0 ? `After ${n} comes ${n + 1}.` : kind === 1 ? `Before ${n} comes ${n - 1}.` : `${n - 1}, ${n}, ${n + 1}.`,
      visual: { kind: 'text', text: kind === 0 ? `${n}, ?` : kind === 1 ? `?, ${n}` : `${n - 1}, ?, ${n + 1}` },
    }));
  }

  for (let i = 0; i < 6; i++) {
    const set = new Set<number>();
    const base = randInt(rng, 12, 88);
    while (set.size < 4) set.add(Math.min(99, Math.max(1, base + randInt(rng, -11, 11))));
    const ns = [...set];
    const greatest = i % 2 === 0;
    const answer = greatest ? Math.max(...ns) : Math.min(...ns);
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: `Which number is the ${greatest ? 'greatest' : 'smallest'}?`,
      answer: String(answer), wrong: strs(ns.filter(x => x !== answer)),
      explain: `Compare the tens first, then the ones. ${answer} is the ${greatest ? 'greatest' : 'smallest'}.`,
    }));
  }

  for (let i = 0; i < 6; i++) {
    const t = randInt(rng, 2, 9);
    const o = randInt(rng, 1, 9);
    const n = t * 10 + o;
    const wrong = [o * 10 + t !== n ? o * 10 + t : n + 1, t * 10, n + 10 <= 99 ? n + 10 : n - 10];
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: `Which number is "${numberWord(n)}"?`,
      audio: `Which number is ${n}?`,
      answer: String(n), wrong: strs([...new Set(wrong)].filter(x => x !== n).slice(0, 3)),
      explain: `"${numberWord(n)}" is ${t} tens and ${o} ones: ${n}.`,
    }));
  }

  const steps = [1, 2, 5, 10, -1, -2, 10, 5];
  steps.forEach(step => {
    const start = step > 0 ? randInt(rng, 1, 100 - step * 5) : randInt(rng, 10, 60);
    const seq = Array.from({ length: 5 }, (_, j) => start + j * step);
    const hole = randInt(rng, 1, 3);
    const answer = seq[hole];
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: 'What is the missing number in the pattern?',
      answer: String(answer),
      wrong: strs([answer + 1, answer - 1, answer + step * 2].filter((x, j, a) => x !== answer && x > 0 && a.indexOf(x) === j).concat(answer + 10).slice(0, 3)),
      explain: `The numbers go ${step > 0 ? 'up' : 'down'} by ${Math.abs(step)} each time.`,
      visual: { kind: 'text', text: seq.map((x, j) => (j === hole ? '?' : String(x))).join(', ') },
    }));
  });

  const animals = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐵', '🐧'];
  const ordinals = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  const ordinalWords = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  for (let i = 0; i < 5; i++) {
    const row = shuffleWith(animals, rng).slice(0, 6);
    const pos = randInt(rng, 1, 5);
    out.push(mc({
      id: id(), topic: T_NUM,
      prompt: `Which animal is ${ordinals[pos]} in the line, counting from the front?`,
      audio: `Which animal is ${ordinalWords[pos]} in the line, counting from the front?`,
      answer: row[pos], wrong: [row[pos - 1], row[pos + 1] ?? row[0], row[(pos + 3) % 6]].filter((x, j, a) => x !== row[pos] && a.indexOf(x) === j).slice(0, 3),
      explain: `Count from the front: ${ordinalWords.slice(0, pos + 1).join(', ')}.`,
      visual: { kind: 'row', emojis: row },
    }));
  }
  return out.filter(q => q.payload.multipleChoice!.options.length === 4);
}

// ── Number bonds ────────────────────────────────────────────────────────────
function bonds(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  for (let i = 0; i < 24; i++) {
    const whole = i < 14 ? randInt(rng, 5, 10) : randInt(rng, 11, 20);
    const a = randInt(rng, 1, whole - 1);
    const b = whole - a;
    const slot = (['whole', 'partA', 'partB'] as const)[i % 3];
    const answer = slot === 'whole' ? whole : slot === 'partA' ? a : b;
    const options = [answer, ...nearNumbers(answer, 3, rng, 0, 20)];
    out.push({
      id: `math_bond_${pad(i + 1)}`,
      type: 'number_bond',
      topic: T_BOND,
      prompt: slot === 'whole' ? 'What is the whole?' : `Complete the number bond for ${whole}:`,
      audioPromptText: slot === 'whole'
        ? `One part is ${a}. The other part is ${b}. What is the whole?`
        : `The whole is ${whole}. One part is ${slot === 'partA' ? b : a}. What is the missing part?`,
      payload: {
        numberBond: {
          whole: slot === 'whole' ? null : whole,
          partA: slot === 'partA' ? null : a,
          partB: slot === 'partB' ? null : b,
          options,
          correctAnswer: answer,
        },
      },
    });
  }
  return out;
}

// ── Adding & subtracting ────────────────────────────────────────────────────
function addSub(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const push = (a: number, op: '+' | '-', b: number, explain: string) => {
    const answer = op === '+' ? a + b : a - b;
    out.push(mc({
      id: `math_as_${pad(++k)}`, topic: T_ADDSUB,
      prompt: `What is ${a} ${op} ${b}?`,
      audio: `What is ${a} ${op === '+' ? 'plus' : 'minus'} ${b}?`,
      answer: String(answer), wrong: strs(nearNumbers(answer, 3, rng, 0, 100)),
      explain,
      visual: { kind: 'text', text: `${a} ${op} ${b} = ?` },
    }));
  };

  for (let i = 0; i < 6; i++) { // within 10
    const a = randInt(rng, 1, 8); const b = randInt(rng, 1, 10 - a);
    push(a, '+', b, `Start at ${a} and count on ${b}: ${a + b}.`);
  }
  for (let i = 0; i < 6; i++) { // make 10 then add, within 20
    const a = randInt(rng, 6, 9); const b = randInt(rng, 11 - a, 9);
    push(a, '+', b, `Make 10 first: ${a} + ${10 - a} = 10, then add ${b - (10 - a)} more to get ${a + b}.`);
  }
  for (let i = 0; i < 6; i++) { // subtract within 20
    const a = randInt(rng, 11, 19); const b = randInt(rng, 2, 9);
    push(a, '-', b, `Count back ${b} from ${a}, or think of the number bond: ${a - b} and ${b} make ${a}.`);
  }
  for (let i = 0; i < 5; i++) { // tens and ones, no regrouping
    const a = randInt(rng, 2, 8) * 10 + randInt(rng, 0, 4); const b = randInt(rng, 1, 5);
    push(a, '+', b, `Add the ones: ${a % 10} + ${b} = ${(a % 10) + b}. So ${a + b}.`);
  }
  for (let i = 0; i < 4; i++) { // add tens
    const a = randInt(rng, 1, 6) * 10 + randInt(rng, 0, 9); const b = randInt(rng, 1, 3) * 10;
    push(a, '+', b, `Add the tens: ${Math.floor(a / 10)} tens + ${b / 10} tens. The ones stay ${a % 10}. So ${a + b}.`);
  }
  for (let i = 0; i < 4; i++) { // with regrouping
    const a = randInt(rng, 1, 6) * 10 + randInt(rng, 5, 9); const b = randInt(rng, 1, 2) * 10 + randInt(rng, 5, 9);
    push(a, '+', b, `Ones: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}, that is 1 ten and ${(a % 10) + (b % 10) - 10} ones. So ${a + b}.`);
  }
  for (let i = 0; i < 5; i++) { // subtract within 100
    const a = randInt(rng, 3, 9) * 10 + randInt(rng, 0, 9); const b = i < 3 ? randInt(rng, 1, a % 10 || 1) : randInt(rng, 1, 2) * 10;
    push(a, '-', b, `Take away ${b} from ${a}: ${a - b}.`);
  }
  for (let i = 0; i < 5; i++) { // missing number
    const a = randInt(rng, 3, 12); const total = randInt(rng, a + 2, 20); const answer = total - a;
    out.push(mc({
      id: `math_as_${pad(++k)}`, topic: T_ADDSUB,
      prompt: `What number goes in the box?`,
      audio: `${a} plus what number makes ${total}?`,
      answer: String(answer), wrong: strs(nearNumbers(answer, 3, rng, 0, 20)),
      explain: `${a} and ${answer} make ${total}.`,
      visual: { kind: 'text', text: `${a} + ☐ = ${total}` },
    }));
  }
  return out;
}

// ── Word problems ───────────────────────────────────────────────────────────
const NAMES = ['Ali', 'Mei Ling', 'Ravi', 'Siti', 'Jun Wei', 'Priya', 'Hafiz', 'Xin Yi'];
const THINGS = [
  { word: 'marbles', emoji: '🔵' }, { word: 'stickers', emoji: '⭐' }, { word: 'sweets', emoji: '🍬' },
  { word: 'stamps', emoji: '💌' }, { word: 'balloons', emoji: '🎈' }, { word: 'crayons', emoji: '🖍️' },
];

function wordProblems(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const add = (prompt: string, answer: number, explain: string, emoji: string, max = 40) => {
    out.push(mc({
      id: `math_word_${pad(++k)}`, topic: T_WORD, prompt,
      answer: String(answer), wrong: strs(nearNumbers(answer, 3, rng, 0, max)), explain, emoji,
    }));
  };

  for (let i = 0; i < 16; i++) {
    const name = NAMES[i % NAMES.length];
    const other = NAMES[(i + 3) % NAMES.length];
    const thing = THINGS[i % THINGS.length];
    const kind = i % 4;
    if (kind === 0) {
      const a = randInt(rng, 5, 12); const b = randInt(rng, 3, 8);
      add(`${name} has ${a} ${thing.word}. ${other} gives ${name} ${b} more. How many ${thing.word} does ${name} have now?`,
        a + b, `"More" means add: ${a} + ${b} = ${a + b}.`, thing.emoji);
    } else if (kind === 1) {
      const a = randInt(rng, 11, 20); const b = randInt(rng, 2, 9);
      add(`${name} has ${a} ${thing.word}. ${name} gives away ${b}. How many ${thing.word} are left?`,
        a - b, `"Gives away" means take away: ${a} − ${b} = ${a - b}.`, thing.emoji);
    } else if (kind === 2) {
      const b = randInt(rng, 4, 10); const a = b + randInt(rng, 2, 8);
      add(`${name} has ${a} ${thing.word}. ${other} has ${b} ${thing.word}. How many more ${thing.word} does ${name} have?`,
        a - b, `To find "how many more", subtract: ${a} − ${b} = ${a - b}.`, thing.emoji);
    } else {
      const a = randInt(rng, 10, 40); const b = randInt(rng, 10, 30);
      add(`There are ${a} children in Class 1A and ${b} children in Class 1B. How many children are there altogether?`,
        a + b, `"Altogether" means add: ${a} + ${b} = ${a + b}.`, '🧒', 100);
    }
  }
  return out;
}

// ── Groups & sharing (multiplication and division within 40) ───────────────
function groupsSharing(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_grp_${pad(++k)}`;
  const items = ['🍎', '🍪', '🐟', '🌸', '⚽', '🍬'];

  for (let i = 0; i < 6; i++) {
    const g = randInt(rng, 2, 5); const e = randInt(rng, 2, Math.min(8, Math.floor(40 / g)));
    out.push(mc({
      id: id(), topic: T_MULDIV,
      prompt: `There are ${g} groups of ${e}. How many altogether?`,
      answer: String(g * e), wrong: strs(nearNumbers(g * e, 3, rng, 1, 40).filter(x => x !== g + e).concat(g + e).slice(-3)),
      explain: `${g} groups of ${e}: ${Array(g).fill(e).join(' + ')} = ${g * e}.`,
      visual: { kind: 'groups', emoji: items[i % items.length], groups: g, each: e },
    }));
  }
  for (let i = 0; i < 4; i++) {
    const g = randInt(rng, 3, 5); const e = randInt(rng, 2, 5);
    out.push(mc({
      id: id(), topic: T_MULDIV,
      prompt: `What is ${Array(g).fill(e).join(' + ')}?`,
      answer: String(g * e), wrong: strs(nearNumbers(g * e, 3, rng, 1, 40)),
      explain: `That is ${g} groups of ${e}, which is ${g * e}.`,
    }));
  }
  for (let i = 0; i < 5; i++) {
    const n = randInt(rng, 2, 5); const each = randInt(rng, 2, 6); const total = n * each;
    const name = NAMES[i % NAMES.length];
    out.push(mc({
      id: id(), topic: T_MULDIV,
      prompt: `${name} shares ${total} cookies equally among ${n} friends. How many cookies does each friend get?`,
      answer: String(each), wrong: strs(nearNumbers(each, 3, rng, 1, 20)),
      explain: `Share them out one by one into ${n} groups: each friend gets ${each}.`,
      visual: { kind: 'count', emoji: '🍪', count: total },
    }));
  }
  for (let i = 0; i < 4; i++) {
    const size = [2, 5, 10, 4][i]; const bags = randInt(rng, 2, Math.min(6, Math.floor(40 / size))); const total = size * bags;
    out.push(mc({
      id: id(), topic: T_MULDIV,
      prompt: `${total} apples are put into bags of ${size}. How many bags are there?`,
      answer: String(bags), wrong: strs(nearNumbers(bags, 3, rng, 1, 20)),
      explain: `Make groups of ${size}: ${Array(bags).fill(size).join(' + ')} = ${total}, so ${bags} bags.`,
      visual: { kind: 'count', emoji: '🍎', count: total },
    }));
  }
  return out;
}

// ── Money ───────────────────────────────────────────────────────────────────
const CENT_COINS = [5, 10, 20, 50];
const DOLLAR_MONEY = [100, 200, 500, 1000]; // $1 coin, $2, $5, $10 notes

const CENT_ITEMS = [
  { name: 'Curry Puff', emoji: '🥟', price: 90 }, { name: 'Packet Drink', emoji: '🧃', price: 70 },
  { name: 'Fish Ball Stick', emoji: '🍢', price: 60 }, { name: 'Banana', emoji: '🍌', price: 45 },
  { name: 'Ice Cream', emoji: '🍦', price: 85 }, { name: 'Kaya Bun', emoji: '🍞', price: 75 },
  { name: 'Apple', emoji: '🍎', price: 55 }, { name: 'Sweet Corn Cup', emoji: '🌽', price: 95 },
];
const DOLLAR_ITEMS = [
  { name: 'Storybook', emoji: '📖', price: 700 }, { name: 'Toy Car', emoji: '🚗', price: 1300 },
  { name: 'Water Bottle', emoji: '🥤', price: 900 }, { name: 'Pencil Box', emoji: '✏️', price: 400 },
  { name: 'Lunch Box', emoji: '🍱', price: 1200 }, { name: 'Art Set', emoji: '🎨', price: 1600 },
  { name: 'Football', emoji: '⚽', price: 1800 }, { name: 'Plush Toy', emoji: '🧸', price: 1100 },
];

function money(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_money_${pad(++k)}`;

  CENT_ITEMS.forEach(item => out.push({
    id: id(), type: 'singapore_money', topic: T_MONEY,
    prompt: `Recess time! Pay exactly ${formatCents(item.price)} for the ${item.name}.`,
    audioPromptText: `Put coins on the tray to pay ${item.price} cents for the ${item.name}.`,
    targetVisual: item.emoji,
    payload: { moneyCanteen: { itemName: item.name, itemPriceCents: item.price, availableCoins: CENT_COINS } },
  }));
  DOLLAR_ITEMS.forEach(item => out.push({
    id: id(), type: 'singapore_money', topic: T_MONEY,
    prompt: `At the bookshop: pay exactly ${formatCents(item.price).replace('.00', '')} for the ${item.name}.`,
    audioPromptText: `Use coins and notes to pay ${item.price / 100} dollars for the ${item.name}.`,
    targetVisual: item.emoji,
    payload: { moneyCanteen: { itemName: item.name, itemPriceCents: item.price, availableCoins: DOLLAR_MONEY } },
  }));

  for (let i = 0; i < 6; i++) {
    const n = randInt(rng, 2, 4);
    const coins = Array.from({ length: n }, () => CENT_COINS[randInt(rng, 0, 3)]).sort((a, b) => b - a);
    let total = coins.reduce((s, c) => s + c, 0);
    if (total > 100) { coins.pop(); total = coins.reduce((s, c) => s + c, 0); }
    const wrong = [total + 10, total - 5 > 0 ? total - 5 : total + 5, total + 20].filter(x => x !== total && x <= 120);
    out.push(mc({
      id: id(), topic: T_MONEY,
      prompt: 'How much money is there?',
      answer: formatCents(total), wrong: wrong.map(formatCents).slice(0, 3),
      explain: `Count from the biggest coin: ${coins.map(formatCents).join(' + ')} = ${formatCents(total)}.`,
      visual: { kind: 'money', cents: coins },
    }));
  }
  for (let i = 0; i < 5; i++) {
    const notes = Array.from({ length: randInt(rng, 2, 4) }, () => [200, 500, 1000, 100][randInt(rng, 0, 3)]).sort((a, b) => b - a);
    const total = notes.reduce((s, c) => s + c, 0) / 100;
    out.push(mc({
      id: id(), topic: T_MONEY,
      prompt: 'How much money is there?',
      answer: `$${total}`, wrong: [total + 1, total + 5, total - 1].filter(x => x > 0 && x !== total).map(x => `$${x}`),
      explain: `Count from the biggest: ${notes.map(c => `$${c / 100}`).join(' + ')} = $${total}.`,
      visual: { kind: 'money', cents: notes },
    }));
  }

  const sets: [number, string, string[], string][] = [
    [100, '50¢ + 50¢', ['50¢ + 20¢ + 20¢', '20¢ + 20¢ + 20¢ + 20¢', '50¢ + 10¢ + 20¢'], '50¢ and 50¢ make 100¢, which is $1.'],
    [100, '50¢ + 20¢ + 20¢ + 10¢', ['50¢ + 20¢ + 10¢', '20¢ + 20¢ + 20¢', '50¢ + 20¢ + 20¢'], '50 + 20 + 20 + 10 = 100 cents = $1.'],
    [50, '20¢ + 20¢ + 10¢', ['20¢ + 20¢', '20¢ + 10¢ + 10¢', '10¢ + 10¢ + 10¢ + 10¢'], '20 + 20 + 10 = 50 cents.'],
    [1000, '$5 + $5', ['$5 + $2 + $2', '$2 + $2 + $2 + $2', '$5 + $2 + $1'], 'Two $5 notes make $10.'],
    [500, '$2 + $2 + $1', ['$2 + $2', '$2 + $1 + $1', '$1 + $1 + $1 + $1'], '$2 + $2 + $1 = $5.'],
  ];
  sets.forEach(([target, answer, wrong, explain]) => out.push(mc({
    id: id(), topic: T_MONEY,
    prompt: `Which set of money makes ${formatCents(target).replace('.00', '')}?`,
    answer, wrong, explain,
  })));

  for (let i = 0; i < 6; i++) {
    const cents = i < 3;
    const a = cents ? randInt(rng, 2, 6) * 10 : randInt(rng, 3, 12);
    const b = cents ? randInt(rng, 1, 4) * 10 : randInt(rng, 2, 8);
    const spend = i % 2 === 1;
    const name = NAMES[(i + 2) % NAMES.length];
    const fmt = (n: number) => (cents ? `${n}¢` : `$${n}`);
    const answer = spend ? (cents ? a + b : a + b) - b : a + b;
    if (!spend) {
      out.push(mc({
        id: id(), topic: T_MONEY,
        prompt: `A pencil costs ${fmt(a)} and an eraser costs ${fmt(b)}. How much do they cost altogether?`,
        answer: fmt(a + b), wrong: [a + b + (cents ? 10 : 1), a + b - (cents ? 10 : 1), Math.abs(a - b)].map(fmt),
        explain: `Add: ${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}.`, emoji: '✏️',
      }));
    } else {
      const have = a + b;
      out.push(mc({
        id: id(), topic: T_MONEY,
        prompt: `${name} has ${fmt(have)}. ${name} spends ${fmt(b)}. How much money is left?`,
        answer: fmt(answer), wrong: [answer + (cents ? 10 : 1), have + b, answer - (cents ? 10 : 1)].filter(x => x > 0 && x !== answer).map(fmt),
        explain: `Take away: ${fmt(have)} − ${fmt(b)} = ${fmt(answer)}.`, emoji: '👛',
      }));
    }
  }
  return out.filter(q => !q.payload.multipleChoice || q.payload.multipleChoice.options.length === 4);
}

// ── Length ──────────────────────────────────────────────────────────────────
const RIBBON_COLOURS = ['#F472B6', '#60A5FA', '#34D399', '#FBBF24'];

function length(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_len_${pad(++k)}`;
  const labels = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < 6; i++) {
    const units = shuffleWith([3, 4, 5, 6, 7, 8, 9], rng).slice(0, 4);
    const items = labels.map((label, j) => ({ label: `Ribbon ${label}`, units: units[j], color: RIBBON_COLOURS[j] }));
    const longest = i % 2 === 0;
    const target = longest ? Math.max(...units) : Math.min(...units);
    const answer = items.find(it => it.units === target)!.label;
    out.push(mc({
      id: id(), topic: T_LEN,
      prompt: `Which ribbon is the ${longest ? 'longest' : 'shortest'}?`,
      answer, wrong: items.filter(it => it.label !== answer).map(it => it.label),
      explain: `Line them up at one end and compare. ${answer} is the ${longest ? 'longest' : 'shortest'}.`,
      visual: { kind: 'lengths', items },
    }));
  }
  const things = [['pencil', '📎'], ['ruler', '📎'], ['book', '🟦'], ['spoon', '🟦'], ['shoe', '📎'], ['straw', '🟦']] as const;
  things.forEach(([thing, unit], i) => {
    const n = randInt(rng, 3, 9);
    out.push(mc({
      id: id(), topic: T_LEN,
      prompt: `How long is the ${thing}? Count the ${unit === '📎' ? 'paper clips' : 'blocks'}.`,
      answer: `${n} ${unit === '📎' ? 'paper clips' : 'blocks'}`,
      wrong: nearNumbers(n, 3, rng, 1, 12).map(x => `${x} ${unit === '📎' ? 'paper clips' : 'blocks'}`),
      explain: `Count the units from one end to the other: ${n}.`,
      visual: { kind: 'lengths', items: [{ label: thing, units: n, color: RIBBON_COLOURS[i % 4] }], unitEmoji: unit },
    }));
  });
  for (let i = 0; i < 4; i++) {
    const a = randInt(rng, 6, 10); const b = randInt(rng, 2, a - 2);
    out.push(mc({
      id: id(), topic: T_LEN,
      prompt: `How many paper clips longer is Ribbon A than Ribbon B?`,
      answer: String(a - b), wrong: strs(nearNumbers(a - b, 3, rng, 1, 10)),
      explain: `${a} − ${b} = ${a - b}. Ribbon A is ${a - b} paper clips longer.`,
      visual: { kind: 'lengths', items: [{ label: 'Ribbon A', units: a, color: RIBBON_COLOURS[0] }, { label: 'Ribbon B', units: b, color: RIBBON_COLOURS[1] }], unitEmoji: '📎' },
    }));
  }
  return out;
}

// ── Telling time ────────────────────────────────────────────────────────────
export function timeLabel(hour: number, minute: number): string {
  if (minute === 0) return `${hour} o'clock`;
  if (minute === 30) return `half past ${hour}`;
  return `${hour}.${String(minute).padStart(2, '0')}`;
}
const wrapHour = (h: number) => ((h - 1 + 12) % 12) + 1;

function time(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const hours = shuffleWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng);
  const add = (hour: number, minute: number, wrong: string[], explain: string) => {
    out.push(mc({
      id: `math_time_${pad(++k)}`, topic: T_TIME,
      prompt: 'What time is it?',
      answer: timeLabel(hour, minute), wrong, explain,
      visual: { kind: 'clock', hour, minute },
    }));
  };

  hours.slice(0, 6).forEach(h => {
    const swapped = h === 12 ? `half past 12` : `12 o'clock`;
    add(h, 0, [timeLabel(wrapHour(h + 1), 0), swapped, `half past ${h}`],
      `The long hand points to 12 and the short hand points to ${h}: ${h} o'clock.`);
  });
  hours.slice(6, 12).forEach(h => {
    add(h, 30, [`half past ${wrapHour(h + 1)}`, `${h} o'clock`, `${wrapHour(h + 1)} o'clock`],
      `The long hand points to 6, so it is half past. The short hand is just after ${h}: half past ${h}.`);
  });
  for (let i = 0; i < 8; i++) {
    const h = randInt(rng, 1, 12);
    const m = [5, 10, 15, 20, 25, 35, 40, 45, 50, 55][randInt(rng, 0, 9)];
    const misread = m / 5; // reading the number the long hand points at as minutes
    add(h, m, [
      timeLabel(wrapHour(h + 1), m),
      `${h}.${String(misread).padStart(2, '0')}`,
      timeLabel(h, m === 55 ? 50 : m + 5),
    ], `The short hand has passed ${h}. The long hand points to ${misread}: count in fives, ${m} minutes. So ${timeLabel(h, m)}.`);
  }
  return out;
}

// ── Shapes & patterns ───────────────────────────────────────────────────────
const SHAPES: P1ShapeName[] = ['circle', 'square', 'rectangle', 'triangle', 'half-circle', 'quarter-circle'];

function shapes(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_shape_${pad(++k)}`;

  SHAPES.forEach(shape => out.push(mc({
    id: id(), topic: T_SHAPE,
    prompt: 'What is the name of this shape?',
    answer: shape, wrong: shuffleWith(SHAPES.filter(s => s !== shape), rng).slice(0, 3),
    explain: {
      circle: 'A circle is round with no corners.',
      square: 'A square has 4 equal sides and 4 corners.',
      rectangle: 'A rectangle has 4 sides and 4 corners; 2 long sides and 2 short sides.',
      triangle: 'A triangle has 3 sides and 3 corners.',
      'half-circle': 'A half circle is a circle cut into 2 equal parts.',
      'quarter-circle': 'A quarter circle is a circle cut into 4 equal parts.',
    }[shape],
    visual: { kind: 'shapes', items: [shape] },
  })));

  const facts: [string, string, string[], string, P1ShapeName | null][] = [
    ['How many sides does a triangle have?', '3', ['4', '2', '5'], 'Tri means three: a triangle has 3 sides.', 'triangle'],
    ['How many corners does a square have?', '4', ['3', '5', '0'], 'A square has 4 corners.', 'square'],
    ['How many corners does a circle have?', '0', ['1', '2', '4'], 'A circle is round all the way; it has no corners.', 'circle'],
    ['How many sides does a rectangle have?', '4', ['3', '2', '6'], 'A rectangle has 4 sides.', 'rectangle'],
    ['Which shape has no corners?', 'circle', ['square', 'triangle', 'rectangle'], 'A circle has no corners.', null],
    ['Which shape has 3 sides?', 'triangle', ['square', 'circle', 'rectangle'], 'A triangle has 3 sides.', null],
  ];
  facts.forEach(([prompt, answer, wrong, explain, shape]) => out.push(mc({
    id: id(), topic: T_SHAPE, prompt, answer, wrong, explain,
    visual: shape ? { kind: 'shapes', items: [shape] } : undefined,
  })));

  const patterns: P1ShapeName[][] = [
    ['circle', 'square'], ['triangle', 'circle'], ['square', 'square', 'triangle'],
    ['circle', 'triangle', 'square'], ['rectangle', 'circle', 'circle'], ['half-circle', 'square'],
  ];
  patterns.forEach(unit => {
    const seq: P1ShapeName[] = Array.from({ length: unit.length * 2 + 1 }, (_, i) => unit[i % unit.length]);
    const answer = unit[seq.length % unit.length];
    out.push(mc({
      id: id(), topic: T_SHAPE,
      prompt: 'What shape comes next in the pattern?',
      answer, wrong: shuffleWith(SHAPES.filter(s => s !== answer), rng).slice(0, 3),
      explain: `The pattern repeats: ${unit.join(', ')}. Next is ${answer}.`,
      visual: { kind: 'shapes', items: [...seq, '?'] },
    }));
  });
  return out;
}

// ── Picture graphs ──────────────────────────────────────────────────────────
const GRAPH_SETS = [
  { title: 'Favourite fruits of Class 1A', rows: [['Apple', '🍎'], ['Banana', '🍌'], ['Grapes', '🍇'], ['Orange', '🍊']], noun: 'children' },
  { title: 'How we come to school', rows: [['Bus', '🚌'], ['MRT', '🚇'], ['Car', '🚗'], ['Walk', '🚶']], noun: 'children' },
  { title: 'Pets in our class', rows: [['Dog', '🐶'], ['Cat', '🐱'], ['Fish', '🐟'], ['Bird', '🐦']], noun: 'pets' },
  { title: 'Favourite colours', rows: [['Red', '🟥'], ['Blue', '🟦'], ['Green', '🟩'], ['Yellow', '🟨']], noun: 'children' },
] as const;

function graphs(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  GRAPH_SETS.forEach(set => {
    const counts = shuffleWith([2, 3, 4, 5, 6, 7, 8], rng).slice(0, 4);
    const rows = set.rows.map(([label, emoji], i) => ({ label, emoji, count: counts[i] }));
    const visual = { kind: 'pictureGraph' as const, title: set.title, rows };
    const labels = rows.map(r => r.label);
    const most = rows.reduce((a, b) => (b.count > a.count ? b : a));
    const least = rows.reduce((a, b) => (b.count < a.count ? b : a));
    const pickRow = rows[randInt(rng, 0, 3)];
    const [r1, r2] = [...rows].sort((a, b) => b.count - a.count);
    const total = counts.reduce((s, c) => s + c, 0);

    out.push(mc({ id: `math_graph_${pad(++k)}`, topic: T_GRAPH, visual,
      prompt: `How many ${set.noun} chose ${pickRow.label}?`,
      answer: String(pickRow.count), wrong: strs(nearNumbers(pickRow.count, 3, rng, 1, 10)),
      explain: `Count the pictures in the ${pickRow.label} row: ${pickRow.count}.` }));
    out.push(mc({ id: `math_graph_${pad(++k)}`, topic: T_GRAPH, visual,
      prompt: 'Which is the most popular?',
      answer: most.label, wrong: labels.filter(l => l !== most.label),
      explain: `The ${most.label} row has the most pictures: ${most.count}.` }));
    out.push(mc({ id: `math_graph_${pad(++k)}`, topic: T_GRAPH, visual,
      prompt: 'Which is the least popular?',
      answer: least.label, wrong: labels.filter(l => l !== least.label),
      explain: `The ${least.label} row has the fewest pictures: ${least.count}.` }));
    out.push(mc({ id: `math_graph_${pad(++k)}`, topic: T_GRAPH, visual,
      prompt: `How many more chose ${r1.label} than ${r2.label}?`,
      answer: String(r1.count - r2.count), wrong: strs(nearNumbers(r1.count - r2.count, 3, rng, 0, 10)),
      explain: `${r1.count} − ${r2.count} = ${r1.count - r2.count}.` }));
    out.push(mc({ id: `math_graph_${pad(++k)}`, topic: T_GRAPH, visual,
      prompt: `How many ${set.noun} are there in all?`,
      answer: String(total), wrong: strs(nearNumbers(total, 3, rng, 1, 40)),
      explain: `Add all the rows: ${counts.join(' + ')} = ${total}.` }));
  });
  return out;
}

// ── Challenge: P1 stretch / P2 preview, unlocked per topic ──────────────────
// Numbers to 1000, add/subtract within 1000, the 2/3/4/5/10 times tables,
// dollars-and-cents, cm, and "1 hour later". Only drawn once a topic is strong.
function challenge(rng: Rng): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `math_ch_${pad(++k)}`;
  const lvl = (q: P1QuestionItem): P1QuestionItem => ({ ...q, level: 2 });

  for (let i = 0; i < 6; i++) {
    const h = randInt(rng, 1, 9); const t = randInt(rng, 0, 9); const o = randInt(rng, 1, 9);
    const n = h * 100 + t * 10 + o;
    out.push(lvl(mc({
      id: id(), topic: T_NUM,
      prompt: `What number is ${h} hundreds, ${t} tens and ${o} ones?`,
      answer: String(n), wrong: strs([h * 100 + o * 10 + t, h * 10 + t + o, n + 100 <= 999 ? n + 100 : n - 100].filter(x => x !== n)).concat(String(n + 1)).slice(0, 3),
      explain: `${h} hundreds is ${h * 100}, ${t} tens is ${t * 10}, ${o} ones is ${o}: ${n}.`,
    })));
  }
  for (let i = 0; i < 4; i++) {
    const set = new Set<number>();
    while (set.size < 4) set.add(randInt(rng, 101, 999));
    const ns = [...set]; const answer = Math.max(...ns);
    out.push(lvl(mc({
      id: id(), topic: T_NUM, prompt: 'Which number is the greatest?',
      answer: String(answer), wrong: strs(ns.filter(x => x !== answer)),
      explain: 'Compare the hundreds first, then the tens, then the ones.',
    })));
  }
  for (let i = 0; i < 8; i++) {
    const plus = i % 2 === 0;
    const a = randInt(rng, 120, 780); const b = randInt(rng, 11, plus ? 199 : Math.min(199, a - 11));
    const ans = plus ? a + b : a - b;
    out.push(lvl(mc({
      id: id(), topic: T_ADDSUB,
      prompt: `What is ${a} ${plus ? '+' : '-'} ${b}?`, audio: `What is ${a} ${plus ? 'plus' : 'minus'} ${b}?`,
      answer: String(ans), wrong: strs([ans + 10, ans - 10, ans + 100, ans + 1].filter(x => x > 0).slice(0, 3)),
      explain: `Work in columns: ones, then tens, then hundreds. ${a} ${plus ? '+' : '−'} ${b} = ${ans}.`,
      visual: { kind: 'text', text: `${a} ${plus ? '+' : '−'} ${b} = ?` },
    })));
  }
  const tables = [2, 3, 4, 5, 10];
  for (let i = 0; i < 12; i++) {
    const a = tables[i % tables.length]; const b = randInt(rng, 2, 10);
    out.push(lvl(mc({
      id: id(), topic: T_MULDIV,
      prompt: `What is ${b} × ${a}?`, audio: `What is ${b} times ${a}?`,
      answer: String(a * b), wrong: strs([a * b + a, a * b - a, a + b].filter(x => x > 0 && x !== a * b)).concat(String(a * b + 1)).slice(0, 3),
      explain: `${b} groups of ${a}: count in ${a}s — ${Array.from({ length: b }, (_, j) => a * (j + 1)).join(', ')}.`,
    })));
  }
  for (let i = 0; i < 4; i++) {
    const total = randInt(rng, 2, 10) * 5; const each = 5;
    out.push(lvl(mc({
      id: id(), topic: T_MULDIV,
      prompt: `What is ${total} ÷ ${each}?`, audio: `What is ${total} divided by ${each}?`,
      answer: String(total / each), wrong: strs(nearNumbers(total / each, 3, rng, 1, 20)),
      explain: `How many 5s make ${total}? ${total / each}.`,
    })));
  }
  const prices = [120, 250, 340, 185, 205];
  prices.forEach((price, i) => {
    if (i < 3) {
      out.push(lvl({
        id: id(), type: 'singapore_money', topic: T_MONEY,
        prompt: `Pay exactly ${formatCents(price)} for a cup of Milo.`,
        audioPromptText: `Pay ${Math.floor(price / 100)} dollars and ${price % 100} cents.`,
        targetVisual: '☕',
        payload: { moneyCanteen: { itemName: 'Hot Milo', itemPriceCents: price, availableCoins: [5, 10, 20, 50, 100, 200] } },
      }));
    } else {
      out.push(lvl(mc({
        id: id(), topic: T_MONEY, prompt: `How many cents is ${formatCents(price)}?`,
        answer: `${price}¢`, wrong: [`${price + 10}¢`, `${Math.floor(price / 100)}${price % 100}0¢`, `${price - 100}¢`],
        explain: `$1 is 100¢, so ${formatCents(price)} is ${price}¢.`,
      })));
    }
  });
  for (let i = 0; i < 3; i++) {
    const a = randInt(rng, 15, 40); const b = randInt(rng, 5, a - 3);
    out.push(lvl(mc({
      id: id(), topic: T_LEN,
      prompt: `Ribbon A is ${a} cm long. Ribbon B is ${b} cm long. How much longer is Ribbon A?`,
      answer: `${a - b} cm`, wrong: [`${a + b} cm`, `${a - b + 1} cm`, `${a - b - 1} cm`],
      explain: `${a} cm − ${b} cm = ${a - b} cm. (cm means centimetre.)`, emoji: '📏',
    })));
  }
  for (let i = 0; i < 4; i++) {
    const h = randInt(rng, 1, 11); const m = [0, 30, 15, 45][i];
    out.push(lvl(mc({
      id: id(), topic: T_TIME,
      prompt: 'What time will it be 1 hour later?',
      answer: timeLabel(h + 1, m), wrong: [timeLabel(h, m), timeLabel(wrapHour(h + 2), m), timeLabel(h + 1, m === 0 ? 30 : 0)],
      explain: `1 hour later, the short hand moves on to the next number: ${timeLabel(h + 1, m)}.`,
      visual: { kind: 'clock', hour: h, minute: m },
    })));
  }
  [['half', 'A cake is cut into 2 equal parts. Each part is one…', ['quarter', 'third', 'whole']],
    ['quarter', 'A pizza is cut into 4 equal parts. Each part is one…', ['half', 'third', 'whole']]].forEach(([answer, prompt, wrong]) => {
    out.push(lvl(mc({
      id: id(), topic: T_SHAPE, prompt: prompt as string,
      answer: answer as string, wrong: wrong as string[],
      explain: '2 equal parts are halves; 4 equal parts are quarters.',
      visual: { kind: 'shapes', items: [answer === 'half' ? 'half-circle' : 'quarter-circle'] },
    })));
  });
  return out;
}

export const MATH_QUESTIONS: P1QuestionItem[] = [
  ...numbers(seededRng(101)),
  ...bonds(seededRng(202)),
  ...addSub(seededRng(303)),
  ...wordProblems(seededRng(404)),
  ...groupsSharing(seededRng(505)),
  ...money(seededRng(606)),
  ...length(seededRng(707)),
  ...time(seededRng(808)),
  ...shapes(seededRng(909)),
  ...graphs(seededRng(1010)),
  ...challenge(seededRng(1111)),
];

// ── Teacher Tama's lessons ──────────────────────────────────────────────────
export const MATH_LESSONS: P1Lesson[] = [
  lesson(T_NUM, [
    { say: 'Numbers tell us how many. When we count, we touch each thing once and say one number for it.', visual: { kind: 'count', emoji: '🍎', count: 7 } },
    { say: 'A long stick is ten. Small blocks are ones. Three tens and four ones make thirty-four.', visual: { kind: 'tensOnes', tens: 3, ones: 4 } },
    { say: 'To find the bigger number, look at the tens first. 52 has 5 tens, 48 has only 4 tens. So 52 is bigger!', visual: { kind: 'text', text: '52 > 48' } },
    { say: 'In a pattern, find the jump. 10, 20, 30, 40 — it goes up by ten each time!', visual: { kind: 'text', text: '10, 20, 30, 40, 50' } },
    { say: 'First, second, third tell us the order. The one at the front is first.', visual: { kind: 'row', emojis: ['🐶', '🐱', '🐰', '🐻'] } },
    { say: 'Now you try! Count carefully and look at the tens.' },
  ]),
  lesson(T_BOND, [
    { say: 'A number bond shows a whole and its two parts. The whole is at the top.', visual: { kind: 'text', text: '    8\n  /   \\\n 5     3' } },
    { say: '5 and 3 make 8. So 8 is the whole, and 5 and 3 are the parts.' },
    { say: 'If one part is missing, start from the whole and take away the part you know. 8 take away 5 is 3.' },
    { say: 'Number bonds to 10 are super useful: 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5.', visual: { kind: 'text', text: '1+9  2+8  3+7  4+6  5+5' } },
    { say: 'Now you try!' },
  ]),
  lesson(T_ADDSUB, [
    { say: 'Adding means putting together. Start with the bigger number and count on.', visual: { kind: 'text', text: '6 + 3 → 7, 8, 9' } },
    { say: 'A clever trick: make 10 first! 8 plus 5. Take 2 from the 5 to make 10, then add the 3 left. 13!', visual: { kind: 'text', text: '8 + 5 = 10 + 3 = 13' } },
    { say: 'Subtracting means taking away. Count back, or use a number bond.', visual: { kind: 'text', text: '15 − 6 = 9' } },
    { say: 'For big numbers, add the ones to the ones and the tens to the tens.', visual: { kind: 'text', text: '34 + 5 = 39' } },
    { say: 'Now you try! Think first, then tap.' },
  ]),
  lesson(T_WORD, [
    { say: 'In a story sum, listen for the clue words. "More", "altogether" and "in all" usually mean add.', visual: { kind: 'emoji', emoji: '➕' } },
    { say: '"Gives away", "left" and "eat" usually mean take away.', visual: { kind: 'emoji', emoji: '➖' } },
    { say: '"How many more" means compare: subtract the smaller number from the bigger one.' },
    { say: 'Read the story slowly. You can draw it in your head! Now you try.' },
  ]),
  lesson(T_MULDIV, [
    { say: 'Groups of the same size can be added quickly. 3 groups of 4 is 4 plus 4 plus 4, which is 12.', visual: { kind: 'groups', emoji: '🍎', groups: 3, each: 4 } },
    { say: 'Sharing equally means everyone gets the same. 6 cookies for 2 friends: 3 each!', visual: { kind: 'groups', emoji: '🍪', groups: 2, each: 3 } },
    { say: 'Grouping: 10 apples in bags of 5 makes 2 bags.' },
    { say: 'Now you try!' },
  ]),
  lesson(T_MONEY, [
    { say: 'Singapore coins are 5 cents, 10 cents, 20 cents, 50 cents and 1 dollar.', visual: { kind: 'money', cents: [5, 10, 20, 50, 100] } },
    { say: 'Notes are paper money: 2 dollars, 5 dollars and 10 dollars.', visual: { kind: 'money', cents: [200, 500, 1000] } },
    { say: '100 cents make 1 dollar. Two 50 cent coins make 1 dollar!', visual: { kind: 'money', cents: [50, 50] } },
    { say: 'To pay, start with the biggest coin or note that fits, then add smaller ones. Count as you go!' },
    { say: 'Now you try! Count your money before you pay.' },
  ]),
  lesson(T_LEN, [
    { say: 'Longer, shorter, longest, shortest! Line things up at the same starting point to compare.', visual: { kind: 'lengths', items: [{ label: 'A', units: 7, color: RIBBON_COLOURS[0] }, { label: 'B', units: 4, color: RIBBON_COLOURS[1] }] } },
    { say: 'We can measure with paper clips. Count how many clips fit from one end to the other, with no gaps.', visual: { kind: 'lengths', items: [{ label: 'pencil', units: 5, color: RIBBON_COLOURS[2] }], unitEmoji: '📎' } },
    { say: 'Now you try!' },
  ]),
  lesson(T_TIME, [
    { say: 'A clock has a short hand for the hour and a long hand for the minutes.', visual: { kind: 'clock', hour: 3, minute: 0 } },
    { say: 'When the long hand points to 12, it is o\'clock. This is 3 o\'clock.', visual: { kind: 'clock', hour: 3, minute: 0 } },
    { say: 'When the long hand points to 6, it is half past. This is half past 3.', visual: { kind: 'clock', hour: 3, minute: 30 } },
    { say: 'Each number on the clock is 5 minutes for the long hand. Count in fives: 5, 10, 15, 20. This is 3.20.', visual: { kind: 'clock', hour: 3, minute: 20 } },
    { say: 'Now you try!' },
  ]),
  lesson(T_SHAPE, [
    { say: 'Let us meet the shapes: circle, square, rectangle and triangle.', visual: { kind: 'shapes', items: ['circle', 'square', 'rectangle', 'triangle'] } },
    { say: 'A triangle has 3 sides. Squares and rectangles have 4. A circle has none — it is round!', visual: { kind: 'shapes', items: ['triangle', 'square', 'circle'] } },
    { say: 'Cut a circle in half and you get half circles. Cut it into 4 and you get quarter circles.', visual: { kind: 'shapes', items: ['half-circle', 'quarter-circle'] } },
    { say: 'In a pattern, find the part that repeats, then say what comes next.', visual: { kind: 'shapes', items: ['circle', 'square', 'circle', 'square', '?'] } },
    { say: 'Now you try!' },
  ]),
  lesson(T_GRAPH, [
    { say: 'A picture graph uses pictures to show how many. Each picture stands for 1.', visual: { kind: 'pictureGraph', title: 'Favourite fruits', rows: [{ label: 'Apple', emoji: '🍎', count: 4 }, { label: 'Banana', emoji: '🍌', count: 2 }] } },
    { say: 'The longest row is the most popular. The shortest row is the least popular.' },
    { say: 'To find how many more, subtract: 4 apples take away 2 bananas is 2 more.' },
    { say: 'Now you try!' },
  ]),
];
