import type {
  BagPackerPayload,
  NumberBondPayload,
  P1QuestionItem,
} from './p1-curriculum-types';

// Pure P1 activity logic. No React, no DOM — safe to unit test directly.

/** Sum a tray of Singapore coins, all held in cents to avoid float drift. */
export function coinsTotal(coins: number[]): number {
  return coins.reduce((acc, cent) => acc + cent, 0);
}

/** 80 → "80¢", 120 → "$1.20" */
export function formatCents(cents: number): string {
  if (cents < 100) return `${cents}¢`;
  const dollars = Math.floor(cents / 100);
  const rem = cents % 100;
  return `$${dollars}.${String(rem).padStart(2, '0')}`;
}

export type BondSlot = 'whole' | 'partA' | 'partB';

/** Which slot the child has to solve, i.e. the one holding null. */
export function missingBondSlot(bond: NumberBondPayload): BondSlot | null {
  if (bond.whole === null) return 'whole';
  if (bond.partA === null) return 'partA';
  if (bond.partB === null) return 'partB';
  return null;
}

/** The number the child is expected to find, derived from the bond itself. */
export function expectedBondAnswer(bond: NumberBondPayload): number | null {
  switch (missingBondSlot(bond)) {
    case 'whole':
      return (bond.partA ?? 0) + (bond.partB ?? 0);
    case 'partA':
      return bond.whole! - (bond.partB ?? 0);
    case 'partB':
      return bond.whole! - (bond.partA ?? 0);
    default:
      return null;
  }
}

/** A bond is valid when exactly one slot is open and the stated answer fits. */
export function isBondConsistent(bond: NumberBondPayload): boolean {
  const derived = expectedBondAnswer(bond);
  if (derived === null) return false;
  return derived === bond.correctAnswer && bond.options.includes(bond.correctAnswer);
}

export type MoneyVerdict = 'exact' | 'short' | 'over';

export function judgePayment(trayCents: number, priceCents: number): MoneyVerdict {
  if (trayCents === priceCents) return 'exact';
  return trayCents > priceCents ? 'over' : 'short';
}

/** Which items belong in the bag, and which must stay at home. */
export function isBagItemValid(item: string, bag: BagPackerPayload): boolean {
  return bag.validItems.includes(item);
}

/** A rectangle in viewport pixels, straight from getBoundingClientRect(). */
export interface DropTargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Did a dragged coin / school item land on the tray or bag?
 *
 * A child's finger rarely stops dead-centre, so the target is padded outward by
 * `tolerancePx` — dropping just short of the tray still counts.
 */
export function didLandOnTarget(
  x: number,
  y: number,
  target: DropTargetRect,
  tolerancePx = 24,
): boolean {
  const pad = Math.max(0, tolerancePx);
  return (
    x >= target.left - pad &&
    x <= target.left + target.width + pad &&
    y >= target.top - pad &&
    y <= target.top + target.height + pad
  );
}

export function shuffled<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The shelf the child picks from: valid items and decoys, all mixed together. */
export function bagShelfItems(bag: BagPackerPayload): string[] {
  return shuffled([...bag.validItems, ...bag.decoyItems]);
}

/**
 * One way to pay an exact amount, largest denomination first — shown to the
 * child after two wrong payments so they learn it rather than keep guessing.
 * Returns null if the amount cannot be made from the given denominations.
 */
export function oneWayToPay(priceCents: number, denominations: number[]): number[] | null {
  const out: number[] = [];
  let remaining = priceCents;
  for (const d of [...denominations].sort((a, b) => b - a)) {
    while (remaining >= d) {
      out.push(d);
      remaining -= d;
    }
  }
  return remaining === 0 ? out : null;
}

/** In Singapore, 5¢–$1 are coins and $2 and above are notes. */
export function isNote(cents: number): boolean {
  return cents >= 200;
}

/** A track is always scored out of three stars, on the card and on the result screen. */
export const P1_MAX_STARS = 3;

/** Hub card completion badge, e.g. "2 / 3 Completed". */
export function p1StarBadge(starsEarned: number): string {
  const stars = Math.max(0, Math.min(P1_MAX_STARS, Math.round(starsEarned)));
  return `${stars} / ${P1_MAX_STARS} Completed`;
}

/**
 * The answer a widget must report for "correct" — the payloads differ per type,
 * so the runner asks one question instead of switching on every type itself.
 */
export function isAnswerCorrect(question: P1QuestionItem, guess: unknown): boolean {
  const { numberBond, moneyCanteen, multipleChoice, bagPacker, speak, writeHanzi } = question.payload;

  // Speaking and writing are judged inside their widgets (recogniser / stroke quiz).
  if (speak || writeHanzi) return guess === true;
  if (numberBond) return guess === numberBond.correctAnswer;
  if (multipleChoice) return guess === multipleChoice.correctIndex;
  if (moneyCanteen) {
    return Array.isArray(guess) && coinsTotal(guess) === moneyCanteen.itemPriceCents;
  }
  if (bagPacker) {
    return (
      Array.isArray(guess) &&
      bagPacker.validItems.every(item => guess.includes(item)) &&
      guess.length === bagPacker.validItems.length
    );
  }
  return false;
}

/** Strip punctuation and spaces so "老师，好！" and "老师好" compare equal. */
export function normaliseHanzi(text: string): string {
  return text.replace(/[\s\p{P}\p{S}]/gu, '');
}

/**
 * Did the child say the target? Speech recognisers return whole sentences and
 * sometimes pick a homophone (妈/马), so accept the target appearing anywhere,
 * or at least `threshold` of its characters heard in order.
 */
export function heardTarget(alternatives: string[], target: string, threshold = 0.6): boolean {
  const want = [...normaliseHanzi(target)];
  if (want.length === 0) return false;
  return alternatives.some(raw => {
    const heard = normaliseHanzi(raw);
    if (heard.includes(want.join(''))) return true;
    let i = 0;
    let matched = 0;
    for (const ch of heard) {
      const at = want.indexOf(ch, i);
      if (at >= 0) {
        matched++;
        i = at + 1;
      }
    }
    return matched / want.length >= threshold && want.length >= 2;
  });
}

/** Stroke-quiz verdict: right if the child made only a few slips across the whole character. */
export function writingPassed(totalMistakes: number, strokeCount: number): boolean {
  return totalMistakes <= Math.max(2, Math.ceil(strokeCount / 3));
}
