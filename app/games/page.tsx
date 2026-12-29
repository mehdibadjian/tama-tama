'use client';
import { useRouter } from 'next/navigation';
import { Emoji } from '@/components/Emoji';
import { usePetState } from '@/hooks/useP1Stores';
import { useWardrobe } from '@/hooks/useGamification';
import { DAILY_GAME_COIN_CAP, ensureDailyReset } from '@/lib/gamification-logic';
import { todayKey } from '@/lib/p1-progress';

export default function FreeGamesHubPage() {
  const router = useRouter();
  const pet = usePetState();
  const rawWardrobe = useWardrobe();
  const wardrobe = ensureDailyReset(rawWardrobe, todayKey());

  const games = [
    {
      href: '/games/pad-hop',
      title: 'Tama Pad Hop',
      emoji: '🐸',
      desc: 'Hop across drifting clay lily pads!',
      stat: `${wardrobe.gameStats.padHopBest} best rows · ${wardrobe.gameStats.padHopPlays} plays`,
      bg: '#10B981',
    },
    {
      href: '/games/snow-slide',
      title: 'Clay Snow Slide',
      emoji: '⛷️',
      desc: 'Jump clay rocks & catch golden stars!',
      stat: `${wardrobe.gameStats.snowSlideBest} best pts · ${wardrobe.gameStats.snowSlidePlays} plays`,
      bg: '#0EA5E9',
    },
    {
      href: '/games/clay-doodle',
      title: 'Clay Doodle Buddy',
      emoji: '🎨',
      desc: 'Draw any creature & make it come alive in 3D clay!',
      stat: `${wardrobe.gameStats.doodlesCreated} buddies sculpted`,
      bg: '#F97316',
    },
  ];

  return (
    <main className="min-h-screen bg-tama-blue p-5 sm:p-6 pb-20">
      <div className="max-w-lg mx-auto flex flex-col gap-5">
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
            <h1 className="text-2xl font-black text-white leading-tight">
              Free Clay Games
            </h1>
            <p className="text-white/80 text-xs font-bold">
              100% Free to Play · Powered by claymation
            </p>
          </div>
          <div className="clay-pill bg-white text-tama-ink font-black px-3 py-2 rounded-full text-sm flex items-center gap-1">
            <Emoji emoji="🪙" size={16} />
            {pet.starCoins}
          </div>
        </div>

        {/* Daily bonus info banner */}
        <div className="clay-card bg-white rounded-3xl px-5 py-3.5 flex items-center gap-3">
          <Emoji emoji="🎁" size={26} />
          <div className="flex-1">
            <p className="font-black text-tama-ink text-sm">
              100% Free Arcade
            </p>
            <p className="text-tama-ink/60 text-xs font-semibold">
              Today&apos;s bonus coins: {wardrobe.dailyGameCoins} / {DAILY_GAME_COIN_CAP} 🪙
            </p>
          </div>
          <span className="bg-emerald-100 text-emerald-700 font-black text-xs px-2.5 py-1 rounded-full">
            FREE
          </span>
        </div>

        {/* 3 Game Cards (no WebGL canvases here so the hub loads instantaneously) */}
        <div className="flex flex-col gap-4">
          {games.map(g => (
            <button
              key={g.href}
              onClick={() => router.push(g.href)}
              className="clay-btn rounded-[2rem] p-5 text-white text-left flex items-center gap-4 border-4 border-white/30"
              style={{ backgroundColor: g.bg }}
            >
              <div className="w-16 h-16 rounded-2xl bg-white/25 flex items-center justify-center flex-shrink-0">
                <Emoji emoji={g.emoji} size={40} />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-black leading-tight">{g.title}</h2>
                <p className="text-white/90 text-sm font-bold leading-snug mt-0.5">
                  {g.desc}
                </p>
                <p className="text-white/75 text-xs font-extrabold mt-1.5">
                  {g.stat}
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-white/25 flex items-center justify-center font-black text-lg flex-shrink-0">
                ▶
              </span>
            </button>
          ))}
        </div>

        {/* Link to Tama Clay World */}
        <button
          onClick={() => router.push('/pet')}
          className="clay-btn bg-white text-tama-ink rounded-2xl py-4 px-5 font-black text-base flex items-center justify-center gap-2.5"
        >
          <Emoji emoji="🧸" size={24} />
          Spend Star Coins in Tama Clay World
        </button>
      </div>
    </main>
  );
}
