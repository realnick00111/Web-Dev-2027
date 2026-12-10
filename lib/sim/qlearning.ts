import { startState } from './level';
import { step } from './physics';
import { runReward, type RunStats } from './program';
import { createRng, type Rng } from './rng';
import { ACTIONS, type CharState, type GenerationResult, type Level, type QConfig, type Trainer } from './types';

export const EXPLORE_START = 1.0;
export const EXPLORE_MIN = 0.02;

export const stateKey = (state: CharState) => `${state.x},${state.y},${state.jumpPhase}`;

// Training breaks ties at random. The test run always takes the first best move, so it has no randomness.
function bestAction(scores: number[], rng?: Rng): number {
  let best = -Infinity;
  let ties: number[] = [];
  scores.forEach((score, action) => {
    if (score > best) { best = score; ties = [action]; }
    else if (score === best) ties.push(action);
  });
  return rng ? ties[rng.int(ties.length)] : ties[0];
}

export function createQTrainer(level: Level, initial: QConfig): Trainer {
  let config = initial;
  let rng = createRng(level.seed);
  let table = new Map<string, number[]>();
  let generation = 0;

  const scoresFor = (key: string) => {
    let scores = table.get(key);
    if (!scores) { scores = [0, 0, 0, 0]; table.set(key, scores); }
    return scores;
  };

  const exploreChance = () => Math.max(EXPLORE_MIN, EXPLORE_START * Math.pow(config.epsDecay, generation));

  function testRun(): { path: CharState[]; cleared: boolean } {
    let state = startState(level);
    const path = [state];
    let cleared = false;
    for (let tick = 0; tick < level.maxSteps && !state.done; tick++) {
      const scores = table.get(stateKey(state)) ?? [0, 0, 0, 0];
      const { next, events } = step(level, state, ACTIONS[bestAction(scores)]);
      state = next;
      path.push(state);
      if (events.includes('reachFlag')) cleared = true;
    }
    return { path, cleared };
  }

  return {
    get generation() { return generation; },
    updateConfig(newConfig) { if (newConfig.method === 'q') config = newConfig; },
    reset() {
      rng = createRng(level.seed);
      table = new Map();
      generation = 0;
    },
    qTableSnapshot() {
      return Object.fromEntries([...table].map(([key, scores]) => [key, [...scores]]));
    },
    runGeneration(): GenerationResult {
      const explore = exploreChance();
      const count = level.population;
      let states = Array.from({ length: count }, () => startState(level));
      const totals = new Array(count).fill(0);
      const frames: CharState[][] = [states];
      const stats: RunStats = { overBudget: false };

      for (let tick = 0; tick < level.maxSteps && states.some((state) => !state.done); tick++) {
        states = states.map((state, character) => {
          if (state.done) return state;
          const scores = scoresFor(stateKey(state));
          const action = rng.next() < explore ? rng.int(ACTIONS.length) : bestAction(scores, rng);
          const { next, events } = step(level, state, ACTIONS[action]);
          const reward = runReward(config.program, { level, before: state, after: next, action: ACTIONS[action], events, step: tick + 1 }, stats);
          totals[character] += reward;
          const future = next.done ? 0 : Math.max(...scoresFor(stateKey(next)));
          scores[action] += config.alpha * (reward + config.gamma * future - scores[action]);
          return next;
        });
        frames.push(states);
      }

      generation += 1;
      const test = testRun();
      return {
        generation,
        frames,
        scores: totals,
        avgScore: totals.reduce((sum, total) => sum + total, 0) / count,
        bestScore: Math.max(...totals),
        testRun: test.path,
        cleared: test.cleared,
        overBudget: stats.overBudget,
      };
    },
  };
}
