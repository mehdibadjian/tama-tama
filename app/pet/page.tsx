'use client';
import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { ClayTamaStage } from '@/components/ClayTamaStage';
import { Emoji } from '@/components/Emoji';
import { P1PetStats } from '@/components/P1PetStats';
import { usePetState } from '@/hooks/useP1Stores';
import { useWardrobe } from '@/hooks/useGamification';
import { claySound } from '@/lib/clay/clay-sound';
import type { TamaAct } from '@/lib/clay/scenes/tama-pet-scene';
import {
  CLAY_ACCESSORIES,
  CLAY_COLORS,
  CLAY_THEMES,
  CLAY_TREATS,
  DAILY_QUEST_META,
} from '@/lib/gamification-catalog';
import {
  QUEST_COIN_REWARD,
  ensureDailyReset,
  stageForXp,
} from '@/lib/gamification-logic';
import {
  doClaimDailyQuest,
  doFeedTama,
  doNapTama,
  doPetTama,
  doSelectAccessory,
  doSelectColor,
  doSelectTheme,
} from '@/lib/gamification-store';
import type {
  ClayAccessoryId,
  ClayColorId,
  ClayThemeId,
  ClayTreatId,
  DailyQuestId,
} from '@/lib/gamification-types';
import { todayKey } from '@/lib/p1-progress';

type PetTab = 'feed' | 'dress' | 'studio' | 'games';

const TABS: { id: PetTab; label: string; emoji: string }[] = [
  { id: 'feed', label: 'Feed', emoji: '🍓' },
  { id: 'dress', label: 'Dress Up', emoji: '👑' },
  { id: 'studio', label: 'Clay & Light', emoji: '🎨' },
  { id: 'games', label: 'Free Games', emoji: '🎮' },
];

export default function PetWorldPage() {
  const router = useRouter();
  const pet = usePetState();
  const rawWardrobe = useWardrobe();
  const today = todayKey();
  const wardrobe = ensureDailyReset(rawWardrobe, today);
  const stageInfo = stageForXp(wardrobe.xp);

  const [tab, setTab] = useState<PetTab>('feed');
  const [actTrigger, setActTrigger] = useState<{ id: number; act: TamaAct } | null>(null);
  const [notice, setNotice] = useState('');
  const muted = useSyncExternalStore(
    cb => claySound.subscribe(cb),
    () => claySound.muted,
    () => false,
  );

  function trigger(act: TamaAct) {
    setActTrigger(prev => ({ id: (prev?.id ?? 0) + 1, act }));
  }

  function flashNotice(msg: string) {
    setNotice(msg);
  }

  function handleMute() {
    claySound.toggle();
  }

  function handlePet() {
    claySound.giggle();
    doPetTama();
    trigger('giggle');
    flashNotice('');
  }

  function handleNap() {
    claySound.plop();
    doNapTama();
    trigger('nap');
    flashNotice('Cozy nap! Energy refilled +45!');
  }

  function handleDance() {
    claySound.plop();
    trigger('dance');
    flashNotice('');
  }

  function handleFeed(treatId: ClayTreatId) {
    const res = doFeedTama(treatId);
    if (res.ok) {
      claySound.chomp();
      trigger('eat');
      flashNotice('');
    } else {
      claySound.thud();
      flashNotice('Earn more Star Coins in Mandarin, Math, or P1 School — or pick the free Crisp Apple!');
    }
  }

  function handleColor(colorId: ClayColorId) {
    const res = doSelectColor(colorId);
    if (res.ok) {
      if (res.purchased) {
        claySound.sparkle();
        trigger('cheer');
        flashNotice('New clay color unlocked!');
      } else {
        claySound.plop();
        trigger('hop');
        flashNotice('');
      }
    } else {
      claySound.thud();
      flashNotice('Earn a few more Star Coins in Mandarin, Math, or P1 School to unlock this clay!');
    }
  }

  function handleAccessory(accessoryId: ClayAccessoryId) {
    const res = doSelectAccessory(accessoryId);
    if (res.ok) {
      if (res.purchased) {
        claySound.coin();
        trigger('cheer');
        flashNotice('New 3D clay accessory unlocked!');
      } else {
        claySound.plop();
        trigger('wave');
        flashNotice('');
      }
    } else {
      claySound.thud();
      flashNotice('Earn a few more Star Coins to unlock this accessory!');
    }
  }

  function handleTheme(themeId: ClayThemeId) {
    const res = doSelectTheme(themeId);
    if (res.ok) {
      if (res.purchased) {
        claySound.sparkle();
        trigger('cheer');
        flashNotice('New studio lighting unlocked!');
      } else {
        claySound.plop();
        trigger('hop');
        flashNotice('');
      }
    } else {
      claySound.thud();
      flashNotice('Earn a few more Star Coins to unlock this studio light!');
    }
  }

  function handleClaimQuest(questId: DailyQuestId) {
    const res = doClaimDailyQuest(questId);
    if (res.ok) {
      claySound.sparkle();
      trigger('cheer');
      flashNotice(`Quest reward claimed! +${res.coinsEarned} Star Coins!`);
    }
  }

  return (
    <main className="min-h-screen bg-tama-blue p-4 sm:p-6 pb-20">
      <div className="max-w-lg mx-auto flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/')}
            className="clay-pill bg-white/90 text-tama-ink text-xl font-black w-11 h-11 rounded-2xl flex items-center justify-center"
            aria-label="Back home"
          >
            ←
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-black text-white leading-tight truncate">
              Tama Clay World
            </h1>
            <p className="text-white/80 text-xs font-bold">
              Feed, dress up &amp; play with your 3D clay pet
            </p>
          </div>
          <div className="clay-pill bg-white text-tama-ink font-black px-3 py-2 rounded-full text-sm flex items-center gap-1">
            <Emoji emoji="🪙" size={16} />
            {pet.starCoins}
          </div>
          <button
            onClick={handleMute}
            className="clay-pill bg-white/90 text-tama-ink font-black w-10 h-10 rounded-full text-sm flex items-center justify-center"
            aria-label={muted ? 'Unmute clay sounds' : 'Mute clay sounds'}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>

        {/* Evolution & XP Bar */}
        <div className="clay-card bg-white rounded-3xl p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Emoji emoji={stageInfo.stage.emoji} size={24} />
              <span className="font-black text-tama-ink text-sm">
                Lv.{stageInfo.stage.level} · {stageInfo.stage.name}
              </span>
            </div>
            <span className="text-xs font-black text-tama-purple">
              {stageInfo.nextStage
                ? `${wardrobe.xp} / ${stageInfo.nextStage.minXp} XP`
                : `${wardrobe.xp} XP · MAX!`}
            </span>
          </div>
          <div className="h-3.5 bg-tama-blue/25 rounded-full overflow-hidden">
            <div
              className="h-3.5 rounded-full bg-tama-purple transition-all duration-500"
              style={{ width: `${stageInfo.progressPct}%` }}
            />
          </div>
        </div>

        {/* 3D Clay Tama Interactive Stage */}
        <div className="relative">
          <ClayTamaStage
            colorId={wardrobe.equippedColor}
            accessoryId={wardrobe.equippedAccessory}
            themeId={wardrobe.equippedTheme}
            actTrigger={actTrigger}
            className="clay-card w-full h-72 sm:h-80 rounded-[2rem] border-4 border-white/80"
          />
          <div className="mt-2.5 bg-white rounded-2xl px-4 py-2.5 clay-card text-center">
            <p className="text-tama-ink font-extrabold text-sm leading-snug">
              {notice || pet.speech || 'Tap me, feed me a treat, or try a funny hat! ✨'}
            </p>
          </div>
        </div>

        {/* Quick Care Actions (all free!) */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            onClick={handlePet}
            className="clay-btn bg-tama-pink text-white rounded-2xl py-3 px-2 font-black text-sm flex flex-col items-center gap-1"
          >
            <Emoji emoji="🤗" size={22} />
            Pet Tama
          </button>
          <button
            onClick={handleNap}
            className="clay-btn bg-amber-300 text-tama-ink rounded-2xl py-3 px-2 font-black text-sm flex flex-col items-center gap-1"
          >
            <Emoji emoji="😴" size={22} />
            Cozy Nap
          </button>
          <button
            onClick={handleDance}
            className="clay-btn bg-tama-purple text-white rounded-2xl py-3 px-2 font-black text-sm flex flex-col items-center gap-1"
          >
            <Emoji emoji="💃" size={22} />
            Dance
          </button>
        </div>

        {/* Pet Stats */}
        <div className="clay-card rounded-2xl overflow-hidden">
          <P1PetStats pet={pet} />
        </div>

        {/* Daily Quests */}
        <section className="clay-card bg-white rounded-3xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-tama-ink text-base flex items-center gap-1.5">
              <Emoji emoji="🎯" size={20} /> Daily Quests
            </h2>
            <span className="text-xs font-extrabold text-tama-ink/50">
              +{QUEST_COIN_REWARD} 🪙 each
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {DAILY_QUEST_META.map(q => {
              const done = wardrobe.dailyQuests[q.id];
              const claimed = wardrobe.dailyQuests.claimed.includes(q.id);
              return (
                <div
                  key={q.id}
                  className={`rounded-2xl p-3 flex items-center gap-3 ${
                    claimed ? 'bg-emerald-50' : done ? 'bg-amber-50' : 'bg-tama-blue/10'
                  }`}
                >
                  <Emoji emoji={q.emoji} size={24} />
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-tama-ink text-sm leading-tight">{q.label}</p>
                    <p className="text-tama-ink/55 text-xs font-semibold leading-tight mt-0.5">
                      {q.hint}
                    </p>
                  </div>
                  {claimed ? (
                    <span className="text-xs font-black text-emerald-700 px-2.5 py-1 bg-emerald-100 rounded-full">
                      Done ✓
                    </span>
                  ) : done ? (
                    <button
                      onClick={() => handleClaimQuest(q.id)}
                      className="clay-pill bg-amber-300 text-tama-ink text-xs font-black px-3 py-2 rounded-full whitespace-nowrap"
                    >
                      Claim +{QUEST_COIN_REWARD} 🪙
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-tama-ink/40 whitespace-nowrap">
                      To do
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Tactile 4-Tab Bar */}
        <div className="grid grid-cols-4 gap-2">
          {TABS.map(item => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setNotice('');
              }}
              className={`clay-pill rounded-2xl py-2.5 px-1 text-xs font-black flex flex-col items-center gap-1 ${
                tab === item.id
                  ? 'bg-tama-purple text-white'
                  : 'bg-white text-tama-ink'
              }`}
            >
              <Emoji emoji={item.emoji} size={20} />
              <span className="leading-none">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Panel */}
        <section className="clay-card bg-white rounded-3xl p-4">
          {tab === 'feed' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CLAY_TREATS.map(treat => {
                const canAfford = pet.starCoins >= treat.price;
                return (
                  <button
                    key={treat.id}
                    onClick={() => handleFeed(treat.id)}
                    className={`clay-btn rounded-2xl p-3 flex flex-col items-center gap-1.5 text-center border-2 ${
                      treat.price === 0
                        ? 'bg-emerald-50 border-emerald-200'
                        : canAfford
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Emoji emoji={treat.emoji} size={32} />
                    <span className="font-black text-tama-ink text-sm leading-tight">
                      {treat.label}
                    </span>
                    <span className="text-[11px] font-bold text-tama-ink/60">
                      +{treat.energy} ⚡ · +{treat.happiness} 💖
                    </span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        treat.price === 0
                          ? 'bg-emerald-500 text-white'
                          : canAfford
                            ? 'bg-amber-300 text-tama-ink'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {treat.price === 0 ? 'FREE' : `🪙 ${treat.price}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'dress' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CLAY_ACCESSORIES.map(acc => {
                const unlocked = wardrobe.unlockedAccessories.includes(acc.id);
                const equipped = wardrobe.equippedAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    onClick={() => handleAccessory(acc.id)}
                    className={`clay-btn rounded-2xl p-3 flex flex-col items-center gap-1.5 text-center border-2 ${
                      equipped
                        ? 'bg-tama-pink/20 border-tama-pink'
                        : unlocked
                          ? 'bg-tama-blue/10 border-tama-blue/40'
                          : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Emoji emoji={acc.emoji} size={30} />
                    <span className="font-black text-tama-ink text-sm leading-tight">
                      {acc.label}
                    </span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        equipped
                          ? 'bg-tama-pink text-white'
                          : unlocked
                            ? 'bg-tama-blue/30 text-tama-ink'
                            : 'bg-amber-200 text-tama-ink'
                      }`}
                    >
                      {equipped ? 'Wearing' : unlocked ? 'Wear' : `🪙 ${acc.price}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'studio' && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="font-black text-tama-ink text-sm mb-2.5">Clay Colors</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CLAY_COLORS.map(color => {
                    const unlocked = wardrobe.unlockedColors.includes(color.id);
                    const equipped = wardrobe.equippedColor === color.id;
                    return (
                      <button
                        key={color.id}
                        onClick={() => handleColor(color.id)}
                        className={`clay-btn rounded-2xl p-3 flex flex-col items-center gap-1.5 border-2 ${
                          equipped ? 'border-tama-ink bg-white' : 'border-transparent bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-10 h-10 rounded-full border-2 border-white shadow-inner"
                          style={{ backgroundColor: color.css }}
                        />
                        <span className="font-black text-tama-ink text-sm leading-tight">
                          {color.label}
                        </span>
                        <span className="text-xs font-black text-tama-ink/70">
                          {equipped ? 'Equipped' : unlocked ? 'Use' : `🪙 ${color.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-black text-tama-ink text-sm mb-2.5">Studio Lighting</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {CLAY_THEMES.map(theme => {
                    const unlocked = wardrobe.unlockedThemes.includes(theme.id);
                    const equipped = wardrobe.equippedTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        onClick={() => handleTheme(theme.id)}
                        className={`clay-btn rounded-2xl p-3 flex flex-col items-center gap-1.5 border-2 ${
                          equipped ? 'border-tama-purple bg-tama-purple/10' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-full h-8 rounded-xl flex items-center justify-center border border-black/5"
                          style={{ backgroundColor: theme.backdropCss }}
                        >
                          <Emoji emoji={theme.emoji} size={20} />
                        </span>
                        <span className="font-black text-tama-ink text-sm leading-tight">
                          {theme.label}
                        </span>
                        <span className="text-xs font-black text-tama-ink/70">
                          {equipped ? 'Active' : unlocked ? 'Switch' : `🪙 ${theme.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'games' && (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => router.push('/games/pad-hop')}
                className="clay-btn bg-emerald-500 text-white rounded-2xl p-4 flex items-center gap-3 text-left"
              >
                <Emoji emoji="🐸" size={34} />
                <div className="flex-1">
                  <p className="font-black text-base leading-tight">Tama Pad Hop</p>
                  <p className="text-white/85 text-xs font-bold">
                    Best: {wardrobe.gameStats.padHopBest} rows · Free!
                  </p>
                </div>
                <span className="font-black text-lg">▶</span>
              </button>

              <button
                onClick={() => router.push('/games/snow-slide')}
                className="clay-btn bg-sky-500 text-white rounded-2xl p-4 flex items-center gap-3 text-left"
              >
                <Emoji emoji="⛷️" size={34} />
                <div className="flex-1">
                  <p className="font-black text-base leading-tight">Clay Snow Slide</p>
                  <p className="text-white/85 text-xs font-bold">
                    Best: {wardrobe.gameStats.snowSlideBest} pts · Free!
                  </p>
                </div>
                <span className="font-black text-lg">▶</span>
              </button>

              <button
                onClick={() => router.push('/games/clay-doodle')}
                className="clay-btn bg-orange-400 text-white rounded-2xl p-4 flex items-center gap-3 text-left"
              >
                <Emoji emoji="🎨" size={34} />
                <div className="flex-1">
                  <p className="font-black text-base leading-tight">Clay Doodle Buddy</p>
                  <p className="text-white/85 text-xs font-bold">
                    {wardrobe.gameStats.doodlesCreated} buddies sculpted · Free!
                  </p>
                </div>
                <span className="font-black text-lg">▶</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
