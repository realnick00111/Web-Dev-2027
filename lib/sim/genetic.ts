import { distanceToFlag, startState } from './level';
import { step } from './physics';
import { createRng } from './rng';
import { ACTIONS, type CharState, type FitnessRule, type GAConfig, type GenerationResult, type Level, type Trainer } from './types';

export const ELITE = 4;

type Genome = number[]; // one action index per tick

interface Played { path: CharState[]; reachedFlag: boolean; fellInPit: boolean; stepsUsed: number; distance: number }

export function play(level: Level, genome: Genome): Played {
  let s = startState(level);
  const startDist = distanceToFlag(level, s);
  const path = [s];
  let reachedFlag = false;
  let fellInPit = false;
  let t = 0;
  for (; t < genome.length && !s.done; t++) {
    const { next, events } = step(level, s, ACTIONS[genome[t]]);
    s = next;
    path.push(s);
    if (events.includes('reachFlag')) reachedFlag = true;
    if (events.includes('fellInPit')) fellInPit = true;
  }
  return { path, reachedFlag, fellInPit, stepsUsed: t, distance: startDist - distanceToFlag(level, s) };
}

export function fitness(p: Played, rules: FitnessRule[]): number {
  let f = 0;
  for (const r of rules) {
    const m = r.measure === 'distance' ? p.distance
      : r.measure === 'reachedFlag' ? (p.reachedFlag ? 1 : 0)
      : r.measure === 'fellInPit' ? (p.fellInPit ? 1 : 0)
      : p.stepsUsed;
    f += m * r.weight;
  }
  return f;
}

export function createGATrainer(level: Level, initial: GAConfig): Trainer {
  let config = initial;
  let rng = createRng(level.seed);
  let population: Genome[] = [];
  let ranked: { genome: Genome; fit: number }[] = [];
  let generation = 0;

  const popSize = () => Math.max(ELITE + 2, config.population);
  const randomGenome = (): Genome => Array.from({ length: level.maxSteps }, () => rng.int(ACTIONS.length));

  function breed(): Genome[] {
    const next: Genome[] = ranked.slice(0, ELITE).map((r) => [...r.genome]); // elite, unchanged
    const parents = ranked.slice(0, Math.max(2, Math.ceil(ranked.length / 2))); // top half
    while (next.length < popSize()) {
      const a = parents[rng.int(parents.length)].genome;
      const b = parents[rng.int(parents.length)].genome;
      const cut = rng.int(a.length);
      const child = [...a.slice(0, cut), ...b.slice(cut)]; // single-point crossover
      for (let i = 0; i < child.length; i++) if (rng.next() < config.mutationRate) child[i] = rng.int(ACTIONS.length);
      next.push(child);
    }
    return next;
  }

  return {
    get generation() { return generation; },
    updateConfig(c) { if (c.method === 'ga') config = c; },
    reset() {
      rng = createRng(level.seed);
      population = [];
      ranked = [];
      generation = 0;
    },
    runGeneration(): GenerationResult {
      population = generation === 0 ? Array.from({ length: popSize() }, randomGenome) : breed();

      const played = population.map((g) => play(level, g));
      const scores = played.map((p) => fitness(p, config.rules));
      // Ties keep the earlier index, so elites stay on top deterministically.
      ranked = population
        .map((genome, i) => ({ genome, fit: scores[i], i }))
        .sort((x, y) => y.fit - x.fit || x.i - y.i);

      const maxLen = Math.max(...played.map((p) => p.path.length));
      const frames: CharState[][] = [];
      for (let t = 0; t < maxLen; t++) frames.push(played.map((p) => p.path[Math.min(t, p.path.length - 1)]));

      generation += 1;
      const best = play(level, ranked[0].genome); // test run: best genome so far, no randomness
      return {
        generation,
        frames,
        scores,
        avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
        bestScore: ranked[0].fit,
        testRun: best.path,
        cleared: best.reachedFlag,
      };
    },
  };
}
