import type { P1SessionResult, P1UserProgress, PetState } from './p1-curriculum-types';
import {
  coinsPaidOn,
  getP1Progress,
  recordTrackCompletion,
  todayKey,
  type SeenQuestion,
} from './p1-progress';
import { coinsToPay } from './p1-session';
import { readStore, subscribeStore, writeStore } from './local-store';

export const PET_STATE_KEY = 'tama-tama-pet';

export const DEFAULT_PET_STATE: PetState = {
  wisdom: 10,
  happiness: 70,
  energy: 100,
  starCoins: 0,
  speech: '',
};

const ENCOURAGEMENT_LINES = [
  'Wah, you are so clever! Primary 1 will be super easy for you! 🌟',
  'Good job! Your teacher will be so proud! 🎒',
  'You thought carefully before tapping — that is how champions learn! 🏅',
  'Look at you, getting it right the first time! 🧙',
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function getPetState(): PetState {
  return readStore<PetState>(
    PET_STATE_KEY,
    parsed => ({ ...DEFAULT_PET_STATE, ...(parsed as PetState) }),
    DEFAULT_PET_STATE,
  );
}

export function savePetState(state: PetState): void {
  writeStore(PET_STATE_KEY, state);
}

export function subscribePetState(listener: () => void): () => void {
  return subscribeStore(PET_STATE_KEY, listener);
}

const PRACTICE_LINES = [
  'Let us practise these again together! Every try makes your brain stronger! 💪',
  'Good effort! Listen carefully and think before you tap. 🧠',
];

const CAPPED_LINES = [
  'You already earned today\'s coins for this subject. Try another one! 🎒',
  'Great practice! Your coins for this subject are full today — come back tomorrow! 🌙',
];

const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];

/**
 * The reward loop for one finished P1 session. Rewards follow first-try
 * accuracy: each star pays one Star Coin, at most three per track per day, so
 * guessing through a track or replaying it all afternoon earns nothing extra.
 * Learning is never punished — nothing here ever subtracts coins or happiness.
 */
export function applyP1Rewards(
  trackId: string,
  result: P1SessionResult,
  seen: SeenQuestion[],
  now: Date = new Date(),
): { pet: PetState; progress: P1UserProgress; coinsEarned: number } {
  const pet = getPetState();
  const before = getP1Progress().completedActivityIds[trackId];
  const coinsEarned = coinsToPay(result.stars, coinsPaidOn(before, todayKey(now)));

  const speech =
    coinsEarned > 0 ? pick(ENCOURAGEMENT_LINES)
    : result.stars > 0 ? pick(CAPPED_LINES)
    : pick(PRACTICE_LINES);

  const rewarded: PetState = {
    wisdom: clamp(pet.wisdom + coinsEarned * 5, 0, 100),
    happiness: clamp(pet.happiness + (coinsEarned > 0 ? 10 : 0), 0, 100),
    energy: clamp(pet.energy - 5, 0, 100),
    starCoins: pet.starCoins + coinsEarned,
    speech,
  };

  savePetState(rewarded);
  const progress = recordTrackCompletion(trackId, result, seen, coinsEarned, now);
  return { pet: rewarded, progress, coinsEarned };
}
