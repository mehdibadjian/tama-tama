'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LESSONS, VOCAB } from '@/lib/seed-data';
import { DEFAULT_MATH_SETTINGS, loadMathSettings, saveMathSettings } from '@/lib/math-data';
import type { MathSettings } from '@/lib/math-data';
import { Emoji } from '@/components/Emoji';
import { ParentGate } from '@/components/ParentGate';
import { getProgress } from '@/lib/progress';
import { P1_CURRICULUM_DATA } from '@/lib/p1-curriculum-data';
import { p1ParentSummary } from '@/lib/p1-parent';
import { todayKey } from '@/lib/p1-progress';
import { useP1Progress, usePetState } from '@/hooks/useP1Stores';
import { useWardrobe } from '@/hooks/useGamification';
import { CLAY_ACCESSORIES } from '@/lib/gamification-catalog';
import { DAILY_GAME_COIN_CAP, ensureDailyReset, stageForXp } from '@/lib/gamification-logic';
import type { VocabItem, LessonProgress } from '@/lib/types';

const CUSTOM_KEY = 'tama-tama-custom-vocab';

// A labelled row of pick-one difficulty buttons for the math settings.
function OptionRow({
  label, emoji, hint, value, options, onChange,
}: {
  label: string;
  emoji: string;
  hint: string;
  value: number;
  options: number[];
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-2">
        <Emoji emoji={emoji} size={16} />
        <span className="font-bold text-tama-ink text-sm">{label}</span>
        <span className="text-tama-ink/40 text-xs">{hint}</span>
      </div>
      <div className="flex gap-2">
        {options.map(o => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`flex-1 py-2 rounded-xl font-black text-sm transition-colors ${
              value === o ? 'bg-tama-purple text-white' : 'bg-tama-blue/15 text-tama-ink'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ParentPage() {
  const router = useRouter();
  const [unlocked, setUnlocked]     = useState(false);
  const [progress, setProgress]     = useState<LessonProgress[]>([]);
  const [custom, setCustom]         = useState<VocabItem[]>([]);
  const [activeLesson, setActive]   = useState(1);
  const [form, setForm]             = useState({ hanzi: '', pinyin: '', english: '', emoji: '' });
  const [saved, setSaved]           = useState(false);
  const [mathSettings, setMathSettings] = useState<MathSettings>(DEFAULT_MATH_SETTINGS);
  const p1Progress = useP1Progress();
  const pet = usePetState();
  const rawWardrobe = useWardrobe();
  const wardrobe = ensureDailyReset(rawWardrobe, todayKey());
  const stageInfo = stageForXp(wardrobe.xp);

  useEffect(() => {
    setProgress(getProgress());
    setMathSettings(loadMathSettings());
    try {
      const stored = localStorage.getItem(CUSTOM_KEY);
      if (stored) setCustom(JSON.parse(stored));
    } catch { /* empty */ }
  }, []);

  function updateMath(patch: Partial<MathSettings>) {
    setMathSettings(prev => {
      const next = { ...prev, ...patch };
      saveMathSettings(next);
      return next;
    });
  }

  function saveWord() {
    if (!form.hanzi || !form.english || !form.pinyin) return;
    const word: VocabItem = {
      id: Date.now(),
      hanzi: form.hanzi,
      pinyin: form.pinyin,
      english: form.english,
      emoji: form.emoji || '📝',
      lessonId: activeLesson,
    };
    const next = [...custom, word];
    setCustom(next);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    setForm({ hanzi: '', pinyin: '', english: '', emoji: '' });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function deleteWord(id: number) {
    const next = custom.filter(v => v.id !== id);
    setCustom(next);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
  }

  if (!unlocked) {
    return <ParentGate onUnlock={() => setUnlocked(true)} onBack={() => router.push('/')} />;
  }

  const lessonCustom = custom.filter(v => v.lessonId === activeLesson);
  const lessonSeeded = VOCAB.filter(v => v.lessonId === activeLesson);

  return (
    <main className="min-h-screen bg-tama-blue p-6 pb-20">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.push('/')} className="text-white text-2xl font-black">←</button>
          <h1 className="text-2xl font-black text-white">Parent Dashboard</h1>
        </div>

        {/* Progress card */}
        <section className="bg-white rounded-2xl p-5 mb-5 shadow-lg">
          <h2 className="font-black text-tama-ink text-lg mb-3">Progress</h2>
          <div className="flex flex-col gap-2">
            {LESSONS.map(lesson => {
              const p = progress.find(x => x.lessonId === lesson.id);
              return (
                <div key={lesson.id} className="flex items-center gap-3">
                  <Emoji emoji={lesson.emoji} size={24} />
                  <span className="font-semibold text-tama-ink flex-1">{lesson.title}</span>
                  <span className="text-lg">
                    {p?.completed ? '⭐'.repeat(p.stars) : <span className="text-tama-ink/30 text-sm">not started</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </section>


        {/* P1 School readiness */}
        <section className="bg-white rounded-2xl p-5 mb-5 shadow-lg">
          <h2 className="font-black text-tama-ink text-lg mb-1">P1 School · 小学堂</h2>
          <p className="text-tama-ink/50 text-xs font-semibold mb-3">
            Singapore MOE Primary 1 readiness · 🔥 {p1Progress.dailyStreak}-day streak · 🪙 {pet.starCoins} Star Coins
          </p>
          <div className="flex flex-col gap-2">
            {p1ParentSummary(p1Progress, P1_CURRICULUM_DATA, todayKey()).map(row => (
              <div key={row.trackId} className="flex flex-col gap-1 border-b border-tama-ink/5 pb-2 last:border-b-0">
                <div className="flex items-center gap-2 text-sm">
                  <Emoji emoji={row.icon} size={22} />
                  <span className="font-semibold text-tama-ink flex-1 leading-tight">{row.title}</span>
                  <span className="text-tama-ink/40 text-xs font-bold">{row.plays}× played</span>
                  <span className="text-xs font-black text-tama-purple whitespace-nowrap">{row.stars} / 3 ⭐</span>
                  <span className="text-tama-ink/40 text-xs font-semibold w-[80px] text-right">{row.lastPlayed}</span>
                </div>
                {row.recentAccuracy !== null && (
                  <div className="pl-8 text-xs font-semibold text-tama-ink/60 leading-snug flex flex-col gap-0.5">
                    <span>
                      First-try accuracy (last {Math.min(row.plays, 5)} sessions): <b className="text-tama-ink">{row.recentAccuracy}%</b>
                      {row.wrongTapsPerQuestion !== null && row.wrongTapsPerQuestion >= 1 && (
                        <span className="text-rose-600"> · many wrong taps ({row.wrongTapsPerQuestion}/question): may be guessing</span>
                      )}
                    </span>
                    {row.weakTopics.length > 0 && <span>Needs practice: {row.weakTopics.slice(0, 3).join(', ')}</span>}
                    {row.challengeTopics.length > 0 && <span className="text-amber-700">🚀 Challenge level: {row.challengeTopics.join(', ')}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-tama-ink/35 text-xs font-semibold mt-3">
            Stars and coins count only answers right on the first try. Every session draws new questions, so
            replaying does not repeat answers. Science is not listed on purpose — MOE Primary Science begins in P3.
          </p>
        </section>

        {/* Tama Clay World & Free Games */}
        <section className="bg-white rounded-2xl p-5 mb-5 shadow-lg">
          <h2 className="font-black text-tama-ink text-lg mb-1">Tama Clay World &amp; Free Games</h2>
          <p className="text-tama-ink/50 text-xs font-semibold mb-3">
            {stageInfo.stage.emoji} {stageInfo.stage.name} (Lv.{stageInfo.stage.level} · {wardrobe.xp} XP) · 🪙 {pet.starCoins} Star Coins
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-sm mb-3">
            <div className="bg-tama-blue/10 rounded-xl p-3">
              <p className="text-tama-ink/55 text-xs font-bold">Accessories Unlocked</p>
              <p className="font-black text-tama-ink text-base">
                {wardrobe.unlockedAccessories.length} / {CLAY_ACCESSORIES.length}
              </p>
            </div>
            <div className="bg-tama-blue/10 rounded-xl p-3">
              <p className="text-tama-ink/55 text-xs font-bold">Daily Quests Today</p>
              <p className="font-black text-tama-ink text-base">
                {[wardrobe.dailyQuests.learn, wardrobe.dailyQuests.care, wardrobe.dailyQuests.play].filter(Boolean).length} / 3
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 text-sm border-t border-tama-ink/5 pt-3">
            <div className="flex items-center gap-2">
              <Emoji emoji="🐸" size={20} />
              <span className="font-semibold text-tama-ink flex-1">Tama Pad Hop</span>
              <span className="text-xs font-bold text-tama-ink/55">{wardrobe.gameStats.padHopPlays}× played</span>
              <span className="text-xs font-black text-emerald-700 w-20 text-right">{wardrobe.gameStats.padHopBest} best rows</span>
            </div>
            <div className="flex items-center gap-2">
              <Emoji emoji="⛷️" size={20} />
              <span className="font-semibold text-tama-ink flex-1">Clay Snow Slide</span>
              <span className="text-xs font-bold text-tama-ink/55">{wardrobe.gameStats.snowSlidePlays}× played</span>
              <span className="text-xs font-black text-sky-700 w-20 text-right">{wardrobe.gameStats.snowSlideBest} best pts</span>
            </div>
            <div className="flex items-center gap-2">
              <Emoji emoji="🎨" size={20} />
              <span className="font-semibold text-tama-ink flex-1">Clay Doodle Buddy</span>
              <span className="text-xs font-black text-orange-700 text-right">{wardrobe.gameStats.doodlesCreated} sculpted</span>
            </div>
          </div>
          <p className="text-tama-ink/40 text-xs font-semibold mt-3">
            All three clay games are 100% free with no paywalls. Game bonus Star Coins are capped at {DAILY_GAME_COIN_CAP}/day
            (today: {wardrobe.dailyGameCoins}/{DAILY_GAME_COIN_CAP}) so learning stays the main way to earn coins.
          </p>
        </section>

        {/* Math difficulty card */}
        <section className="bg-white rounded-2xl p-5 mb-5 shadow-lg">
          <h2 className="font-black text-tama-ink text-lg mb-1">Math Difficulty</h2>
          <p className="text-tama-ink/50 text-xs font-semibold mb-4">
            Tune the numbers to your child. Defaults are set for a 6-year-old. Changes apply on the next quiz.
          </p>
          <div className="flex flex-col gap-4">
            <OptionRow
              label="Addition" emoji="➕" hint="numbers up to"
              value={mathSettings.addMax} options={[5, 10, 20]}
              onChange={v => updateMath({ addMax: v })}
            />
            <OptionRow
              label="Subtraction" emoji="➖" hint="numbers up to"
              value={mathSettings.subMax} options={[5, 10, 20]}
              onChange={v => updateMath({ subMax: v })}
            />
            <OptionRow
              label="Multiplication" emoji="✖️" hint="times tables up to"
              value={mathSettings.mulMax} options={[3, 5, 9]}
              onChange={v => updateMath({ mulMax: v })}
            />
            <OptionRow
              label="Division" emoji="➗" hint="numbers up to"
              value={mathSettings.divMax} options={[3, 5, 9]}
              onChange={v => updateMath({ divMax: v })}
            />
            <OptionRow
              label="Questions" emoji="❓" hint="per quiz"
              value={mathSettings.count} options={[5, 8, 10]}
              onChange={v => updateMath({ count: v })}
            />
          </div>
          <button
            onClick={() => updateMath(DEFAULT_MATH_SETTINGS)}
            className="mt-4 text-tama-purple/70 text-xs font-bold"
          >
            Reset to defaults (ages ~6)
          </button>
        </section>

        {/* Add word card */}
        <section className="bg-white rounded-2xl p-5 shadow-lg">
          <h2 className="font-black text-tama-ink text-lg mb-4">Add a Word</h2>

          {/* Lesson selector */}
          <div className="flex gap-2 overflow-x-auto pb-1 mb-4 -mx-1 px-1">
            {LESSONS.map(l => (
              <button
                key={l.id}
                onClick={() => setActive(l.id)}
                className={`flex-none px-3 py-1.5 rounded-xl font-bold text-sm whitespace-nowrap transition-colors ${
                  activeLesson === l.id
                    ? 'bg-tama-purple text-white'
                    : 'bg-tama-blue/20 text-tama-ink'
                }`}
              >
                <Emoji emoji={l.emoji} size={16} className="mr-1" /> {l.title}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 mb-4">
            <input
              placeholder="Hanzi (e.g. 猫)"
              value={form.hanzi}
              onChange={e => setForm(f => ({ ...f, hanzi: e.target.value }))}
              className="border-2 border-tama-purple/30 rounded-xl px-4 py-2 text-2xl font-black text-tama-ink focus:outline-none focus:border-tama-purple"
            />
            <input
              placeholder="Pinyin (e.g. māo)"
              value={form.pinyin}
              onChange={e => setForm(f => ({ ...f, pinyin: e.target.value }))}
              className="border-2 border-tama-purple/30 rounded-xl px-4 py-2 font-semibold text-tama-ink focus:outline-none focus:border-tama-purple"
            />
            <input
              placeholder="English (e.g. cat)"
              value={form.english}
              onChange={e => setForm(f => ({ ...f, english: e.target.value }))}
              className="border-2 border-tama-purple/30 rounded-xl px-4 py-2 font-semibold text-tama-ink focus:outline-none focus:border-tama-purple"
            />
            <input
              placeholder="Emoji (optional, e.g. 🐱)"
              value={form.emoji}
              onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))}
              className="border-2 border-tama-purple/30 rounded-xl px-4 py-2 text-2xl focus:outline-none focus:border-tama-purple"
            />
            <button
              onClick={saveWord}
              className="bg-tama-pink text-white font-black py-3 rounded-xl shadow text-lg transition-transform active:scale-95"
            >
              {saved ? '✓ Saved!' : 'Add Word'}
            </button>
          </div>

          {/* Existing seed words */}
          <details className="mb-3">
            <summary className="text-sm font-bold text-tama-ink/50 cursor-pointer">
              Built-in words ({lessonSeeded.length})
            </summary>
            <div className="mt-2 flex flex-col gap-1">
              {lessonSeeded.map(v => (
                <div key={v.id} className="flex items-center gap-2 text-sm text-tama-ink/60">
                  <Emoji emoji={v.emoji} size={18} />
                  <span className="font-black text-tama-ink">{v.hanzi}</span>
                  <span>{v.pinyin}</span>
                  <span className="flex-1">{v.english}</span>
                </div>
              ))}
            </div>
          </details>

          {/* Custom words */}
          {lessonCustom.length > 0 && (
            <div>
              <p className="text-sm font-bold text-tama-ink/50 mb-2">
                Your additions ({lessonCustom.length})
              </p>
              {lessonCustom.map(v => (
                <div key={v.id} className="flex items-center gap-2 py-1">
                  <Emoji emoji={v.emoji} size={18} />
                  <span className="font-black text-tama-ink">{v.hanzi}</span>
                  <span className="text-tama-ink/60">{v.pinyin}</span>
                  <span className="text-tama-ink/40 flex-1">{v.english}</span>
                  <button
                    onClick={() => deleteWord(v.id)}
                    className="text-red-300 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
