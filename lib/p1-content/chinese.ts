import type { P1Lesson, P1QuestionItem } from '../p1-curriculum-types';
import { seededRng, shuffleWith } from '../p1-session';
import { lesson, mc, pad } from './helpers';

// Primary 1 Chinese, built from the characters in MOE's 《欢乐伙伴2.0》小学华文
// 生字表 for 一上 (lessons 1–10) and 一下 (lessons 11–19), plus Hanyu Pinyin,
// basic strokes, measure words and simple sentences taught in P1.
//
// Every character used as an answer below appears in the 一上/一下 lists.

export const CHINESE_TOPICS = [
  '拼音 · 声调 Tones',
  '拼音 · 声母韵母 Sounds',
  '看图识字 Characters',
  '数字 Numbers',
  '家人 Family',
  '学校 School',
  '反义词 Opposites',
  '量词 Measure words',
  '笔画 Strokes',
  '写一写 Writing',
  '句子 Sentences',
  '说一说 Speaking',
  '华文数学 Math in Chinese',
] as const;

const [T_TONE, T_SOUND, T_CHAR, T_NUM, T_FAMILY, T_SCHOOL, T_OPP, T_MEASURE, T_STROKE, T_WRITE, T_SENT, T_SPEAK, T_CMATH] =
  CHINESE_TOPICS;
const zh = 'zh-CN' as const;

// ── Tones ───────────────────────────────────────────────────────────────────
const TONE_MARKS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'], e: ['ē', 'é', 'ě', 'è'], i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'], u: ['ū', 'ú', 'ǔ', 'ù'], ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

/** "mǎ" → ["mā", "má", "mǎ", "mà"] with the correct one's tone number. */
export function toneVariants(pinyin: string): { variants: string[]; tone: number } {
  for (const [base, marks] of Object.entries(TONE_MARKS)) {
    const tone = marks.findIndex(m => pinyin.includes(m));
    if (tone >= 0) {
      const mark = marks[tone];
      return { variants: marks.map(m => pinyin.replace(mark, m)), tone: tone + 1 };
    }
    void base;
  }
  throw new Error(`No tone mark in ${pinyin}`);
}

const TONE_NAMES = ['第一声 (1st tone, high and flat)', '第二声 (2nd tone, going up)', '第三声 (3rd tone, down then up)', '第四声 (4th tone, going down)'];

const TONE_CHARS: [string, string, string][] = [
  ['妈', 'mā', 'mother'], ['马', 'mǎ', 'horse'], ['鱼', 'yú', 'fish'], ['雨', 'yǔ', 'rain'],
  ['书', 'shū', 'book'], ['大', 'dà', 'big'], ['火', 'huǒ', 'fire'], ['花', 'huā', 'flower'],
  ['羊', 'yáng', 'sheep'], ['米', 'mǐ', 'rice'], ['手', 'shǒu', 'hand'], ['月', 'yuè', 'moon'],
  ['牛', 'niú', 'cow'], ['白', 'bái', 'white'], ['兔', 'tù', 'rabbit'], ['门', 'mén', 'door'],
  ['山', 'shān', 'mountain'], ['爸', 'bà', 'father'], ['猫', 'māo', 'cat'], ['草', 'cǎo', 'grass'],
];

function tones(): P1QuestionItem[] {
  return TONE_CHARS.map(([ch, py, meaning], i) => {
    const { variants, tone } = toneVariants(py);
    return {
      ...mc({
        id: `chi_tone_${pad(i + 1)}`, topic: T_TONE, type: 'pinyin_tone_match',
        prompt: `Listen! Which pinyin is ${ch} (${meaning})?`,
        audio: `${ch}。${ch}。`, lang: zh,
        intro: `Listen to the Chinese word for ${meaning}. Which pinyin has the right tone?`,
        answer: py, wrong: variants.filter(v => v !== py),
        explain: `${ch} is "${py}" — ${TONE_NAMES[tone - 1]}.`,
        visual: { kind: 'text', text: ch, lang: zh },
      }),
    };
  });
}

// ── Initials and finals ─────────────────────────────────────────────────────
const INITIALS: [string, string, string, string[]][] = [
  ['爸', 'bà', 'b', ['p', 'd', 'm']], ['妈', 'mā', 'm', ['n', 'b', 'f']], ['大', 'dà', 'd', ['t', 'b', 'p']],
  ['他', 'tā', 't', ['d', 'l', 'n']], ['你', 'nǐ', 'n', ['l', 'm', 'd']], ['老', 'lǎo', 'l', ['n', 'r', 'd']],
  ['哥', 'gē', 'g', ['k', 'h', 'd']], ['口', 'kǒu', 'k', ['g', 'h', 'q']], ['花', 'huā', 'h', ['k', 'f', 'g']],
  ['鸡', 'jī', 'j', ['q', 'x', 'zh']], ['七', 'qī', 'q', ['j', 'x', 'ch']], ['小', 'xiǎo', 'x', ['s', 'sh', 'q']],
  ['车', 'chē', 'ch', ['zh', 'sh', 'c']], ['书', 'shū', 'sh', ['s', 'ch', 'x']], ['早', 'zǎo', 'z', ['zh', 'c', 's']],
  ['四', 'sì', 's', ['sh', 'x', 'c']],
];
const FINALS: [string, string, string, string[]][] = [
  ['花', 'huā', 'ua', ['uo', 'ia', 'ai']], ['好', 'hǎo', 'ao', ['ou', 'uo', 'a']], ['口', 'kǒu', 'ou', ['ao', 'uo', 'u']],
  ['山', 'shān', 'an', ['ang', 'en', 'ong']], ['羊', 'yáng', 'ang', ['an', 'eng', 'ong']], ['门', 'mén', 'en', ['eng', 'an', 'in']],
  ['心', 'xīn', 'in', ['ing', 'en', 'ian']], ['牛', 'niú', 'iu', ['ui', 'ou', 'u']], ['飞', 'fēi', 'ei', ['ai', 'ie', 'ui']],
  ['来', 'lái', 'ai', ['ei', 'ao', 'ia']],
];

function sounds(): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  INITIALS.forEach(([ch, py, ans, wrong], i) => out.push(mc({
    id: `chi_sound_${pad(i + 1)}`, topic: T_SOUND, type: 'pinyin_tone_match',
    prompt: `${ch} (${py}) starts with which sound? 声母是什么？`,
    audio: `${ch}。${ch}的声母是什么？`, lang: zh,
    intro: 'Listen to the word. Which sound does it start with?',
    answer: ans, wrong,
    explain: `${ch} is ${py}: the starting sound (声母) is "${ans}".`,
    visual: { kind: 'text', text: ch, lang: zh },
  })));
  FINALS.forEach(([ch, py, ans, wrong], i) => out.push(mc({
    id: `chi_sound_${pad(INITIALS.length + i + 1)}`, topic: T_SOUND, type: 'pinyin_tone_match',
    prompt: `${ch} (${py}) ends with which sound? 韵母是什么？`,
    audio: `${ch}。${ch}的韵母是什么？`, lang: zh,
    intro: 'Listen to the word. Which sound does it end with?',
    answer: ans, wrong,
    explain: `${ch} is ${py}: the ending sound (韵母) is "${ans}".`,
    visual: { kind: 'text', text: ch, lang: zh },
  })));
  return out;
}

// ── Picture → character (visually similar distractors) ─────────────────────
const PICTURE_CHARS: [string, string, string, string, string[]][] = [
  // emoji, answer, pinyin, meaning, look-alike distractors
  ['🐟', '鱼', 'yú', 'fish', ['鸟', '马', '牛']],
  ['🌧️', '雨', 'yǔ', 'rain', ['云', '电', '雷']],
  ['👂', '耳', 'ěr', 'ear', ['目', '口', '牙']],
  ['🦷', '牙', 'yá', 'tooth', ['耳', '手', '舌']],
  ['🧍', '人', 'rén', 'person', ['入', '八', '大']],
  ['🐴', '马', 'mǎ', 'horse', ['鸟', '牛', '羊']],
  ['🚗', '车', 'chē', 'car', ['东', '书', '年']],
  ['📖', '书', 'shū', 'book', ['车', '毛', '笔']],
  ['⛰️', '山', 'shān', 'mountain', ['出', '田', '水']],
  ['🐑', '羊', 'yáng', 'sheep', ['美', '牛', '马']],
  ['☂️', '伞', 'sǎn', 'umbrella', ['米', '木', '金']],
  ['🐦', '鸟', 'niǎo', 'bird', ['马', '鸡', '鸭']],
  ['🔥', '火', 'huǒ', 'fire', ['水', '米', '木']],
  ['🌸', '花', 'huā', 'flower', ['草', '叶', '果']],
  ['✋', '手', 'shǒu', 'hand', ['毛', '足', '牛']],
  ['🚪', '门', 'mén', 'door', ['问', '们', '口']],
  ['🐮', '牛', 'niú', 'cow', ['羊', '手', '午']],
  ['🐛', '虫', 'chóng', 'worm', ['中', '虎', '鸟']],
  ['❤️', '心', 'xīn', 'heart', ['火', '小', '水']],
  ['🌙', '月', 'yuè', 'moon', ['日', '目', '用']],
  ['☀️', '日', 'rì', 'sun', ['目', '田', '白']],
  ['💧', '水', 'shuǐ', 'water', ['火', '木', '小']],
  ['🐔', '鸡', 'jī', 'chicken', ['鸭', '鸟', '鱼']],
  ['🦆', '鸭', 'yā', 'duck', ['鸡', '鸟', '甲']],
  ['🐶', '狗', 'gǒu', 'dog', ['猫', '虎', '兔']],
  ['🐱', '猫', 'māo', 'cat', ['狗', '苗', '鸟']],
  ['🐰', '兔', 'tù', 'rabbit', ['虎', '象', '兄']],
  ['🐯', '虎', 'hǔ', 'tiger', ['兔', '狮', '虫']],
  ['🥚', '蛋', 'dàn', 'egg', ['饭', '豆', '虫']],
  ['🐘', '象', 'xiàng', 'elephant', ['兔', '家', '马']],
  ['🌳', '木', 'mù', 'tree / wood', ['本', '禾', '米']],
  ['✏️', '笔', 'bǐ', 'pen', ['书', '竹', '毛']],
];

function characters(): P1QuestionItem[] {
  return PICTURE_CHARS.map(([emoji, ch, py, meaning, wrong], i) => mc({
    id: `chi_char_${pad(i + 1)}`, topic: T_CHAR, type: 'chinese_char_match',
    prompt: `Which character matches the picture? 看图选字`,
    audio: '看图，选出正确的字。', lang: zh,
    intro: `Find the Chinese character for ${meaning}.`,
    answer: ch, wrong,
    explain: `${ch} (${py}) means ${meaning}.`,
    emoji,
  }));
}

// ── Numbers ─────────────────────────────────────────────────────────────────
const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

function numbers(): P1QuestionItem[] {
  const rng = seededRng(4242);
  const out: P1QuestionItem[] = [];
  const counts = shuffleWith([3, 4, 5, 6, 7, 8, 9, 10], rng).slice(0, 6);
  counts.forEach((n, i) => {
    const wrong = shuffleWith([n - 1, n + 1, n - 2, n + 2, n - 3].filter(x => x >= 1 && x <= 10), rng).slice(0, 3);
    out.push(mc({
      id: `chi_num_${pad(i + 1)}`, topic: T_NUM, type: 'chinese_char_match',
      prompt: 'How many? 有几个？',
      audio: '数一数，有几个？', lang: zh,
      intro: 'Count them, then find the Chinese number.',
      answer: CN_DIGITS[n], wrong: wrong.map(x => CN_DIGITS[x]),
      explain: `There are ${n}: ${CN_DIGITS[n]}.`,
      visual: { kind: 'count', emoji: ['🍎', '🐟', '🌸', '⭐', '🍬', '🐥'][i], count: n },
    }));
  });
  [7, 9, 4, 10].forEach((n, i) => {
    const wrong = shuffleWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x !== n), rng).slice(0, 3);
    out.push(mc({
      id: `chi_num_${pad(counts.length + i + 1)}`, topic: T_NUM, type: 'chinese_char_match',
      prompt: `What number is ${CN_DIGITS[n]}?`,
      audio: `${CN_DIGITS[n]}是几？`, lang: zh,
      intro: 'What number is this Chinese numeral?',
      answer: String(n), wrong: wrong.map(String),
      explain: `${CN_DIGITS[n]} is ${n}.`,
      visual: { kind: 'text', text: CN_DIGITS[n], lang: zh },
    }));
  });
  return out;
}

// ── Family ──────────────────────────────────────────────────────────────────
const FAMILY_WORDS = ['爸爸', '妈妈', '哥哥', '姐姐', '弟弟', '妹妹', '爷爷', '奶奶'];
const FAMILY: [string, string, string, string?][] = [
  // prompt, answer, explanation, emoji
  ['Which word means "father"?', '爸爸', '爸爸 (bàba) is father.', '👨'],
  ['Which word means "mother"?', '妈妈', '妈妈 (māma) is mother.', '👩'],
  ['Which word means "elder brother"?', '哥哥', '哥哥 (gēge) is an elder brother.', '👦'],
  ['Which word means "elder sister"?', '姐姐', '姐姐 (jiějie) is an elder sister.', '👧'],
  ['Which word means "younger brother"?', '弟弟', '弟弟 (dìdi) is a younger brother.', '👶'],
  ['Which word means "younger sister"?', '妹妹', '妹妹 (mèimei) is a younger sister.', '👶'],
  ['Father\'s father is your… 爸爸的爸爸是…', '爷爷', '爸爸的爸爸 is 爷爷 (yéye), grandfather.', '👴'],
  ['Father\'s mother is your… 爸爸的妈妈是…', '奶奶', '爸爸的妈妈 is 奶奶 (nǎinai), grandmother.', '👵'],
];

function family(): P1QuestionItem[] {
  const rng = seededRng(777);
  return FAMILY.map(([prompt, answer, explain, emoji], i) => mc({
    id: `chi_family_${pad(i + 1)}`, topic: T_FAMILY, type: 'chinese_char_match',
    prompt, audio: prompt.includes('…') ? prompt.split('…')[1]?.trim() || prompt : undefined,
    lang: prompt.includes('…') ? zh : undefined,
    intro: prompt.includes('…') ? prompt.split('…')[0].trim() : undefined,
    answer, wrong: shuffleWith(FAMILY_WORDS.filter(w => w !== answer), rng).slice(0, 3),
    explain, emoji,
  }));
}

// ── School words ────────────────────────────────────────────────────────────
const SCHOOL: [string, string, string, string, string[]][] = [
  ['👩‍🏫', '老师', 'lǎoshī', 'teacher', ['同学', '朋友', '学校']],
  ['🏫', '学校', 'xuéxiào', 'school', ['老师', '公园', '书包']],
  ['🎒', '书包', 'shūbāo', 'school bag', ['书本', '面包', '学校']],
  ['🧑‍🤝‍🧑', '朋友', 'péngyou', 'friend', ['老师', '爷爷', '学校']],
  ['🌅', '早安', 'zǎo ān', 'good morning', ['再见', '谢谢', '晚安']],
  ['🙏', '谢谢', 'xièxie', 'thank you', ['再见', '早安', '你好']],
  ['👋', '再见', 'zàijiàn', 'goodbye', ['谢谢', '你好', '早安']],
  ['✍️', '写字', 'xiě zì', 'write words', ['画画', '唱歌', '看书']],
  ['🎤', '唱歌', 'chàng gē', 'sing a song', ['写字', '画画', '跑步']],
  ['🎨', '画画', 'huà huà', 'draw a picture', ['唱歌', '写字', '看书']],
];

function school(): P1QuestionItem[] {
  return SCHOOL.map(([emoji, answer, py, meaning, wrong], i) => mc({
    id: `chi_school_${pad(i + 1)}`, topic: T_SCHOOL, type: 'chinese_char_match',
    prompt: `Which word means "${meaning}"?`,
    answer, wrong, explain: `${answer} (${py}) means ${meaning}.`, emoji,
  }));
}

// ── Opposites ───────────────────────────────────────────────────────────────
const OPPOSITES: [string, string, string, string[]][] = [
  ['大', '小', 'big ↔ small', ['多', '上', '长']], ['上', '下', 'up ↔ down', ['大', '中', '左']],
  ['多', '少', 'many ↔ few', ['小', '大', '长']], ['开', '关', 'open ↔ close', ['门', '来', '天']],
  ['哭', '笑', 'cry ↔ laugh', ['叫', '说', '跑']], ['黑', '白', 'black ↔ white', ['红', '黄', '青']],
  ['甜', '苦', 'sweet ↔ bitter', ['香', '臭', '饱']], ['前', '后', 'front ↔ back', ['左', '右', '中']],
  ['左', '右', 'left ↔ right', ['前', '后', '上']], ['好', '坏', 'good ↔ bad', ['旧', '少', '小']],
  ['长', '短', 'long ↔ short', ['高', '小', '少']], ['饿', '饱', 'hungry ↔ full', ['甜', '吃', '饭']],
  ['来', '去', 'come ↔ go', ['走', '回', '到']], ['正', '反', 'right side ↔ wrong side', ['对', '直', '白']],
];

function opposites(): P1QuestionItem[] {
  return OPPOSITES.map(([a, b, gloss, wrong], i) => mc({
    id: `chi_opp_${pad(i + 1)}`, topic: T_OPP, type: 'chinese_char_match',
    prompt: `What is the opposite of ${a}? ${a}的反义词是？`,
    audio: `${a}的反义词是什么？`, lang: zh,
    intro: `What is the opposite of ${gloss.split(' ↔ ')[0]}?`,
    answer: b, wrong, explain: `${a} and ${b} are opposites: ${gloss}.`,
    visual: { kind: 'text', text: `${a} ↔ ?`, lang: zh },
  }));
}

// ── Measure words ───────────────────────────────────────────────────────────
// Distractors never include 个 (it is too often acceptable) or a word that also fits.
const MEASURES: [string, string, string, string[], string][] = [
  ['花', '朵', '🌸', ['只', '本', '条'], '一朵花 — 朵 is for flowers and clouds.'],
  ['猫', '只', '🐱', ['朵', '本', '片'], '一只猫 — 只 is for many animals.'],
  ['鱼', '条', '🐟', ['朵', '本', '片'], '一条鱼 — 条 is for long things like fish.'],
  ['笔', '支', '✏️', ['朵', '片', '双'], '一支笔 — 支 is for pens and pencils.'],
  ['叶子', '片', '🍃', ['本', '只', '双'], '一片叶子 — 片 is for flat, thin things.'],
  ['书', '本', '📖', ['朵', '片', '只'], '一本书 — 本 is for books.'],
  ['鞋', '双', '👟', ['朵', '本', '片'], '一双鞋 — 双 means a pair.'],
  ['衣服', '件', '👕', ['朵', '本', '只'], '一件衣服 — 件 is for clothes.'],
  ['米', '粒', '🍚', ['朵', '本', '双'], '一粒米 — 粒 is for tiny grains.'],
  ['人', '个', '🧍', ['朵', '本', '片'], '一个人 — 个 is for people.'],
  ['牛', '头', '🐮', ['朵', '本', '片'], '一头牛 — 头 is for big animals like cows.'],
  ['鸟', '只', '🐦', ['朵', '本', '件'], '一只鸟 — 只 is for birds.'],
];

function measures(): P1QuestionItem[] {
  return MEASURES.map(([noun, word, emoji, wrong, explain], i) => mc({
    id: `chi_measure_${pad(i + 1)}`, topic: T_MEASURE, type: 'chinese_char_match',
    prompt: `Fill in the measure word: 一 ___ ${noun}`,
    audio: `一什么${noun}？`, lang: zh,
    intro: 'Which measure word goes with this thing?',
    answer: word, wrong, explain,
    visual: { kind: 'text', text: `一 ？${noun} ${emoji}`, lang: zh },
  }));
}

// ── Strokes ─────────────────────────────────────────────────────────────────
const STROKE_NAMES: [string, string, string][] = [
  ['一', '横', 'héng — a line from left to right'],
  ['丨', '竖', 'shù — a line from top to bottom'],
  ['丿', '撇', 'piě — sweeps down to the left'],
  ['㇏', '捺', 'nà — sweeps down to the right'],
  ['丶', '点', 'diǎn — a small dot'],
  ['㇀', '提', 'tí — flicks up to the right'],
];
const STROKE_COUNTS: [string, number][] = [
  ['口', 3], ['人', 2], ['大', 3], ['山', 3], ['木', 4], ['日', 4], ['十', 2], ['小', 3], ['手', 4], ['火', 4],
];

function strokes(): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  const names = STROKE_NAMES.map(s => s[1]);
  const rng = seededRng(99);
  STROKE_NAMES.forEach(([shape, name, gloss], i) => out.push(mc({
    id: `chi_stroke_${pad(i + 1)}`, topic: T_STROKE,
    prompt: 'What is the name of this stroke? 这是什么笔画？',
    audio: '这是什么笔画？', lang: zh,
    intro: 'What is this stroke called?',
    answer: name, wrong: shuffleWith(names.filter(n => n !== name), rng).slice(0, 3),
    explain: `This stroke is ${name}: ${gloss}.`,
    visual: { kind: 'text', text: shape, lang: zh },
  })));
  STROKE_COUNTS.forEach(([ch, n], i) => out.push(mc({
    id: `chi_stroke_${pad(STROKE_NAMES.length + i + 1)}`, topic: T_STROKE,
    prompt: `How many strokes does ${ch} have? ${ch}有几画？`,
    audio: `${ch}有几画？`, lang: zh,
    intro: 'How many strokes does this character have?',
    answer: String(n), wrong: [n - 1, n + 1, n + 2].filter(x => x > 0).concat(n + 3).slice(0, 3).map(String),
    explain: `Write it slowly and count: ${ch} has ${n} strokes.`,
    visual: { kind: 'text', text: ch, lang: zh },
  })));
  return out;
}

// ── Sentences ───────────────────────────────────────────────────────────────
const SENTENCES: [string, string, string[], string, string][] = [
  // sentence with ___, answer, wrong, meaning, emoji
  ['你好___？', '吗', ['的', '了', '我'], 'How are you? 吗 turns a sentence into a question.', '👋'],
  ['早___，老师！', '安', ['上', '大', '小'], '早安 means good morning.', '🌅'],
  ['太阳在天___。', '上', ['下', '里', '口'], 'The sun is up in the sky: 天上.', '☀️'],
  ['鱼在水___游。', '里', ['上', '大', '山'], 'Fish swim in the water: 水里.', '🐟'],
  ['下雨了，我打___。', '伞', ['书', '牛', '米'], 'When it rains, we open an umbrella: 打伞.', '☂️'],
  ['我用___写字。', '笔', ['口', '耳', '门'], 'We write with a pen: 用笔写字.', '✏️'],
  ['我们是好___。', '朋友', ['书包', '学校', '花朵'], 'We are good friends: 好朋友.', '🧑‍🤝‍🧑'],
  ['我有两___手。', '只', ['朵', '本', '条'], 'We say 两只手: two hands.', '🙌'],
  ['我饿了，我要吃___。', '饭', ['书', '笔', '伞'], 'When hungry, we eat rice/food: 吃饭.', '🍚'],
  ['我每天___学校。', '去', ['吃', '喝', '飞'], 'I go to school every day: 去学校.', '🏫'],
  ['妈妈，谢___你！', '谢', ['早', '好', '来'], '谢谢 means thank you.', '🙏'],
  ['我用眼睛___书。', '看', ['听', '吃', '跑'], 'We read (look at) books with our eyes: 看书.', '👀'],
];

function sentences(): P1QuestionItem[] {
  return SENTENCES.map(([sentence, answer, wrong, explain, emoji], i) => mc({
    id: `chi_sent_${pad(i + 1)}`, topic: T_SENT, type: 'chinese_char_match',
    prompt: 'Fill in the blank 选一选，填一填',
    audio: sentence.replace('___', '什么'), lang: zh,
    intro: 'Read the Chinese sentence. Which word fills the gap?',
    answer, wrong, explain,
    visual: { kind: 'text', text: `${emoji} ${sentence}`, lang: zh },
  }));
}

// ── Writing (识写字 from 一上 and 一下) ───────────────────────────────────────
// Level 1 traces over an outline; level 2 (challenge) writes from memory.
const WRITE_TRACE: [string, string, string][] = [
  ['一', 'yī', 'one'], ['二', 'èr', 'two'], ['三', 'sān', 'three'], ['十', 'shí', 'ten'], ['人', 'rén', 'person'],
  ['口', 'kǒu', 'mouth'], ['大', 'dà', 'big'], ['小', 'xiǎo', 'small'], ['上', 'shàng', 'up'], ['下', 'xià', 'down'],
  ['山', 'shān', 'mountain'], ['日', 'rì', 'sun'], ['月', 'yuè', 'moon'], ['木', 'mù', 'tree'], ['水', 'shuǐ', 'water'],
  ['火', 'huǒ', 'fire'], ['手', 'shǒu', 'hand'], ['目', 'mù', 'eye'], ['田', 'tián', 'field'], ['土', 'tǔ', 'soil'],
  ['女', 'nǚ', 'girl'], ['子', 'zǐ', 'child'], ['天', 'tiān', 'sky'], ['牛', 'niú', 'cow'], ['门', 'mén', 'door'],
  ['王', 'wáng', 'king'], ['中', 'zhōng', 'middle'], ['五', 'wǔ', 'five'], ['六', 'liù', 'six'], ['七', 'qī', 'seven'],
  ['八', 'bā', 'eight'], ['九', 'jiǔ', 'nine'], ['四', 'sì', 'four'],
];
const WRITE_MEMORY: [string, string, string][] = [
  ['学', 'xué', 'to learn'], ['同', 'tóng', 'same / together'], ['书', 'shū', 'book'], ['早', 'zǎo', 'early / morning'],
  ['车', 'chē', 'car'], ['羊', 'yáng', 'sheep'], ['来', 'lái', 'to come'], ['多', 'duō', 'many'], ['少', 'shǎo', 'few'],
  ['左', 'zuǒ', 'left'], ['右', 'yòu', 'right'], ['米', 'mǐ', 'rice'], ['吃', 'chī', 'to eat'], ['见', 'jiàn', 'to see'],
  ['头', 'tóu', 'head'], ['白', 'bái', 'white'], ['文', 'wén', 'language / writing'],
  ['人', 'rén', 'person'], ['口', 'kǒu', 'mouth'], ['山', 'shān', 'mountain'], ['日', 'rì', 'sun'], ['火', 'huǒ', 'fire'],
];

function writing(): P1QuestionItem[] {
  const out: P1QuestionItem[] = [];
  WRITE_TRACE.forEach(([char, pinyin, meaning], i) => out.push({
    id: `chi_write_${pad(i + 1)}`, type: 'write_hanzi', topic: T_WRITE,
    prompt: `Write ${char} (${meaning}) — follow the stroke order!`,
    audioPromptText: `写一写，${char}。`, audioLang: zh,
    audioIntro: `Let us write the character for ${meaning}. It sounds like this.`,
    payload: { writeHanzi: { char, pinyin, meaning } },
  }));
  WRITE_MEMORY.forEach(([char, pinyin, meaning], i) => out.push({
    id: `chi_write_mem_${pad(i + 1)}`, type: 'write_hanzi', topic: T_WRITE, level: 2,
    prompt: `Challenge! Write "${pinyin}" (${meaning}) from memory.`,
    audioPromptText: `不看样子，写一写：${char}。`, audioLang: zh,
    audioIntro: `Challenge! Write the character for ${meaning} from memory. It sounds like this.`,
    payload: { writeHanzi: { char, pinyin, meaning, outline: false } },
  }));
  return out;
}

// ── Speaking ────────────────────────────────────────────────────────────────
const SPEAK_CORE: [string, string, string][] = [
  ['你好', 'nǐ hǎo', 'hello'], ['老师好', 'lǎoshī hǎo', 'hello, teacher'], ['早安', 'zǎo ān', 'good morning'],
  ['谢谢', 'xièxie', 'thank you'], ['再见', 'zàijiàn', 'goodbye'], ['对不起', 'duìbuqǐ', 'sorry'],
  ['没关系', 'méi guānxi', "it's okay"], ['我爱妈妈', 'wǒ ài māma', 'I love Mummy'], ['好朋友', 'hǎo péngyou', 'good friend'],
  ['学校', 'xuéxiào', 'school'], ['书包', 'shūbāo', 'school bag'], ['我饿了', 'wǒ è le', 'I am hungry'],
  ['我要喝水', 'wǒ yào hē shuǐ', 'I want to drink water'], ['生日快乐', 'shēngrì kuàilè', 'happy birthday'],
  ['新年快乐', 'xīnnián kuàilè', 'happy new year'], ['大象', 'dàxiàng', 'elephant'],
];
const SPEAK_CHALLENGE: [string, string, string][] = [
  ['我喜欢吃鸡饭', 'wǒ xǐhuan chī jīfàn', 'I like to eat chicken rice'],
  ['今天天气很好', 'jīntiān tiānqì hěn hǎo', 'The weather is very nice today'],
  ['我和朋友一起玩', 'wǒ hé péngyou yìqǐ wán', 'I play together with my friends'],
  ['老师，我可以去厕所吗', 'lǎoshī, wǒ kěyǐ qù cèsuǒ ma', 'Teacher, may I go to the toilet?'],
  ['我每天早上七点起床', 'wǒ měitiān zǎoshang qī diǎn qǐchuáng', 'I get up at seven every morning'],
  ['请你帮帮我', 'qǐng nǐ bāngbang wǒ', 'Please help me'],
];

function speaking(): P1QuestionItem[] {
  const make = ([text, pinyin, meaning]: [string, string, string], id: string, level?: 2): P1QuestionItem => ({
    id, type: 'speak_repeat', topic: T_SPEAK, level,
    prompt: `Say it in Mandarin: "${meaning}"`,
    audioPromptText: `跟老师说：${text}。`, audioLang: zh,
    audioIntro: `Listen to Tama say ${meaning} in Mandarin, then tap the microphone and say it.`,
    payload: { speak: { text, pinyin, meaning } },
  });
  return [
    ...SPEAK_CORE.map((x, i) => make(x, `chi_speak_${pad(i + 1)}`)),
    ...SPEAK_CHALLENGE.map((x, i) => make(x, `chi_speak_ch_${pad(i + 1)}`, 2)),
  ];
}

// ── Math in Chinese (华文数学) ───────────────────────────────────────────────
/** 23 → 二十三, 10 → 十, 100 → 一百 */
export function chineseNumber(n: number): string {
  if (n <= 10) return CN_DIGITS[n];
  if (n < 20) return `十${CN_DIGITS[n - 10]}`;
  if (n === 100) return '一百';
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${CN_DIGITS[t]}十${o ? CN_DIGITS[o] : ''}`;
}

function chineseMath(): P1QuestionItem[] {
  const rng = seededRng(5150);
  const out: P1QuestionItem[] = [];
  let k = 0;
  const id = () => `chi_math_${pad(++k)}`;
  const r = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

  for (let i = 0; i < 6; i++) {
    const t = r(2, 9); const o = r(1, 9); const n = t * 10 + o;
    out.push(mc({
      id: id(), topic: T_CMATH,
      prompt: `What number is ${chineseNumber(n)}?`, audio: `${chineseNumber(n)}是多少？`, lang: zh,
      intro: 'What number is this, in Chinese?',
      answer: String(n), wrong: [...new Set([o * 10 + t, t + o, n + 10 <= 99 ? n + 10 : n - 10, n + 1])].filter(x => x !== n).slice(0, 3).map(String),
      explain: `${chineseNumber(n)} = ${CN_DIGITS[t]}十 (${t} tens) + ${CN_DIGITS[o]} (${o} ones) = ${n}.`,
      visual: { kind: 'text', text: chineseNumber(n), lang: zh },
    }));
  }
  for (let i = 0; i < 8; i++) {
    const plus = i % 2 === 0;
    const a = plus ? r(1, 9) : r(6, 10);
    const b = plus ? r(1, 10 - a) : r(1, a - 1);
    const ans = plus ? a + b : a - b;
    const word = plus ? '加' : '减';
    const wrong = [ans + 1, ans - 1, ans + 2].filter(x => x >= 0 && x !== ans);
    if (wrong.length < 3) wrong.push(ans + 3);
    out.push(mc({
      id: id(), topic: T_CMATH,
      prompt: `${chineseNumber(a)}${word}${chineseNumber(b)}等于几？`, audio: `${chineseNumber(a)}${word}${chineseNumber(b)}等于几？`, lang: zh,
      intro: `Math in Chinese: what is ${a} ${plus ? 'plus' : 'minus'} ${b}? Listen.`,
      answer: chineseNumber(ans), wrong: wrong.slice(0, 3).map(chineseNumber),
      explain: `${a} ${plus ? '+' : '−'} ${b} = ${ans}, ${chineseNumber(ans)}. (${word} = ${plus ? 'plus' : 'minus'})`,
      visual: { kind: 'text', text: `${chineseNumber(a)} ${plus ? '+' : '−'} ${chineseNumber(b)} = ?`, lang: zh },
    }));
  }
  for (let i = 0; i < 4; i++) {
    const a = r(11, 49); const b = r(51, 99);
    const big = i % 2 === 0;
    const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
    out.push(mc({
      id: id(), topic: T_CMATH,
      prompt: `${chineseNumber(x)}和${chineseNumber(y)}，哪个${big ? '大' : '小'}？`, audio: `${chineseNumber(x)}和${chineseNumber(y)}，哪个${big ? '大' : '小'}？`, lang: zh,
      intro: `Which number is ${big ? 'bigger' : 'smaller'}? Listen.`,
      answer: chineseNumber(big ? b : a), wrong: [chineseNumber(big ? a : b), '一样大', '不知道'],
      explain: `${chineseNumber(b)} is ${b}, ${chineseNumber(a)} is ${a}. ${big ? '大 means bigger' : '小 means smaller'}.`,
    }));
  }
  const stories: [string, number, string, string][] = [
    ['我有五个苹果，吃了两个，还有几个？', 3, '🍎', '5 − 2 = 3. 吃了 means ate, so take away.'],
    ['树上有三只鸟，又飞来四只，一共有几只？', 7, '🐦', '3 + 4 = 7. 又飞来 means more came, 一共 means altogether.'],
    ['妈妈买了六个蛋，打破了一个，还有几个？', 5, '🥚', '6 − 1 = 5. 打破了 means broke one.'],
    ['哥哥有四本书，弟弟有两本书，一共有几本？', 6, '📚', '4 + 2 = 6. 一共 means altogether.'],
  ];
  stories.forEach(([story, ans, emoji, explain]) => out.push(mc({
    id: id(), topic: T_CMATH,
    prompt: story, audio: story, lang: zh,
    intro: 'Listen to the story sum in Chinese.',
    answer: chineseNumber(ans), wrong: [ans + 1, ans - 1, ans + 2].map(chineseNumber),
    explain, emoji,
  })));
  // Challenge: the 九九乘法表 rhymes used in Chinese mental math (P2 times tables).
  const rhymes: [number, number][] = [[2, 3], [2, 4], [2, 5], [3, 3], [3, 4], [2, 6]];
  // The rhyme says 得 only when the product is a single digit: 二四得八, but 二五一十, 三四十二.
  const rhymeLine = (a: number, b: number) => {
    const p = a * b;
    const head = `${CN_DIGITS[a]}${CN_DIGITS[b]}`;
    return p < 10 ? `${head}得${CN_DIGITS[p]}` : `${head}${p === 10 ? '一十' : chineseNumber(p)}`;
  };
  rhymes.forEach(([a, b]) => out.push({
    ...mc({
      id: id(), topic: T_CMATH,
      prompt: `乘法口诀：${CN_DIGITS[a]}${CN_DIGITS[b]} ……？`, audio: `乘法口诀，${CN_DIGITS[a]}${CN_DIGITS[b]}`, lang: zh,
      intro: `Times table rhyme: what is ${a} times ${b}?`,
      answer: chineseNumber(a * b), wrong: [...new Set([a * b + 1, a + b, a * b - 2, a * b + 2])].filter(x => x !== a * b).slice(0, 3).map(chineseNumber),
      explain: `${rhymeLine(a, b)}: ${a} × ${b} = ${a * b}.`,
      visual: { kind: 'groups', emoji: '⭐', groups: a, each: b },
    }),
    level: 2,
  }));
  return out;
}

// ── Challenge reading (一下 → 二上 characters) ──────────────────────────────
const CHALLENGE_CHARS: [string, string, string, string, string[]][] = [
  // 木 is taught as "tree / wood" at level 1, so it must not be a wrong option here.
  ['🌳', '树', 'shù', 'tree', ['村', '林', '对']],
  ['🍵', '茶', 'chá', 'tea', ['草', '花', '菜']],
  ['🍬', '糖', 'táng', 'sugar / sweet', ['汤', '唐', '米']],
  ['🧊', '冰', 'bīng', 'ice', ['水', '冷', '永']],
  ['⛵', '船', 'chuán', 'boat', ['般', '车', '飞']],
  ['🌈', '虹', 'hóng', 'rainbow', ['红', '虫', '工']],
];
const CHALLENGE_OPPOSITES: [string, string, string, string[]][] = [
  ['冷', '热', 'cold ↔ hot', ['冰', '凉', '水']],
  // 老 is also an opposite of 新 (新手/老手), so it is not offered.
  ['新', '旧', 'new ↔ old', ['大', '少', '好']],
  ['轻', '重', 'light ↔ heavy', ['大', '多', '高']],
  ['远', '近', 'far ↔ near', ['走', '到', '边']],
];

function challenge(): P1QuestionItem[] {
  return [
    ...CHALLENGE_CHARS.map(([emoji, ch, py, meaning, wrong], i): P1QuestionItem => ({
      ...mc({
        id: `chi_char_ch_${pad(i + 1)}`, topic: T_CHAR, type: 'chinese_char_match',
        prompt: 'Challenge! Which character matches the picture?', audio: '看图，选出正确的字。', lang: zh,
        intro: `Challenge! Find the Chinese character for ${meaning}.`,
        answer: ch, wrong, explain: `${ch} (${py}) means ${meaning}.`, emoji,
      }),
      level: 2,
    })),
    ...CHALLENGE_OPPOSITES.map(([a, b, gloss, wrong], i): P1QuestionItem => ({
      ...mc({
        id: `chi_opp_ch_${pad(i + 1)}`, topic: T_OPP, type: 'chinese_char_match',
        prompt: `Challenge! What is the opposite of ${a}?`, audio: `${a}的反义词是什么？`, lang: zh,
        intro: `Challenge! What is the opposite of ${gloss.split(' ↔ ')[0]}?`,
        answer: b, wrong, explain: `${a} and ${b} are opposites: ${gloss}.`,
        visual: { kind: 'text', text: `${a} ↔ ?`, lang: zh },
      }),
      level: 2,
    })),
  ];
}

export const CHINESE_QUESTIONS: P1QuestionItem[] = [
  ...tones(), ...sounds(), ...characters(), ...numbers(), ...family(),
  ...school(), ...opposites(), ...measures(), ...strokes(), ...writing(),
  ...sentences(), ...speaking(), ...chineseMath(), ...challenge(),
];

export const CHINESE_LESSONS: P1Lesson[] = [
  lesson(T_TONE, [
    { say: 'Chinese has four tones. The same sound with a different tone is a different word!' },
    { say: 'First tone is high and flat, like singing a long note.', zh: '妈 mā' },
    { say: 'Second tone goes up, like asking a question.', zh: '鱼 yú' },
    { say: 'Third tone dips down and comes back up.', zh: '马 mǎ' },
    { say: 'Fourth tone goes down sharply, like saying no!', zh: '大 dà' },
    { say: 'Listen carefully to my voice, then choose the tone. Now you try!' },
  ]),
  lesson(T_SOUND, [
    { say: 'Pinyin has a starting sound called shēng mǔ, and an ending sound called yùn mǔ.', zh: '声母 + 韵母' },
    { say: 'In bà, the starting sound is b, and the ending sound is a.', zh: '爸 b + à' },
    { say: 'b and p sound alike, but p has a puff of air. Put your hand in front of your mouth and feel it!', zh: 'b  p' },
    { say: 'j, q and x are friends. So are zh, ch and sh. Listen for the small differences.', zh: 'j q x · zh ch sh' },
    { say: 'Now you try!' },
  ]),
  lesson(T_CHAR, [
    { say: 'Many Chinese characters started as little pictures. Look — 山 looks like mountains!', zh: '山', visual: { kind: 'emoji', emoji: '⛰️' } },
    { say: 'Watch me write mountain. See the three peaks?', zh: '山',
      visual: { kind: 'strokeOrder', char: '山', pinyin: 'shān', meaning: 'mountain' } },
    { say: '日 is the sun and 月 is the moon.', zh: '日 月', visual: { kind: 'row', emojis: ['☀️', '🌙'] } },
    { say: 'Some characters look alike. 日 has one line inside, 目 has two lines inside — 目 is an eye!', zh: '日 · 目' },
    { say: '人 is a person walking. 入 means to go in. Look at which stroke is on top!', zh: '人 · 入' },
    { say: 'Look carefully at every stroke. Now you try!' },
  ]),
  lesson(T_NUM, [
    { say: 'Let us count in Chinese!', zh: '一 二 三 四 五' },
    { say: 'And on to ten!', zh: '六 七 八 九 十' },
    { say: 'Count the apples: one, two, three. That is 三.', zh: '三', visual: { kind: 'count', emoji: '🍎', count: 3 } },
    { say: 'Now you try!' },
  ]),
  lesson(T_FAMILY, [
    { say: 'Let us learn family words. Father is 爸爸, mother is 妈妈.', zh: '爸爸 妈妈' },
    { say: 'Elder brother is 哥哥 and elder sister is 姐姐.', zh: '哥哥 姐姐' },
    { say: 'Younger brother is 弟弟 and younger sister is 妹妹.', zh: '弟弟 妹妹' },
    { say: 'Father\'s father is 爷爷 and father\'s mother is 奶奶.', zh: '爷爷 奶奶' },
    { say: 'Now you try!' },
  ]),
  lesson(T_SCHOOL, [
    { say: 'At school, we greet our teacher: good morning, teacher!', zh: '老师，早安！' },
    { say: 'My classmates are 同学. My good friends are 朋友.', zh: '同学 · 朋友' },
    { say: 'We say thank you and goodbye.', zh: '谢谢 · 再见' },
    { say: 'Now you try!' },
  ]),
  lesson(T_OPP, [
    { say: 'Opposites are words that mean the very different thing.', zh: '反义词' },
    { say: 'Big and small.', zh: '大 ↔ 小' },
    { say: 'Up and down.', zh: '上 ↔ 下' },
    { say: 'Many and few.', zh: '多 ↔ 少' },
    { say: 'Cry and laugh.', zh: '哭 ↔ 笑' },
    { say: 'Now you try!' },
  ]),
  lesson(T_MEASURE, [
    { say: 'In Chinese, we use a measure word between the number and the thing.', zh: '一只猫' },
    { say: 'Flowers use 朵. Books use 本.', zh: '一朵花 · 一本书' },
    { say: 'Fish use 条. Pens use 支. Leaves use 片.', zh: '一条鱼 · 一支笔 · 一片叶子' },
    { say: 'A pair of shoes uses 双. Clothes use 件.', zh: '一双鞋 · 一件衣服' },
    { say: 'Now you try!' },
  ]),
  lesson(T_STROKE, [
    { say: 'Characters are built from small strokes. 横 goes across, from left to right.', zh: '横',
      visual: { kind: 'strokeOrder', char: '一', pinyin: 'yī', meaning: 'one — a single 横 stroke' } },
    { say: '竖 goes straight down, from top to bottom.', zh: '竖', visual: { kind: 'text', text: '丨 竖 shù', lang: 'zh-CN' } },
    { say: '撇 sweeps down to the left, and 捺 sweeps down to the right. Together they make 人, person!', zh: '人',
      visual: { kind: 'strokeOrder', char: '人', pinyin: 'rén', meaning: 'person' } },
    { say: '点 is a little dot. 提 flicks up to the right.', zh: '点', visual: { kind: 'text', text: '丶 点 diǎn · ㇀ 提 tí', lang: 'zh-CN' } },
    { say: 'To count strokes, watch me write and count each one. Big has three strokes: one, two, three!', zh: '大',
      visual: { kind: 'strokeOrder', char: '大', pinyin: 'dà', meaning: 'big' } },
    { say: 'Now you try!' },
  ]),
  lesson(T_WRITE, [
    { say: 'Let us write Chinese characters! You do not need to speak Chinese yet — just watch my pen, then copy the order.' },
    { say: 'This is ten. Rule one: across before down. First the line across, then the line down.', zh: '十',
      visual: { kind: 'strokeOrder', char: '十', pinyin: 'shí', meaning: 'ten' } },
    { say: 'This is person. Rule two: the stroke to the left goes before the stroke to the right.', zh: '人',
      visual: { kind: 'strokeOrder', char: '人', pinyin: 'rén', meaning: 'person' } },
    { say: 'This is mouth. Rule three: top before bottom, left before right. Close the box last!', zh: '口',
      visual: { kind: 'strokeOrder', char: '口', pinyin: 'kǒu', meaning: 'mouth' } },
    { say: 'This is mountain. The middle line goes first, then the side that bends, then the last line.', zh: '山',
      visual: { kind: 'strokeOrder', char: '山', pinyin: 'shān', meaning: 'mountain' } },
    { say: 'When you write, I will show you first. If you slip, I will light up the next stroke. Write slowly — now you try!' },
  ]),
  lesson(T_SPEAK, [
    { say: 'Let us speak Mandarin together! First listen to me, then you say it.', zh: '跟老师说' },
    { say: 'When we meet our teacher we say:', zh: '老师好！' },
    { say: 'When someone helps us, we say:', zh: '谢谢！' },
    { say: 'Say it clearly, with the right tones, like singing. Tap the microphone, then speak!', zh: '你好！' },
    { say: 'Now you try!' },
  ]),
  lesson(T_CMATH, [
    { say: 'We can do math in Chinese too! Plus is 加, minus is 减, equals is 等于.', zh: '加 · 减 · 等于' },
    { say: 'Three plus four equals seven.', zh: '三加四等于七' },
    { say: 'Big numbers: twenty-three is two tens and three, 二十三.', zh: '二十三' },
    { say: 'In a story, 一共 means altogether, and 还有 means how many are left.', zh: '一共 · 还有' },
    { say: 'Now you try!' },
  ]),
  lesson(T_SENT, [
    { say: 'Let us read sentences! Put 吗 at the end to ask a question.', zh: '你好吗？' },
    { say: 'In the morning we say 早安.', zh: '早安，老师！' },
    { say: '上 means on top, 里 means inside.', zh: '天上 · 水里' },
    { say: 'Read the whole sentence, then choose the word that makes sense. Now you try!' },
  ]),
];
