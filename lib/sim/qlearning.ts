import { startState } from './level';
import { step } from './physics';
import { runReward, type RunStats } from './program';
import { createRng, type Rng } from './rng';
import { ACTIONS, type CharState, type GenerationResult, type Level, type QConfig, type Trainer } from './types';

export const EPS_START = 1.0;
export const EPS_MIN = 0.02;

export const stateKey = (s: CharState) => `${s.x},${s.y},${s.jumpPhase}`;

function argmax(q: number[], rng?: Rng): number {
  let best = -Infinity;
  let picks: number[] = [];
  q.forEach((v, i) => {
    if (v > best) { best = v; picks = [i]; }
    else if (v === best) picks.push(i);
  });
  // Training breaks ties randomly; the test run takes the first best action so it has no randomness.
  return rng ? picks[rng.int(picks.length)] : picks[0];
}

export function createQTrainer(level: Level, initial: QConfig): Trainer {
  let config = initial;
  let rng = createRng(level.seed);
  let Q = new Map<string, number[]>();
  let generation = 0;

  const getQ = (k: string) => {
    let q = Q.get(k);
    if (!q) { q = [0, 0, 0, 0]; Q.set(k, q); }
    return q;
  };

  const epsilon = () => Math.max(EPS_MIN, EPS_START * Math.pow(config.epsDecay, generation));

  function testRun(): { path: CharState[]; cleared: boolean } {
    let s = startState(level);
    const path = [s];
    let cleared = false;
    for (let t = 0; t < level.maxSteps && !s.done; t++) {
      const q = Q.get(stateKey(s)) ?? [0, 0, 0, 0];
      const { next, events } = step(level, s, ACTIONS[argmax(q)]);
      s = next;
      path.push(s);
      if (events.includes('reachFlag')) cleared = true;
    }
    return { path, cleared };
  }

  return {
    get generation() { return generation; },
    updateConfig(c) { if (c.method === 'q') config = c; },
    reset() {
      rng = createRng(level.seed);
      Q = new Map();
      generation = 0;
    },
    qTableSnapshot() {
      return Object.fromEntries([...Q].map(([k, v]) => [k, [...v]]));
    },
    runGeneration(): GenerationResult {
      const eps = epsilon();
      const n = level.population;
      let states = Array.from({ length: n }, () => startState(level));
      const scores = new Array(n).fill(0);
      const frames: CharState[][] = [states];
      const stats: RunStats = { overBudget: false };

      for (let t = 0; t < level.maxSteps && states.some((s) => !s.done); t++) {
        states = states.map((s, i) => {
          if (s.done) return s;
          const q = getQ(stateKey(s));
          const a = rng.next() < eps ? rng.int(ACTIONS.length) : argmax(q, rng);
          const { next, events } = step(level, s, ACTIONS[a]);
          const r = runReward(config.program, { level, before: s, after: next, action: ACTIONS[a], events, step: t + 1 }, stats);
          scores[i] += r;
          const future = next.done ? 0 : Math.max(...getQ(stateKey(next)));
          // Q[s][a] += α * (reward + γ * max(Q[s']) - Q[s][a])   (one shared table, updated every tick)
          q[a] += config.alpha * (r + config.gamma * future - q[a]);
          return next;
        });
        frames.push(states);
      }

      generation += 1;
      const test = testRun();
      return {
        generation,
        frames,
        scores,
        avgScore: scores.reduce((a, b) => a + b, 0) / n,
        bestScore: Math.max(...scores),
        testRun: test.path,
        cleared: test.cleared,
        overBudget: stats.overBudget,
      };
    },
  };
}
