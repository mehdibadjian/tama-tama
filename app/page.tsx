'use client';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ClayTamaStage } from '@/components/ClayTamaStage';
import { Emoji } from '@/components/Emoji';
import { useSpeech } from '@/hooks/useSpeech';
import { useP1Progress, usePetState } from '@/hooks/useP1Stores';
import { useWardrobe } from '@/hooks/useGamification';
import { readyQuestCount, stageForXp } from '@/lib/gamification-logic';
import { todayKey } from '@/lib/p1-progress';

export default function SplashPage() {
  const router = useRouter();
  const { speak, speakEnglish } = useSpeech();
  const pet = usePetState();
  const progress = useP1Progress();
  const wardrobe = useWardrobe();
  const stageInfo = stageForXp(wardrobe.xp);
  const questsReady = readyQuestCount(wardrobe, todayKey());

  function handleMandarin() {
    // Required user gesture to unlock AudioContext for the session
    speakEnglish("Welcome to Tama-Tama! Let's learn Mandarin!");
    router.push('/map');
  }

  function handleMath() {
    speakEnglish("Let's do Chinese mental math!");
    router.push('/math');
  }

  function handleP1School() {
    speak("Welcome to P1 School! Let's get ready for Primary One!", 'en-SG');
    router.push('/p1-school');
  }

  return (
    <main className="min-h-screen bg-tama-blue flex flex-col items-center justify-center gap-4 p-5 sm:p-8">
      {/* Compact top status strip */}
      <button
        onClick={() => router.push('/pet')}
        className="clay-pill bg-white/90 text-tama-ink rounded-full px-4 py-2 flex items-center gap-3 text-sm font-black"
        aria-label="Open Tama Clay World"
      >
        <span className="flex items-center gap-1">
          <Emoji emoji={stageInfo.stage.emoji} size={18} />
          <span className="hidden sm:inline">{stageInfo.stage.name}</span>
          <span className="sm:hidden">Lv.{stageInfo.stage.level}</span>
        </span>
        <span className="text-tama-ink/25">•</span>
        <span className="flex items-center gap-1">
          <Emoji emoji="🪙" size={16} />
          {pet.starCoins}
        </span>
        <span className="text-tama-ink/25">•</span>
        <span className="flex items-center gap-1">
          <Emoji emoji="🔥" size={16} />
          {progress.dailyStreak}
        </span>
        {questsReady > 0 && (
          <span className="bg-tama-pink text-white text-xs px-2 py-0.5 rounded-full">
            {questsReady} ready!
          </span>
        )}
      </button>

      <div className="text-center">
        <motion.h1
          className="text-5xl font-black text-white drop-shadow-md tracking-tight leading-none"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          Tama-Tama
        </motion.h1>
        <motion.p
          className="text-sm sm:text-base font-bold text-white/85 mt-1.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          Learn Mandarin &amp; Math with your clay pet!
        </motion.p>
      </div>

      {/* Interactive 3D Clay Tama Hero */}
      <div className="flex flex-col items-center gap-1.5">
        <ClayTamaStage
          colorId={wardrobe.equippedColor}
          accessoryId={wardrobe.equippedAccessory}
          themeId={wardrobe.equippedTheme}
          compact
          className="clay-card w-60 h-60 sm:w-72 sm:h-72 rounded-[2.25rem] border-4 border-white/75"
        />
        <span className="text-white/80 text-xs font-extrabold tracking-wide">
          Tap Tama to play!
        </span>
      </div>

      {/* Navigation stack */}
      <motion.div
        className="flex flex-col gap-3 w-full max-w-sm"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, type: 'spring', bounce: 0.3 }}
      >
        <button
          onClick={handleMandarin}
          className="clay-btn bg-tama-pink text-white text-xl font-black py-4 rounded-2xl flex items-center justify-center gap-3"
        >
          <Emoji emoji="🈶" size={26} /> Mandarin
        </button>

        <button
          onClick={handleMath}
          className="clay-btn text-white text-xl font-black py-4 rounded-2xl flex items-center justify-center gap-3"
          style={{ backgroundColor: '#FB923C' }}
        >
          <Emoji emoji="🧮" size={26} /> 心算 Math
        </button>

        <button
          onClick={handleP1School}
          className="clay-btn text-white text-xl font-black py-4 rounded-2xl flex items-center justify-center gap-3"
          style={{ backgroundColor: '#A855F7' }}
        >
          <Emoji emoji="🎒" size={26} /> P1 School · 小学堂
        </button>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={() => router.push('/pet')}
            className="clay-btn bg-white text-tama-ink text-base font-black py-4 px-2 rounded-2xl flex flex-col items-center justify-center gap-1"
          >
            <Emoji emoji="🧸" size={26} />
            <span className="leading-tight">Clay World</span>
          </button>

          <button
            onClick={() => router.push('/games')}
            className="clay-btn bg-emerald-500 text-white text-base font-black py-4 px-2 rounded-2xl flex flex-col items-center justify-center gap-1"
          >
            <Emoji emoji="🎮" size={26} />
            <span className="leading-tight">Free Games</span>
          </button>
        </div>
      </motion.div>

      <button
        onClick={() => router.push('/parent')}
        className="text-white/75 text-sm font-bold mt-1 hover:text-white transition-colors"
      >
        Parent Area
      </button>
    </main>
  );
}
