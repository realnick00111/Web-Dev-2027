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
import { firstVisit, getBest, PROGRESS_EVENT, saveClear, starsFor, type ProgressDetail } from '@/lib/progress';
import { MAX_OPS, programText, type RewardProgram } from '@/lib/sim/program';
import { createTrainer, DEFAULT_GA, DEFAULT_Q } from '@/lib/sim/trainer';
import type { GenerationResult, Level, Trainer, TrainerConfig } from '@/lib/sim/types';
import { LEVELS } from '@/levels';
import { useDialog } from './useDialog';

const BlockEditor = dynamic(() => import('./BlockEditor'), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-muted">Loading the block editor...</p>,
});

const FAST_FORWARD = 10;

export default function Game({ level }: { level: Level }) {
  const setup = SETUPS[level.id];
  const lesson = LESSONS[level.id];
  const nextLevel = LEVELS.find((l) => l.id === level.id + 1);

  const [program, setProgram] = useState<RewardProgram>([]);
  const [sliders, setSliders] = useState<SliderValues>({
    alpha: DEFAULT_Q.alpha,
    epsDecay: DEFAULT_Q.epsDecay,
    mutationRate: DEFAULT_GA.mutationRate,
    population: level.population,
  });
  const [speed, setSpeed] = useState(60);
  const [showLesson, setShowLesson] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [history, setHistory] = useState<ChartPoint[]>([]);
  const [qTable, setQTable] = useState<Record<string, number[]> | null>(null);
  const [clearedAt, setClearedAt] = useState<number | null>(null);
  const [showClear, setShowClear] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [blocksResetKey, setBlocksResetKey] = useState(0);
  const [overBudget, setOverBudget] = useState(false);
  const [skipKey, setSkipKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const pendingClear = useRef(false);
  const trainerRef = useRef<Trainer | null>(null);

  useEffect(() => {
    setBest(getBest(level.id));
    if (firstVisit(level.id)) setShowLesson(true); // the lesson opens by itself only the first time
  }, [level.id]);

  // Full screen shows the level, the caption and the controls. Esc or the button leaves it.
  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled && stageRef.current?.requestFullscreen));
    const onChange = () => setFullscreen(document.fullscreenElement !== null && document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement && document.fullscreenElement === stageRef.current) void document.exitFullscreen();
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen().catch(() => { /* the browser said no: stay as we are */ });
  };

  // Keep the best score in step with the level tabs, and reset the blocks when all progress is cleared.
  useEffect(() => {
    const onProgress = (e: Event) => {
      setBest(getBest(level.id));
      if ((e as CustomEvent<ProgressDetail>).detail?.cleared) setBlocksResetKey((k) => k + 1);
    };
    window.addEventListener(PROGRESS_EVENT, onProgress);
    return () => window.removeEventListener(PROGRESS_EVENT, onProgress);
  }, [level.id]);

  const config: TrainerConfig = useMemo(
    () => ({ method: 'q', program, alpha: sliders.alpha, gamma: DEFAULT_Q.gamma, epsDecay: sliders.epsDecay }),
    [program, sliders],
  );

  // Blocks and sliders can change between generations without losing what was learned.
  useEffect(() => { trainerRef.current?.updateConfig(config); }, [config]);

  const trainer = () => (trainerRef.current ??= createTrainer(level, config));

  const record = (r: GenerationResult) => ({ generation: r.generation, avg: r.avgScore, best: r.bestScore });

  const finish = (results: GenerationResult[]) => {
    const t = trainer();
    setHistory((h) => [...h, ...results.map(record)]);
    setOverBudget(results.some((r) => r.overBudget));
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
    setOverBudget(false);
    pendingClear.current = false;
  };

  const onReplayDone = useCallback(() => {
    setBusy(false);
    if (pendingClear.current) {
      pendingClear.current = false;
      // The "cleared" popup lives outside the full-screen area, so leave full screen to show it.
      if (document.fullscreenElement) void document.exitFullscreen();
      setShowClear(true);
    }
  }, []);

  const onSlider = (k: keyof SliderValues, v: number) => setSliders((s) => ({ ...s, [k]: v }));

  const stars = starsFor(level, clearedAt);
  const noRules = program.length === 0;

  const plural = (n: number) => `${n} generation${n === 1 ? '' : 's'}`;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-pixel text-3xl font-bold">{level.name}</h1>
        <p className="text-muted">
          Q-learning.{' '}
          {best === null
            ? 'Not cleared yet.'
            : <>Your best is {plural(best)} <span className="text-star">{'★'.repeat(starsFor(level, best))}</span></>}
        </p>
        <button onClick={() => setShowLesson(true)} className="ml-auto text-[15px] font-bold text-jumper underline decoration-2 underline-offset-4 hover:text-jumper-dark">
          Read the lesson again
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section
          ref={stageRef}
          className={fullscreen ? 'flex h-screen w-screen flex-col gap-3 overflow-auto bg-paper px-6 py-5' : undefined}
        >
          {fullscreen && <h2 className="font-pixel text-2xl font-bold">{level.name}</h2>}
          {/* In full screen the level grows as big as fits, keeping its shape. */}
          <div
            className={fullscreen ? 'flex min-h-0 flex-1 items-center justify-center' : undefined}
            style={fullscreen ? { containerType: 'size' } : undefined}
          >
            <div style={fullscreen ? { width: `min(100cqw, calc(100cqh * ${level.rows[0].length} / ${level.rows.length}))` } : undefined}>
              <GameCanvas level={level} result={result} tickMs={speed} skip={skipKey} onDone={onReplayDone} />
            </div>
          </div>
          <p className={`${fullscreen ? '' : 'mt-2 '}text-sm text-muted`}>
            Each colored square is one character from this generation (some of their moves are random while they explore). Red ones fell in a pit.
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
              onSkip={() => setSkipKey((k) => k + 1)}
              onFullscreen={canFullscreen ? toggleFullscreen : undefined}
              fullscreen={fullscreen}
              sliders={setup.sliders}
              values={sliders}
              onSlider={onSlider}
              speed={speed}
              onSpeed={setSpeed}
            />
          </div>
        </section>

        <aside className="space-y-6">
          <div>
            <h2 className="mb-2 text-lg font-bold">Reward per generation</h2>
            <div className="panel p-3"><RewardChart data={history} label="Reward" /></div>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-bold">What the AI has learned so far</h2>
            <QHeatmap level={level} table={qTable} />
          </div>
        </aside>
      </div>

      <section className="mt-10">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-4">
          <h2 className="text-xl font-bold">Your reward program</h2>
          <p className="text-sm text-muted">Runs after every move. Reward starts at 0 and your blocks decide what the move earned.</p>
          <button
            onClick={() => setBlocksResetKey((k) => k + 1)}
            className="ml-auto text-sm text-muted underline underline-offset-2 hover:text-ink"
          >
            Start over
          </button>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <div className="h-[520px] overflow-hidden rounded-lg border-2 border-ink/80 bg-white">
              <BlockEditor levelId={level.id} setup={setup} onChange={setProgram} resetKey={blocksResetKey} />
            </div>
          </div>
          <div>
            <h3 className="mb-2 font-bold">What the AI sees</h3>
            <pre className="overflow-x-auto rounded-md bg-note px-3 py-2.5 font-mono text-[13px] leading-relaxed text-ink">{programText(program)}</pre>
            {noRules && (
              <p className="mt-3 rounded-md border border-line bg-white px-3 py-2 text-sm">
                Your program doesn&apos;t change the reward yet, so the AI has nothing to aim for.
              </p>
            )}
            {overBudget && (
              <p className="mt-3 rounded-md border border-line bg-white px-3 py-2 text-sm">
                On some moves your program ran more than {MAX_OPS.toLocaleString('en-US')} steps, so it stopped early and the blocks after that point
                didn&apos;t run. Try smaller loops.
              </p>
            )}
          </div>
        </div>
      </section>

      {showLesson && <LessonCard lesson={lesson} onClose={() => setShowLesson(false)} />}

      {showClear && clearedAt !== null && (
        <ClearDialog
          generations={clearedAt}
          stars={stars}
          newBest={newBest}
          par={level.par}
          nextLevelId={nextLevel?.id}
          onRetry={reset}
          onClose={() => setShowClear(false)}
        />
      )}
    </main>
  );
}

interface ClearProps {
  generations: number;
  stars: number;
  newBest: boolean;
  par?: Level['par'];
  nextLevelId?: number;
  onRetry: () => void;
  onClose: () => void;
}

function ClearDialog({ generations, stars, newBest, par, nextLevelId, onRetry, onClose }: ClearProps) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="clear-title" className="w-full max-w-sm overflow-hidden rounded-lg bg-white text-center shadow-2xl">
        <div className="border-b-[6px] border-grass bg-sky px-6 pb-4 pt-6">
          <p className="text-5xl leading-none text-star" role="img" aria-label={`${stars} of 3 stars`}>
            {'★'.repeat(stars)}<span className="text-ink/15">{'★'.repeat(3 - stars)}</span>
          </p>
        </div>
        <div className="px-6 pb-6 pt-4">
          <h2 id="clear-title" className="font-pixel text-2xl font-bold">Cleared in {generations} generation{generations === 1 ? '' : 's'}!</h2>
          {newBest && <p className="mt-1 font-bold text-grass-dark">That&apos;s a new best.</p>}
          {par && (
            <p className="mt-2 text-sm text-muted">
              You get 3 stars for {par.three} or fewer generations and 2 stars for {par.two} or fewer.
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2">
            {nextLevelId && <Link href={`/play/${nextLevelId}`} className="btn-go" data-autofocus>On to level {nextLevelId}</Link>}
            <button onClick={onRetry} className={nextLevelId ? 'btn-plain' : 'btn-go'} data-autofocus={nextLevelId ? undefined : true}>Try for fewer generations</button>
            <button onClick={onClose} className="mt-1 text-sm text-muted underline underline-offset-2 hover:text-ink">Keep watching</button>
          </div>
        </div>
      </div>
    </div>
  );
}
