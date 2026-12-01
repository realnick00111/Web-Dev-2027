'use client';

export interface SliderValues { alpha: number; epsDecay: number; mutationRate: number; population: number }
type SliderKey = keyof SliderValues;

const SLIDERS: Record<SliderKey, { label: string; min: number; max: number; step: number; help: string }> = {
  alpha: { label: 'Learning rate (α)', min: 0.05, max: 1, step: 0.05, help: 'How big each update to the Q-table is.' },
  epsDecay: { label: 'Exploration decay (ε ×)', min: 0.5, max: 0.99, step: 0.01, help: 'Each generation, exploring is multiplied by this.' },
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
  sliders: SliderKey[];
  values: SliderValues;
  onSlider: (k: SliderKey, v: number) => void;
  speed: number;
  onSpeed: (v: number) => void;
}

export default function Controls(p: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={p.onRun} disabled={p.busy} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          ▶ Run generation
        </button>
        <button onClick={p.onFast} disabled={p.busy} className="rounded-lg bg-slate-700 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
          ⏩ Fast-forward ×10
        </button>
        <button onClick={p.onReset} disabled={p.busy} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold hover:bg-slate-100 disabled:opacity-50">
          ↺ Reset
        </button>
        <span className="ml-auto rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm">
          Generation <b data-testid="gen-counter">{p.generation}</b>
          {p.cleared && <span className="ml-2 text-green-700">✓ cleared</span>}
        </span>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        Replay speed
        <input type="range" min={10} max={150} step={10} value={160 - p.speed} onChange={(e) => p.onSpeed(160 - Number(e.target.value))} />
      </label>
      {p.sliders.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {p.sliders.map((k) => {
            const s = SLIDERS[k];
            return (
              <label key={k} className="block rounded-lg border border-slate-200 bg-white p-2 text-sm">
                <span className="flex justify-between font-medium">
                  {s.label} <span className="font-mono">{p.values[k]}</span>
                </span>
                <input
                  type="range"
                  className="w-full"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={p.values[k]}
                  disabled={p.busy}
                  onChange={(e) => p.onSlider(k, Number(e.target.value))}
                />
                <span className="text-xs text-slate-500">{s.help}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
