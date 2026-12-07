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
  loading: () => <p className="p-4 text-sm text-muted">Loading the block editor...</p>,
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

  const plural = (n: number) => `${n} generation${n === 1 ? '' : 's'}`;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-pixel text-3xl font-bold">{level.name}</h1>
        <p className="text-muted">
          {isQ ? 'Q-learning' : 'Genetic algorithm'}.{' '}
          {best === null
            ? 'Not cleared yet.'
            : <>Your best is {plural(best)} <span className="text-star">{'★'.repeat(starsFor(level, best))}</span></>}
        </p>
        <button onClick={() => setShowLesson(true)} className="ml-auto text-[15px] font-bold text-jumper underline decoration-2 underline-offset-4 hover:text-jumper-dark">
          Read the lesson again
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <GameCanvas level={level} result={result} tickMs={speed} onDone={onReplayDone} />
          <p className="mt-2 text-sm text-muted">
            Each colored square is one character from this generation{isQ ? ' (some of their moves are random while they explore)' : ''}. Red ones fell in a pit.
            The <span className="font-bold text-flagrun">orange dashed line</span> is the test run with no randomness. If it reaches the flag, you&apos;ve cleared the level.
          </p>

          <div className="mt-4">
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
              <p className="mt-3 rounded-md bg-note px-3 py-2 text-sm">
                There are no {isQ ? 'reward' : 'fitness'} blocks, so the AI has nothing to aim for. Drag one in from the editor.
              </p>
            )}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="mb-2 text-lg font-bold">{isQ ? 'Reward' : 'Fitness'} per generation</h2>
              <div className="panel p-3"><RewardChart data={history} label={isQ ? 'Reward' : 'Fitness'} /></div>
            </div>
            {isQ ? (
              <div>
                <h2 className="mb-2 text-lg font-bold">What the AI has learned so far</h2>
                <QHeatmap level={level} table={qTable} />
              </div>
            ) : (
              <div className="text-[15px]">
                <h2 className="mb-2 text-lg font-bold">How this generation was made</h2>
                <ol className="list-decimal space-y-1 pl-5">
                  <li>Score every character with your fitness blocks.</li>
                  <li>Keep the top 4 unchanged (the elite).</li>
                  <li>Breed the rest from the top half: cut two parents&apos; move lists and join them.</li>
                  <li>Mutate: each move has a {Math.round(sliders.mutationRate * 100)}% chance to change.</li>
                </ol>
                <p className="mt-2 text-muted">There is no table here. Each character just plays a memorized list of moves.</p>
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div>
            <div className="mb-2 flex items-baseline">
              <h2 className="text-lg font-bold">Your {isQ ? 'reward' : 'fitness'} blocks</h2>
              <button
                onClick={() => setBlocksResetKey((k) => k + 1)}
                className="ml-auto text-sm text-muted underline underline-offset-2 hover:text-ink"
              >
                Start over
              </button>
            </div>
            <p className="mb-2 text-sm text-muted">Drag blocks from the strip at the top (it scrolls sideways) into the space below and change the numbers. Drop a block on the bin to delete it.</p>
            <div className="h-[380px] overflow-hidden rounded-lg border-2 border-ink/80 bg-white">
              <BlockEditor levelId={level.id} method={level.method} setup={setup} onChange={setRules} resetKey={blocksResetKey} />
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-bold">What the AI sees</h2>
            <pre className="whitespace-pre-wrap rounded-md bg-note px-3 py-2.5 font-mono text-[13px] leading-relaxed text-ink">
              {isQ
                ? ['reward = 0', ...(rules as RewardRule[]).map((r) => `if ${EVENT_LABELS[r.event]}: reward ${r.value < 0 ? `-= ${-r.value}` : `+= ${r.value}`}`)].join('\n')
                : ['fitness = 0', ...(rules as FitnessRule[]).map((r) => `fitness ${r.weight < 0 ? '-=' : '+='} ${MEASURE_LABELS[r.measure]} × ${Math.abs(r.weight)}`)].join('\n')}
            </pre>
          </div>
        </aside>
      </div>

      {showLesson && <LessonCard lesson={lesson} onClose={() => setShowLesson(false)} />}

      {showClear && clearedAt !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="clear-title" className="w-full max-w-sm overflow-hidden rounded-lg bg-white text-center shadow-2xl">
            <div className="border-b-[6px] border-grass bg-sky px-6 pb-4 pt-6">
              <p className="text-5xl leading-none text-star">{'★'.repeat(stars)}<span className="text-ink/15">{'★'.repeat(3 - stars)}</span></p>
            </div>
            <div className="px-6 pb-6 pt-4">
              <h2 id="clear-title" className="font-pixel text-2xl font-bold">Cleared in {plural(clearedAt)}!</h2>
              {newBest && <p className="mt-1 font-bold text-grass-dark">That&apos;s a new best.</p>}
              {level.par && (
                <p className="mt-2 text-sm text-muted">
                  You get 3 stars for {level.par.three} or fewer generations and 2 stars for {level.par.two} or fewer.
                </p>
              )}
              <div className="mt-5 flex flex-col gap-2">
                {nextLevel && <Link href={`/play/${nextLevel.id}`} className="btn-go">On to level {nextLevel.id}</Link>}
                <button onClick={reset} className={nextLevel ? 'btn-plain' : 'btn-go'}>Try for fewer generations</button>
                <button onClick={() => setShowClear(false)} className="mt-1 text-sm text-muted underline underline-offset-2 hover:text-ink">Keep watching</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
