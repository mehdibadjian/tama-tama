'use client';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import type { P1ActivityTrack, P1QuestionItem, P1SessionResult, PetState } from '@/lib/p1-curriculum-types';
import {
  WRONG_COOLDOWN_MS,
  advanceRun,
  answerRun,
  answeredSoFar,
  buildSession,
  isRunDone,
  skipRun,
  startRun,
  summariseRun,
  topicLevel,
  type RunState,
} from '@/lib/p1-session';
import { P1_MAX_STARS } from '@/lib/p1-curriculum-logic';
import { applyP1Rewards } from '@/lib/pet-state';
import { doSyncP1Gamification } from '@/lib/gamification-store';
import { getP1Progress, recordPartialSession, type SeenQuestion } from '@/lib/p1-progress';
import { playP1Sequence, stopP1Audio, SLOW_RATE, type SpeechPart } from '@/hooks/useSpeech';
import { useP1Progress } from '@/hooks/useP1Stores';
import { playFanfare } from '@/lib/sfx';
import { Emoji } from '@/components/Emoji';
import { TamaCharacter, type TamaMood } from '@/components/TamaCharacter';
import { P1AudioButton } from '@/components/P1AudioButton';
import { P1ChoiceWidget } from '@/components/P1ChoiceWidget';
import { NumberBondWidget } from '@/components/P1NumberBondWidget';
import { P1CoinTrayWidget } from '@/components/P1CoinTrayWidget';
import { P1BagPackerWidget } from '@/components/P1BagPackerWidget';
import { P1LessonPlayer } from '@/components/P1LessonPlayer';
import { P1Visual } from '@/components/P1Visual';
import { P1SpeakWidget, speechRecognitionSupported } from '@/components/P1SpeakWidget';
import { P1WriteWidget } from '@/components/P1WriteWidget';

interface Props {
  track: P1ActivityTrack;
}

/** Questions in a single-topic practice. Mixed practice uses `track.sessionSize`. */
const TOPIC_SESSION_SIZE = 6;

const CHEERS = ['Correct! 🎉', 'Yes! Well done! ⭐', 'You got it! 🌟', 'Brilliant! 👏', 'Super! 💪'];
const NUDGES = ['Hmm, not quite. Let us think again! 🤔', 'Almost! Listen and look carefully. 👀', 'Try once more — take your time. 🐢'];

type Screen =
  | { name: 'menu' }
  | { name: 'lesson'; topic: string; thenPlay: boolean }
  | { name: 'play'; topic: string | null }
  | {
      name: 'result';
      topic: string | null;
      result: P1SessionResult;
      pet: PetState;
      coins: number;
      weakTopic: string | null;
      unlocked: string[];
    };

const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];

function answerText(q: P1QuestionItem): string {
  const { multipleChoice: mc, speak, writeHanzi } = q.payload;
  if (mc) return mc.options[mc.correctIndex];
  if (speak) return speak.text;
  if (writeHanzi) return writeHanzi.char;
  return '';
}

/** How a question is read aloud: an English lead-in first for Mandarin prompts. */
function promptParts(q: P1QuestionItem, rate?: number): SpeechPart[] {
  const lang = q.audioLang ?? 'en-SG';
  const parts: SpeechPart[] = [];
  if (q.audioIntro && lang === 'zh-CN') parts.push({ text: q.audioIntro, lang: 'en-SG', rate });
  parts.push({ text: q.audioPromptText ?? q.prompt, lang, rate: lang === 'zh-CN' ? rate ?? 0.75 : rate });
  return parts;
}

function answerLang(q: P1QuestionItem): 'en-SG' | 'zh-CN' {
  return q.payload.speak || q.payload.writeHanzi ? 'zh-CN' : q.audioLang ?? 'en-SG';
}

const noSubscribe = () => () => {};

/** What a session left part-way still counts for: the questions answered. */
function partialResult(
  run: RunState,
  questions: P1QuestionItem[],
  topic: string | null,
): { result: P1SessionResult; seen: SeenQuestion[] } {
  const answered = new Set(answeredSoFar(run));
  const byId = new Map(questions.map(q => [q.id, q] as const));
  const result: P1SessionResult = {
    at: Date.now(),
    topic,
    total: answered.size,
    firstTry: run.firstTryIds.length,
    wrongTaps: run.wrongTaps,
    stars: 0,
  };
  return {
    result,
    seen: [...answered].map(id => ({
      id,
      topic: byId.get(id)?.topic ?? '',
      firstTry: run.firstTryIds.includes(id),
    })),
  };
}

export function P1ActivityRunner({ track }: Props) {
  const router = useRouter();
  const progress = useP1Progress();
  const record = progress.completedActivityIds[track.id];

  const [screen, setScreen] = useState<Screen>({ name: 'menu' });
  const [session, setSession] = useState<P1QuestionItem[]>([]);
  const [run, setRun] = useState<RunState | null>(null);
  const [cooling, setCooling] = useState(false);
  const [mood, setMood] = useState<TamaMood>('idle');
  const [bubble, setBubble] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Server render shows every topic; the client then checks for a microphone API.
  const canListen = useSyncExternalStore(noSubscribe, speechRecognitionSupported, () => true);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  /** Leaving part-way still records what was answered, misses included. */
  function savePartial(current: RunState | null, questions: P1QuestionItem[], topic: string | null) {
    if (!current || isRunDone(current)) return;
    const { result, seen } = partialResult(current, questions, topic);
    recordPartialSession(track.id, result, seen);
  }

  // If the page closes or navigates away mid-session, save the attempt too.
  const live = useRef<{ run: RunState | null; session: P1QuestionItem[]; topic: string | null }>({
    run: null, session: [], topic: null,
  });
  useEffect(() => {
    live.current = { run, session, topic: screen.name === 'play' ? screen.topic : null };
  });
  useEffect(() => () => {
    clearTimers();
    stopP1Audio();
    savePartial(live.current.run, live.current.session, live.current.topic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const question = run?.queue[0];

  // Read each new question aloud.
  useEffect(() => {
    if (screen.name !== 'play' || !question) return;
    const t = setTimeout(() => playP1Sequence(promptParts(question)), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.appearance, screen.name]);

  // Greet on the menu.
  useEffect(() => {
    if (screen.name !== 'menu') return;
    const t = setTimeout(
      () => playP1Sequence(
        [{ text: `Hello! I am Teacher Tama. What shall we learn in ${track.title} today?`, lang: 'en-SG' }],
        { onStart: () => setMood('talking'), onEnd: () => setMood('idle') },
      ),
      400,
    );
    return () => clearTimeout(t);
  }, [screen.name, track.title]);

  function startPractice(topic: string | null) {
    clearTimers();
    const saved = getP1Progress().completedActivityIds[track.id];
    const fresh = buildSession(track, {
      topic,
      size: topic ? TOPIC_SESSION_SIZE : track.sessionSize,
      avoidIds: saved?.recentQuestionIds ?? [],
      levelFor: t => topicLevel(saved?.topicStats?.[t]),
      include: canRun,
    });
    if (fresh.length === 0) {
      setScreen({ name: 'menu' });
      return;
    }
    setSession(fresh);
    setRun(startRun(fresh));
    setCooling(false);
    setMood('idle');
    setBubble('');
    setScreen({ name: 'play', topic });
  }

  function canRun(q: P1QuestionItem): boolean {
    return canListen || !q.payload.speak;
  }

  function leaveSession() {
    clearTimers();
    stopP1Audio();
    if (screen.name === 'play') savePartial(run, session, screen.topic);
    setRun(null);
    setScreen({ name: 'menu' });
  }

  /** The device could not run this question (mic or stroke data failed). */
  function handleSkip() {
    if (!run || screen.name !== 'play') return;
    clearTimers();
    stopP1Audio();
    setCooling(false);
    const skipped = skipRun(run);
    if (isRunDone(skipped)) finish(skipped);
    else {
      setRun(skipped);
      setMood('idle');
      setBubble('');
    }
  }

  function chooseTopic(topic: string) {
    const practisedBefore = (record?.topicStats?.[topic]?.seen ?? 0) > 0;
    if (practisedBefore) startPractice(topic);
    else setScreen({ name: 'lesson', topic, thenPlay: true });
  }

  function handleResult(correct: boolean) {
    if (!run || !question || cooling) return;
    const next = answerRun(run, correct);
    setRun(next);

    if (correct) {
      setMood('cheer');
      setBubble(pick(CHEERS));
      return;
    }

    if (next.phase === 'revealed') {
      // Two misses: Teacher Tama shows and explains the answer.
      setMood('talking');
      const explanation = question.payload.multipleChoice?.explanation ?? '';
      setBubble(`Let me help you! ${explanation}`.trim());
      const parts: SpeechPart[] = [{ text: 'Let me help you. The answer is', lang: 'en-SG' }];
      const answer = answerText(question);
      if (answer) parts.push({ text: answer, lang: answerLang(question), rate: 0.7 });
      if (explanation && (question.audioLang ?? 'en-SG') === 'en-SG') parts.push({ text: explanation, lang: 'en-SG' });
      playP1Sequence(parts, { onEnd: () => setMood('idle') });
      return;
    }

    // First miss: a short, gentle pause so rapid tapping cannot brute-force
    // it, and Tama patiently reads the question again, slowly.
    setMood('thinking');
    const nudge = pick(NUDGES);
    setBubble(nudge);
    setCooling(true);
    later(() => setCooling(false), WRONG_COOLDOWN_MS);
    later(() => playP1Sequence([
      { text: 'Listen again.', lang: 'en-SG', rate: SLOW_RATE },
      ...promptParts(question, SLOW_RATE),
    ]), 600);
  }

  function next() {
    if (!run || screen.name !== 'play') return;
    const advanced = advanceRun(run);

    if (!isRunDone(advanced)) {
      setRun(advanced);
      setMood('idle');
      setBubble('');
      return;
    }
    finish(advanced);
  }

  // Session finished — reward on the tap itself, never in an effect.
  function finish(advanced: RunState) {
    if (screen.name !== 'play') return;
    clearTimers();
    const now = new Date();
    if (advanced.total === 0) {
      // Every question was skipped by the device: nothing to score.
      setRun(null);
      setScreen({ name: 'menu' });
      return;
    }
    const result = summariseRun(advanced, screen.topic, now.getTime());
    const played = session.filter(q => !advanced.skippedIds.includes(q.id));
    const seen: SeenQuestion[] = played.map(q => ({
      id: q.id,
      topic: q.topic,
      firstTry: advanced.firstTryIds.includes(q.id),
    }));
    const levelsBefore = new Map(track.topics.map(t => [t, topicLevel(record?.topicStats?.[t])]));
    const { pet, coinsEarned, progress: after } = applyP1Rewards(track.id, result, seen, now);
    doSyncP1Gamification(result.stars, now);
    const afterStats = after.completedActivityIds[track.id]?.topicStats;
    const unlocked = track.topics.filter(t => levelsBefore.get(t) === 1 && topicLevel(afterStats?.[t]) === 2);

    // The topic with the most misses this session, to offer a re-teach.
    const misses = new Map<string, number>();
    for (const q of played) {
      if (!advanced.firstTryIds.includes(q.id)) misses.set(q.topic, (misses.get(q.topic) ?? 0) + 1);
    }
    const weakTopic = [...misses.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    if (result.stars > 0) playFanfare();
    setRun(null);
    setScreen({ name: 'result', topic: screen.topic, result, pet, coins: coinsEarned, weakTopic, unlocked });
  }

  const topicRows = useMemo(
    () => track.topics
      .map(topic => {
        const stat = record?.topicStats?.[topic];
        return {
          topic,
          // Only questions this device can run (no speaking without a mic API).
          count: track.questions.filter(q => q.topic === topic && (canListen || !q.payload.speak)).length,
          stat,
          level: topicLevel(stat),
        };
      })
      .filter(row => row.count > 0),
    [track, record, canListen],
  );
  // Where to go next: the first topic, in syllabus order, that is new or not yet strong.
  const nextTopic = topicRows.find(r => {
    if (!r.stat || r.stat.seen === 0) return true;
    return r.level === 1 && r.stat.firstTry / r.stat.seen < 0.8;
  })?.topic ?? null;

  // ── Lesson ────────────────────────────────────────────────────────────────
  if (screen.name === 'lesson') {
    const lesson = track.lessons.find(l => l.topic === screen.topic) ?? {
      topic: screen.topic,
      steps: [{ say: `Let us practise ${screen.topic} together!` }],
    };
    return (
      <P1LessonPlayer
        key={screen.topic}
        lesson={lesson}
        accentColor={track.accentColor}
        onBack={() => setScreen({ name: 'menu' })}
        onDone={() => (screen.thenPlay ? startPractice(screen.topic) : setScreen({ name: 'menu' }))}
      />
    );
  }

  // ── Result ────────────────────────────────────────────────────────────────
  if (screen.name === 'result') {
    const { result, pet, coins, weakTopic, unlocked } = screen;
    const good = result.stars >= 2;
    return (
      <main className="min-h-screen bg-tama-blue flex flex-col items-center justify-center gap-4 p-8">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.6 }}>
          <TamaCharacter size={160} uniform teacher={!good} wave={good} mood={good ? 'cheer' : 'idle'} />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white text-tama-ink font-bold text-center rounded-2xl px-5 py-3 shadow-lg max-w-xs"
        >
          {pet.speech}
        </motion.p>

        <h2 className="text-3xl font-black text-white text-center">
          {result.stars === 3 ? 'Brilliant!' : result.stars === 2 ? 'Great work!' : result.stars === 1 ? 'Good try!' : 'Keep practising!'}
        </h2>

        <div className="flex gap-1">
          {Array.from({ length: P1_MAX_STARS }).map((_, i) => (
            <motion.span
              key={i}
              initial={{ scale: 0, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ delay: (i + 1) * 0.15, type: 'spring' }}
              className={i < result.stars ? '' : 'opacity-25 grayscale'}
            >
              <Emoji emoji="⭐" size={40} />
            </motion.span>
          ))}
        </div>

        <div className="bg-white/25 rounded-2xl px-5 py-3 text-white font-bold text-sm flex flex-col gap-1 items-center text-center">
          <p>{result.firstTry} / {result.total} right on the first try</p>
          <p>
            {coins > 0
              ? `🪙 +${coins} Star Coin${coins === 1 ? '' : 's'} (now ${pet.starCoins})`
              : result.stars > 0
                ? '🪙 Today\'s coins for this subject are already collected'
                : '🪙 Coins come from first-try answers — think before you tap!'}
          </p>
        </div>

        {unlocked.length > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.15, 1] }}
            transition={{ delay: 0.6 }}
            className="bg-amber-300 text-tama-ink rounded-2xl px-4 py-3 text-center font-black text-sm max-w-xs"
          >
            🚀 Challenge unlocked: {unlocked.join(', ')}! Tama will give you harder questions now.
          </motion.div>
        )}

        <div className="flex gap-3 mt-1 flex-wrap justify-center">
          {weakTopic && (
            <button
              onClick={() => setScreen({ name: 'lesson', topic: weakTopic, thenPlay: true })}
              className="bg-amber-300 text-tama-ink font-black px-5 py-3 rounded-2xl shadow text-base"
            >
              📖 Learn “{weakTopic}” with Tama
            </button>
          )}
          <button
            onClick={() => startPractice(screen.topic)}
            className="text-white font-black px-5 py-3 rounded-2xl shadow text-base"
            style={{ backgroundColor: track.accentColor }}
          >
            New questions ▶
          </button>
          <button
            onClick={() => setScreen({ name: 'menu' })}
            className="bg-white text-tama-ink font-black px-5 py-3 rounded-2xl shadow text-base"
          >
            Topics
          </button>
        </div>
      </main>
    );
  }

  // ── Menu ──────────────────────────────────────────────────────────────────
  if (screen.name === 'menu' || !run || !question) {
    return (
      <main className="min-h-screen bg-tama-blue p-6 pb-16">
        <div className="max-w-sm md:max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => { stopP1Audio(); router.push('/p1-school'); }}
              className="text-white text-2xl font-black w-10 h-10 flex items-center justify-center"
              aria-label="Back to school hub"
            >
              ←
            </button>
            <h1 className="text-xl font-black text-white flex-1 flex items-center gap-1.5">
              <Emoji emoji={track.icon} size={22} /> {track.title}
            </h1>
          </div>

          <div className="flex items-end gap-2 mb-4">
            <TamaCharacter size={100} uniform teacher mood={mood} className="flex-shrink-0" />
            <p className="bg-white text-tama-ink font-bold rounded-3xl rounded-bl-none px-4 py-3 shadow-lg text-sm mb-5">
              {nextTopic
                ? `Hello! Let us start with ${nextTopic} — the one with ▶ Next. I will teach you, then you practise! 🍎`
                : 'Wow, every topic is strong! Try a Mixed Challenge. 🍎'}
            </p>
          </div>

          <motion.button
            onClick={() => startPractice(null)}
            className="w-full text-white font-black py-4 rounded-3xl shadow-xl text-lg mb-4 flex items-center justify-center gap-2"
            style={{ backgroundColor: track.accentColor }}
            whileTap={{ scale: 0.95 }}
          >
            🎲 Mixed Challenge · {track.sessionSize} new questions
          </motion.button>

          <div className="grid md:grid-cols-2 gap-2">
            {topicRows.map(({ topic, count, stat, level }, i) => {
              const pct = stat && stat.seen > 0 ? Math.round((stat.firstTry / stat.seen) * 100) : null;
              const isNext = topic === nextTopic;
              return (
                <motion.div
                  key={topic}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`bg-white rounded-2xl shadow flex items-center gap-2 pr-2 ${isNext ? 'ring-4 ring-amber-300' : ''}`}
                >
                  <button onClick={() => chooseTopic(topic)} className="flex-1 text-left pl-3 pr-1 py-3 flex items-center gap-3 min-w-0">
                    <Emoji emoji={track.topicIcons?.[topic] ?? '⭐'} size={30} className="flex-shrink-0" />
                    <span className="min-w-0">
                    <p className="font-black text-tama-ink leading-tight">{topic}</p>
                    <p className="text-xs font-bold text-tama-ink/50">
                      {pct === null ? `New · ${count} questions` : `${pct}% first try · ${count} questions`}
                    </p>
                    </span>
                  </button>
                  {isNext && (
                    <span className="text-xs font-black px-2 py-1 rounded-full bg-amber-300 text-tama-ink">▶ Next</span>
                  )}
                  {level === 2 && (
                    <span className="text-xs font-black px-2 py-1 rounded-full bg-amber-300 text-tama-ink">🚀 Challenge</span>
                  )}
                  {pct !== null && level === 1 && !isNext && (
                    <span
                      className={`text-xs font-black px-2 py-1 rounded-full ${
                        pct >= 80 ? 'bg-emerald-100 text-emerald-700' : pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {pct >= 80 ? 'Strong' : pct >= 50 ? 'Growing' : 'Needs help'}
                    </span>
                  )}
                  <button
                    onClick={() => setScreen({ name: 'lesson', topic, thenPlay: false })}
                    className="bg-tama-purple/10 text-tama-purple rounded-xl px-2.5 py-2 text-sm font-black"
                    aria-label={`Learn ${topic} with Tama`}
                  >
                    📖
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  // ── Play ──────────────────────────────────────────────────────────────────
  const answered = run.appearance;
  const pct = (answered / (answered + run.queue.length)) * 100;
  const { numberBond, moneyCanteen, multipleChoice, bagPacker, speak, writeHanzi } = question.payload;
  const isComeBack = run.requeuedIds.includes(question.id);
  const visual = question.visual ?? (question.targetVisual && !moneyCanteen ? { kind: 'emoji' as const, emoji: question.targetVisual } : undefined);
  const widgetKey = `${question.id}-${run.appearance}`;

  return (
    <main className="h-dvh flex flex-col p-6 overflow-hidden" style={{ background: '#7DD3FC' }}>
      <div className="flex items-center gap-3 mb-3">
        <button
          onClick={leaveSession}
          className="text-white text-2xl font-black w-10 h-10 flex items-center justify-center"
          aria-label="Back to topics"
        >
          ←
        </button>
        <h1 className="text-base font-black text-white flex-1 flex items-center gap-1.5 leading-tight">
          <Emoji emoji={track.icon} size={20} /> {screen.topic ?? 'Mixed Challenge'}
        </h1>
        <div className="text-white font-bold text-sm">{answered + 1}/{answered + run.queue.length}</div>
      </div>

      <div className="h-3 bg-white/25 rounded-full mb-3">
        <motion.div
          className="h-3 rounded-full"
          style={{ backgroundColor: track.accentColor }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-4 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={widgetKey}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-white rounded-3xl shadow-2xl p-5 md:p-8 flex flex-col items-center gap-4 w-full max-w-2xl mx-auto md:my-auto"
          >
            {isComeBack && (
              <span className="bg-amber-100 text-amber-700 text-xs font-black px-3 py-1 rounded-full">
                🔁 Let us try this one again!
              </span>
            )}
            <span className="text-xs font-black uppercase tracking-wide text-tama-ink/40">
              {question.topic}{question.level === 2 ? ' · 🚀 Challenge' : ''}
            </span>
            <h2 className="text-xl md:text-2xl font-black text-tama-ink text-center leading-snug">{question.prompt}</h2>

            <P1AudioButton parts={promptParts(question)} slowParts={promptParts(question, SLOW_RATE)} />

            {visual && <P1Visual visual={visual} />}

            {numberBond && (
              <NumberBondWidget key={widgetKey} bond={numberBond} phase={run.phase} locked={cooling} onResult={handleResult} />
            )}
            {moneyCanteen && (
              <P1CoinTrayWidget
                key={widgetKey}
                order={moneyCanteen}
                visual={question.targetVisual}
                phase={run.phase}
                locked={cooling}
                onResult={handleResult}
              />
            )}
            {multipleChoice && (
              <P1ChoiceWidget
                key={widgetKey}
                choices={multipleChoice}
                activityType={question.type}
                phase={run.phase}
                locked={cooling}
                onResult={handleResult}
              />
            )}
            {bagPacker && (
              <P1BagPackerWidget key={widgetKey} bag={bagPacker} phase={run.phase} locked={cooling} onResult={handleResult} />
            )}
            {speak && (
              <P1SpeakWidget key={widgetKey} speak={speak} phase={run.phase} locked={cooling} onResult={handleResult} onSkip={handleSkip} />
            )}
            {writeHanzi && (
              <P1WriteWidget key={widgetKey} write={writeHanzi} phase={run.phase} locked={cooling} onResult={handleResult} onSkip={handleSkip} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-end gap-2 max-w-sm md:max-w-2xl mx-auto w-full flex-shrink-0">
        <TamaCharacter key={`${mood}-${run.wrongTaps}-${run.phase}`} size={88} uniform teacher mood={mood} className="flex-shrink-0" />
        <div className="flex-1 flex flex-col gap-2">
          {bubble && (
            <motion.p
              key={bubble}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white text-tama-ink font-bold rounded-2xl rounded-bl-none px-3 py-2 shadow text-base leading-snug"
            >
              {bubble}
            </motion.p>
          )}
          {run.phase !== 'answering' && (
            <motion.button
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={next}
              className="w-full bg-tama-pink text-white font-black py-4 rounded-2xl shadow-2xl text-xl"
              whileTap={{ scale: 0.94 }}
            >
              {run.queue.length === 1 && run.phase === 'solved' ? 'Finish! 🎉' : run.phase === 'revealed' ? 'Got it! →' : 'Next →'}
            </motion.button>
          )}
        </div>
      </div>
    </main>
  );
}
