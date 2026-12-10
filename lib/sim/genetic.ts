import { distanceToFlag, startState } from './level';
import { step } from './physics';
import { createRng } from './rng';
import { ACTIONS, type CharState, type FitnessRule, type GAConfig, type GenerationResult, type Level, type Trainer } from './types';

export const ELITE = 4;

type Genome = number[]; // one action per tick

interface Played { path: CharState[]; reachedFlag: boolean; fellInPit: boolean; stepsUsed: number; distance: number }

export function play(level: Level, genome: Genome): Played {
  let state = startState(level);
  const startDistance = distanceToFlag(level, state);
  const path = [state];
  let reachedFlag = false;
  let fellInPit = false;
  let tick = 0;
  for (; tick < genome.length && !state.done; tick++) {
    const { next, events } = step(level, state, ACTIONS[genome[tick]]);
    state = next;
    path.push(state);
    if (events.includes('reachFlag')) reachedFlag = true;
    if (events.includes('fellInPit')) fellInPit = true;
  }
  return { path, reachedFlag, fellInPit, stepsUsed: tick, distance: startDistance - distanceToFlag(level, state) };
}

export function fitness(played: Played, rules: FitnessRule[]): number {
  let total = 0;
  for (const rule of rules) {
    const value = rule.measure === 'distance' ? played.distance
      : rule.measure === 'reachedFlag' ? (played.reachedFlag ? 1 : 0)
      : rule.measure === 'fellInPit' ? (played.fellInPit ? 1 : 0)
      : played.stepsUsed;
    total += value * rule.weight;
  }
  return total;
}

export function createGATrainer(level: Level, initial: GAConfig): Trainer {
  let config = initial;
  let rng = createRng(level.seed);
  let population: Genome[] = [];
  let ranked: { genome: Genome; fit: number }[] = [];
  let generation = 0;

  const populationSize = () => Math.max(ELITE + 2, config.population);
  const randomGenome = (): Genome => Array.from({ length: level.maxSteps }, () => rng.int(ACTIONS.length));

  function breed(): Genome[] {
    const children: Genome[] = ranked.slice(0, ELITE).map((entry) => [...entry.genome]);
    const parents = ranked.slice(0, Math.max(2, Math.ceil(ranked.length / 2)));
    while (children.length < populationSize()) {
      const mother = parents[rng.int(parents.length)].genome;
      const father = parents[rng.int(parents.length)].genome;
      const cut = rng.int(mother.length);
      const child = [...mother.slice(0, cut), ...father.slice(cut)];
      for (let tick = 0; tick < child.length; tick++) if (rng.next() < config.mutationRate) child[tick] = rng.int(ACTIONS.length);
      children.push(child);
    }
    return children;
  }

  return {
    get generation() { return generation; },
    updateConfig(newConfig) { if (newConfig.method === 'ga') config = newConfig; },
    reset() {
      rng = createRng(level.seed);
      population = [];
      ranked = [];
      generation = 0;
    },
    runGeneration(): GenerationResult {
      population = generation === 0 ? Array.from({ length: populationSize() }, randomGenome) : breed();

      const played = population.map((genome) => play(level, genome));
      const scores = played.map((run) => fitness(run, config.rules));
      // Ties keep the earlier one, so the elite stay on top the same way every time.
      ranked = population
        .map((genome, index) => ({ genome, fit: scores[index], index }))
        .sort((first, second) => second.fit - first.fit || first.index - second.index);

      const longest = Math.max(...played.map((run) => run.path.length));
      const frames: CharState[][] = [];
      for (let tick = 0; tick < longest; tick++) frames.push(played.map((run) => run.path[Math.min(tick, run.path.length - 1)]));

      generation += 1;
      const best = play(level, ranked[0].genome);
      return {
        generation,
        frames,
        scores,
        avgScore: scores.reduce((sum, score) => sum + score, 0) / scores.length,
        bestScore: ranked[0].fit,
        testRun: best.path,
        cleared: best.reachedFlag,
      };
    },
  };
}
