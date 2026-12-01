'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Controls, { type SliderValues } from './Controls';
import GameCanvas from './GameCanvas';
import LessonCard from './LessonCard';
import QHeatmap from './QHeatmap';
import RewardChart, { type ChartPoint } from './RewardChart';
import { LESSONS, SETUPS } from '@/content/lessons';
import { EVENT_LABELS } from '@/lib/blocks/rewardBlocks';
import { MEASURE_LABELS } from '@/lib/blocks/fitnessBlocks';
import { getBest, saveClear, starsFor } from '@/lib/progress';
import { createTrainer, DEFAULT_GA, DEFAULT_Q } from '@/lib/sim/trainer';
import type { FitnessRule, GenerationResult, Level, RewardRule, Trainer, TrainerConfig } from '@/lib/sim/types';
import { LEVELS } from '@/levels';

const BlockEditor = dynamic(() => import('./BlockEditor'), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-slate-500">Loading block editor…</p>,
});

const FAST_FORWARD = 10;

export default function Game({ level }: { level: Level }) {
  const setup = SETUPS[level.id];
  const lesson = LESSONS[level.id];
  const isQ = level.method === 'q';
  const nextLevel = LEVELS.find((l) => l.id === level.id + 1);

  const [rules, setRules] = useState<RewardRule[] | FitnessRule[]>([]);
  const [sliders, setSliders] = useState<SliderValues>({
    alpha: DEFAULT_Q.alpha,
    epsDecay: DEFAULT_Q.epsDecay,
    mutationRate: DEFAULT_GA.mutationRate,
    population: level.population,
  });
  const [speed, setSpeed] = useState(60);
  const [showLesson, setShowLesson] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [history, setHistory] = useState<ChartPoint[]>([]);
  const [qTable, setQTable] = useState<Record<string, number[]> | null>(null);
  const [clearedAt, setClearedAt] = useState<number | null>(null);
  const [showClear, setShowClear] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [blocksResetKey, setBlocksResetKey] = useState(0);
  const pendingClear = useRef(false);
  const trainerRef = useRef<Trainer | null>(null);

  useEffect(() => setBest(getBest(level.id)), [level.id]);

  const config: TrainerConfig = useMemo(
    () => isQ
      ? { method: 'q', rules: rules as RewardRule[], alpha: sliders.alpha, gamma: DEFAULT_Q.gamma, epsDecay: sliders.epsDecay }
      : { method: 'ga', rules: rules as FitnessRule[], mutationRate: sliders.mutationRate, population: sliders.population },
    [isQ, rules, sliders],
  );

  // Blocks and sliders can change between generations without losing what was learned.
  useEffect(() => { trainerRef.current?.updateConfig(config); }, [config]);

  const trainer = () => (trainerRef.current ??= createTrainer(level, config));

  const record = (r: GenerationResult) => ({ generation: r.generation, avg: r.avgScore, best: r.bestScore });

  const finish = (results: GenerationResult[]) => {
    const t = trainer();
    setHistory((h) => [...h, ...results.map(record)]);
    if (t.qTableSnapshot) setQTable(t.qTableSnapshot());
    const firstClear = clearedAt === null ? results.find((r) => r.cleared) : undefined;
    if (firstClear) {
      setClearedAt(firstClear.generation);
      setNewBest(saveClear(level.id, firstClear.generation));
      setBest(getBest(level.id));
      pendingClear.current = true;
    }
    setBusy(true);
    setResult(results[results.length - 1]);
  };

  const run = () => {
    if (busy) return;
    finish([trainer().runGeneration()]);
  };

  const fastForward = () => {
    if (busy) return;
    const t = trainer();
    const out: GenerationResult[] = [];
    for (let i = 0; i < FAST_FORWARD; i++) {
      const r = t.runGeneration();
      out.push(r);
      if (r.cleared && clearedAt === null) break; // stop on the first clear so the score is exact
    }
    finish(out);
  };

  const reset = () => {
    trainerRef.current?.reset();
    trainerRef.current = null;
    setResult(null);
    setHistory([]);
    setQTable(null);
    setClearedAt(null);
    setShowClear(false);
    setBusy(false);
    pendingClear.current = false;
  };

  const onReplayDone = useCallback(() => {
    setBusy(false);
    if (pendingClear.current) {
      pendingClear.current = false;
      setShowClear(true);
    }
  }, []);

  const onSlider = (k: keyof SliderValues, v: number) => setSliders((s) => ({ ...s, [k]: v }));

  const stars = starsFor(level, clearedAt);
  const noRules = rules.length === 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-4">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/" className="text-sm text-blue-700 hover:underline">← All levels</Link>
        <h1 className="text-2xl font-bold">{level.name}</h1>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold">
          {isQ ? 'Q-learning (reinforcement learning)' : 'Genetic algorithm'}
        </span>
        <span className="text-sm text-slate-600">
          Best: {best === null ? '—' : `${best} generation${best === 1 ? '' : 's'} ${'★'.repeat(starsFor(level, best))}`}
        </span>
        <div className="ml-auto flex gap-2">
          <button onClick={() => setShowLesson(true)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100">📘 Lesson</button>
          <Link href="/learn" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100">Glossary</Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-4">
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <GameCanvas level={level} result={result} tickMs={speed} onDone={onReplayDone} />
            <p className="mt-2 text-xs text-slate-500">
              Colored squares = this generation&apos;s characters{isQ ? ' (some moves are random while they explore)' : ''}. Red = fell in a pit.
              Orange dashed line = the test run with no randomness. If it reaches the flag, the level is cleared.
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <Controls
              generation={trainerRef.current?.generation ?? 0}
              busy={busy}
              cleared={clearedAt !== null}
              onRun={run}
              onFast={fastForward}
              onReset={reset}
              sliders={setup.sliders}
              values={sliders}
              onSlider={onSlider}
              speed={speed}
              onSpeed={setSpeed}
            />
            {noRules && (
              <p className="mt-2 rounded bg-amber-100 p-2 text-sm text-amber-900">
                There are no {isQ ? 'reward' : 'fitness'} blocks. Without them the AI has nothing to aim for.
              </p>
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white p-3 shadow-sm">
              <h2 className="mb-1 font-semibold">{isQ ? 'Reward' : 'Fitness'} per generation</h2>
              <RewardChart data={history} label={isQ ? 'Reward' : 'Fitness'} />
            </div>
            {isQ ? (
              <div className="rounded-xl bg-white p-3 shadow-sm">
                <h2 className="mb-1 font-semibold">What the AI has learned (Q-table)</h2>
                <QHeatmap level={level} table={qTable} />
              </div>
            ) : (
              <div className="rounded-xl bg-white p-3 shadow-sm text-sm text-slate-700">
                <h2 className="mb-1 font-semibold text-slate-900">How this generation was made</h2>
                <ol className="list-decimal space-y-1 pl-5">
                  <li>Score every character with your fitness blocks.</li>
                  <li>Keep the top 4 unchanged (the elite).</li>
                  <li>Breed the rest from the top half: cut two parents&apos; move lists and join them.</li>
                  <li>Mutate: each move has a {Math.round(sliders.mutationRate * 100)}% chance to change.</li>
                </ol>
                <p className="mt-2 text-slate-500">There is no table here. Each character just plays a memorized list of moves.</p>
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center">
              <h2 className="font-semibold">{isQ ? 'Reward blocks' : 'Fitness blocks'}</h2>
              <button
                onClick={() => setBlocksResetKey((k) => k + 1)}
                className="ml-auto text-xs text-blue-700 hover:underline"
              >
                Reset blocks
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500">Drag blocks from the top strip (scroll it sideways for more) into the space below. Change the numbers. Drag to the bin to delete.</p>
            <div className="h-[380px] overflow-hidden rounded-lg border border-slate-300">
              <BlockEditor levelId={level.id} method={level.method} setup={setup} onChange={setRules} resetKey={blocksResetKey} />
            </div>
          </div>
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <h2 className="mb-1 font-semibold">What the AI sees</h2>
            <pre className="whitespace-pre-wrap rounded bg-slate-900 p-2 font-mono text-xs text-green-300">
              {isQ
                ? ['reward = 0', ...(rules as RewardRule[]).map((r) => `if ${EVENT_LABELS[r.event]}: reward ${r.value < 0 ? `-= ${-r.value}` : `+= ${r.value}`}`)].join('\n')
                : ['fitness = 0', ...(rules as FitnessRule[]).map((r) => `fitness ${r.weight < 0 ? '-=' : '+='} ${MEASURE_LABELS[r.measure]} × ${Math.abs(r.weight)}`)].join('\n')}
            </pre>
          </div>
        </aside>
      </div>

      {showLesson && <LessonCard lesson={lesson} onClose={() => setShowLesson(false)} />}

      {showClear && clearedAt !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <p className="text-4xl text-amber-500">{'★'.repeat(stars)}<span className="text-slate-300">{'★'.repeat(3 - stars)}</span></p>
            <h2 className="mt-2 text-2xl font-bold">Cleared in {clearedAt} generation{clearedAt === 1 ? '' : 's'}!</h2>
            {newBest && <p className="mt-1 font-semibold text-green-700">New best!</p>}
            {level.par && <p className="mt-1 text-sm text-slate-500">3 stars: {level.par.three} or fewer · 2 stars: {level.par.two} or fewer</p>}
            <div className="mt-5 flex flex-col gap-2">
              {nextLevel && (
                <Link href={`/play/${nextLevel.id}`} className="rounded-lg bg-blue-600 py-2 font-semibold text-white hover:bg-blue-700">
                  Next level →
                </Link>
              )}
              <button onClick={reset} className="rounded-lg border border-slate-300 py-2 font-semibold hover:bg-slate-100">Try for fewer generations</button>
              <button onClick={() => setShowClear(false)} className="text-sm text-slate-600 hover:underline">Keep watching</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
