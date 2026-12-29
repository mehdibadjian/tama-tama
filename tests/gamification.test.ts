import { describe, expect, test } from 'vitest';
import { DEFAULT_WARDROBE } from '../lib/gamification-catalog';
import {
  DAILY_GAME_COIN_CAP,
  DAILY_LEARNING_COIN_CAP,
  QUEST_COIN_REWARD,
  claimDailyQuest,
  ensureDailyReset,
  feedTama,
  grantLearningReward,
  napTama,
  petTama,
  readyQuestCount,
  recordFreeGameRun,
  selectOrBuyAccessory,
  selectOrBuyColor,
  selectOrBuyTheme,
  stageForXp,
  syncP1Gamification,
} from '../lib/gamification-logic';
import { DEFAULT_PET_STATE } from '../lib/pet-state';

const DAY_1 = '2026-12-28';
const DAY_2 = '2026-12-29';

describe('Tama Clay World gamification logic', () => {
  test('evolution stages advance cleanly with XP and cap at Clay Champion', () => {
    expect(stageForXp(0).stage.level).toBe(1);
    expect(stageForXp(49).stage.level).toBe(1);
    expect(stageForXp(50).stage.level).toBe(2);
    expect(stageForXp(150).stage.level).toBe(3);
    expect(stageForXp(320).stage.level).toBe(4);
    const max = stageForXp(999);
    expect(max.stage.name).toBe('Clay Champion');
    expect(max.nextStage).toBeNull();
    expect(max.progressPct).toBe(100);
  });

  test('free apple always refills energy even with 0 coins', () => {
    const hungry = { ...DEFAULT_PET_STATE, energy: 20, happiness: 40, starCoins: 0 };
    const res = feedTama(hungry, DEFAULT_WARDROBE, 'apple', DAY_1);
    expect(res.ok).toBe(true);
    expect(res.pet.energy).toBe(45);
    expect(res.pet.happiness).toBe(48);
    expect(res.pet.starCoins).toBe(0);
    expect(res.wardrobe.dailyQuests.care).toBe(true);
  });

  test('paid treats never subtract coins when insufficient', () => {
    const broke = { ...DEFAULT_PET_STATE, starCoins: 1 };
    const res = feedTama(broke, DEFAULT_WARDROBE, 'bento', DAY_1);
    expect(res.ok).toBe(false);
    expect(res.pet.starCoins).toBe(1);
    expect(res.wardrobe.treatsFed).toBe(0);
  });

  test('pet and nap are free care actions that restore happiness and energy', () => {
    const tired = { ...DEFAULT_PET_STATE, energy: 10, happiness: 50 };
    const afterPet = petTama(tired, DEFAULT_WARDROBE, DAY_1);
    expect(afterPet.pet.happiness).toBe(56);
    expect(afterPet.wardrobe.petsGiven).toBe(1);
    expect(afterPet.wardrobe.dailyQuests.care).toBe(true);

    const afterNap = napTama(afterPet.pet, afterPet.wardrobe, DAY_1);
    expect(afterNap.pet.energy).toBe(55);
    expect(afterNap.pet.happiness).toBe(60);
  });

  test('buying and equipping colors, accessories, and themes works and never overspends', () => {
    const poor = { ...DEFAULT_PET_STATE, starCoins: 1 };
    expect(selectOrBuyColor(poor, DEFAULT_WARDROBE, 'mint').ok).toBe(false);
    expect(selectOrBuyAccessory(poor, DEFAULT_WARDROBE, 'crown').ok).toBe(false);
    expect(selectOrBuyTheme(poor, DEFAULT_WARDROBE, 'starlight').ok).toBe(false);

    // Free starter bow equips without spending coins
    const wearBow = selectOrBuyAccessory(poor, DEFAULT_WARDROBE, 'bow');
    expect(wearBow.ok).toBe(true);
    expect(wearBow.purchased).toBe(false);
    expect(wearBow.pet.starCoins).toBe(1);
    expect(wearBow.wardrobe.equippedAccessory).toBe('bow');

    const rich = { ...DEFAULT_PET_STATE, starCoins: 20 };
    const c = selectOrBuyColor(rich, DEFAULT_WARDROBE, 'mint');
    expect(c.ok && c.purchased).toBe(true);
    expect(c.pet.starCoins).toBe(17);

    const a = selectOrBuyAccessory(c.pet, c.wardrobe, 'crown');
    expect(a.ok && a.purchased).toBe(true);
    expect(a.pet.starCoins).toBe(5);

    const reEquip = selectOrBuyColor(a.pet, a.wardrobe, 'pink');
    expect(reEquip.ok && !reEquip.purchased).toBe(true);
    expect(reEquip.pet.starCoins).toBe(5);
  });

  test('learning rewards cap daily coins per lesson and mark Learn quest done', () => {
    const r1 = grantLearningReward(DEFAULT_PET_STATE, DEFAULT_WARDROBE, 'mandarin-1', 2, DAY_1);
    expect(r1.coinsEarned).toBe(2);
    expect(r1.wardrobe.dailyQuests.learn).toBe(true);

    const r2 = grantLearningReward(r1.pet, r1.wardrobe, 'mandarin-1', 3, DAY_1);
    expect(r2.coinsEarned).toBe(DAILY_LEARNING_COIN_CAP - 2);
    expect(r2.pet.starCoins).toBe(DAILY_LEARNING_COIN_CAP);

    const r3 = grantLearningReward(r2.pet, r2.wardrobe, 'mandarin-1', 3, DAY_1);
    expect(r3.coinsEarned).toBe(0);

    // Different lesson still pays coins today
    const other = grantLearningReward(r3.pet, r3.wardrobe, 'math-1', 2, DAY_1);
    expect(other.coinsEarned).toBe(2);

    // Next day resets daily cap
    const nextDay = grantLearningReward(other.pet, other.wardrobe, 'mandarin-1', 3, DAY_2);
    expect(nextDay.coinsEarned).toBe(3);
  });

  test('daily quests pay once per day and reset on a new date', () => {
    const w1 = syncP1Gamification(DEFAULT_WARDROBE, 3, DAY_1);
    expect(readyQuestCount(w1, DAY_1)).toBe(1);

    const fail = claimDailyQuest(DEFAULT_PET_STATE, w1, 'play', DAY_1);
    expect(fail.ok).toBe(false);

    const ok = claimDailyQuest(DEFAULT_PET_STATE, w1, 'learn', DAY_1);
    expect(ok.ok).toBe(true);
    expect(ok.coinsEarned).toBe(QUEST_COIN_REWARD);
    expect(ok.pet.starCoins).toBe(QUEST_COIN_REWARD);

    const dup = claimDailyQuest(ok.pet, ok.wardrobe, 'learn', DAY_1);
    expect(dup.ok).toBe(false);
    expect(dup.pet.starCoins).toBe(QUEST_COIN_REWARD);

    const reset = ensureDailyReset(dup.wardrobe, DAY_2);
    expect(reset.dailyQuests.learn).toBe(false);
    expect(reset.dailyQuests.claimed).toEqual([]);
  });

  test('free games boost happiness, track best scores, and cap bonus coins daily', () => {
    let pet = { ...DEFAULT_PET_STATE, happiness: 50, starCoins: 0 };
    let w = { ...DEFAULT_WARDROBE };

    for (let i = 1; i <= 5; i++) {
      const r = recordFreeGameRun(pet, w, 'padHop', i * 2, DAY_1);
      pet = r.pet;
      w = r.wardrobe;
    }

    expect(w.gameStats.padHopBest).toBe(10);
    expect(w.gameStats.padHopPlays).toBe(5);
    expect(w.dailyGameCoins).toBe(DAILY_GAME_COIN_CAP);
    expect(pet.starCoins).toBe(DAILY_GAME_COIN_CAP);
    expect(w.dailyQuests.play).toBe(true);
    expect(pet.happiness).toBeGreaterThan(50);

    // Zero score run never subtracts coins or happiness
    const beforeCoins = pet.starCoins;
    const beforeHappy = pet.happiness;
    const zero = recordFreeGameRun(pet, w, 'snowSlide', 0, DAY_1);
    expect(zero.pet.starCoins).toBe(beforeCoins);
    expect(zero.pet.happiness).toBeGreaterThanOrEqual(beforeHappy);
  });
});
