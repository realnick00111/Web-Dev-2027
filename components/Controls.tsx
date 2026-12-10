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
  onFullscreen?: () => void;
  fullscreen: boolean;
  sliders: SliderKey[];
  values: SliderValues;
  onSlider: (key: SliderKey, value: number) => void;
  speed: number;
  onSpeed: (value: number) => void;
}

export default function Controls(props: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={props.onRun} disabled={props.busy} className="btn-go">Run a generation</button>
        <button onClick={props.onFast} disabled={props.busy} className="btn-dark">Fast-forward 10</button>
        {props.busy && <button onClick={props.onSkip} className="btn-plain">Skip replay</button>}
        <button onClick={props.onReset} className="btn-plain">Reset</button>
        {props.onFullscreen && (
          <button onClick={props.onFullscreen} className="btn-plain">{props.fullscreen ? 'Exit full screen' : 'Full screen'}</button>
        )}
        <p className="ml-auto text-lg">
          Generation <b className="tabular-nums" data-testid="gen-counter">{props.generation}</b>
          {props.cleared && <span className="ml-3 rounded bg-grass px-2 py-0.5 text-sm font-bold text-white">Cleared</span>}
        </p>
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        Replay speed
        <span className="text-xs">slow</span>
        <input type="range" min={10} max={150} step={10} value={160 - props.speed} onChange={(event) => props.onSpeed(160 - Number(event.target.value))} />
        <span className="text-xs">fast</span>
      </label>
      {props.sliders.length > 0 && (
        <div className="grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
          {props.sliders.map((key) => {
            const slider = SLIDERS[key];
            return (
              <label key={key} className="block text-sm">
                <span className="flex justify-between font-bold">
                  {slider.label} <span className="tabular-nums">{props.values[key]}</span>
                </span>
                <input
                  type="range"
                  className="w-full"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={props.values[key]}
                  onChange={(event) => props.onSlider(key, Number(event.target.value))}
                />
                <span className="text-muted">{slider.help}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
