'use client';

export interface SliderValues { alpha: number; epsDecay: number; mutationRate: number; population: number }
type SliderKey = keyof SliderValues;

const SLIDERS: Record<SliderKey, { label: string; min: number; max: number; step: number; help: string }> = {
  alpha: { label: 'Learning rate (α)', min: 0.05, max: 1, step: 0.05, help: 'How big each update to the Q-table is.' },
  epsDecay: { label: 'Exploration decay (ε)', min: 0.5, max: 0.99, step: 0.01, help: 'Each generation, exploring is multiplied by this.' },
  mutationRate: { label: 'Mutation rate', min: 0, max: 0.3, step: 0.01, help: 'Chance each move in a child changes at random.' },
  population: { label: 'Population size', min: 6, max: 60, step: 2, help: 'Characters per generation.' },
};

interface Props {
  generation: number;
  busy: boolean;
  cleared: boolean;
  onRun: () => void;
  onFast: () => void;
  onReset: () => void;
  onSkip: () => void;
  /** Missing when the browser can't show the level in full screen. */
  onFullscreen?: () => void;
  fullscreen: boolean;
  sliders: SliderKey[];
  values: SliderValues;
  onSlider: (k: SliderKey, v: number) => void;
  speed: number;
  onSpeed: (v: number) => void;
}

export default function Controls(p: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={p.onRun} disabled={p.busy} className="btn-go">Run a generation</button>
        <button onClick={p.onFast} disabled={p.busy} className="btn-dark">Fast-forward 10</button>
        {p.busy && <button onClick={p.onSkip} className="btn-plain">Skip replay</button>}
        <button onClick={p.onReset} className="btn-plain">Reset</button>
        {p.onFullscreen && (
          <button onClick={p.onFullscreen} className="btn-plain">{p.fullscreen ? 'Exit full screen' : 'Full screen'}</button>
        )}
        <p className="ml-auto text-lg">
          Generation <b className="tabular-nums" data-testid="gen-counter">{p.generation}</b>
          {p.cleared && <span className="ml-3 rounded bg-grass px-2 py-0.5 text-sm font-bold text-white">Cleared</span>}
        </p>
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        Replay speed
        <span className="text-xs">slow</span>
        <input type="range" min={10} max={150} step={10} value={160 - p.speed} onChange={(e) => p.onSpeed(160 - Number(e.target.value))} />
        <span className="text-xs">fast</span>
      </label>
      {p.sliders.length > 0 && (
        <div className="grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
          {p.sliders.map((k) => {
            const s = SLIDERS[k];
            return (
              <label key={k} className="block text-sm">
                <span className="flex justify-between font-bold">
                  {s.label} <span className="tabular-nums">{p.values[k]}</span>
                </span>
                <input
                  type="range"
                  className="w-full"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={p.values[k]}
                  onChange={(e) => p.onSlider(k, Number(e.target.value))}
                />
                <span className="text-muted">{s.help}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
