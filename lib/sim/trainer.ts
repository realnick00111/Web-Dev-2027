import { createGATrainer } from './genetic';
import { createQTrainer } from './qlearning';
import type { Level, Trainer, TrainerConfig } from './types';

export const DEFAULT_Q = { alpha: 0.5, gamma: 0.95, epsDecay: 0.85 };
export const DEFAULT_GA = { mutationRate: 0.05, population: 20 };

/** The UI only ever calls this, then runGeneration(). It never needs to know which method runs. */
export function createTrainer(level: Level, config: TrainerConfig): Trainer {
  if (level.method !== config.method) throw new Error(`Level ${level.id} uses ${level.method}, got a ${config.method} config`);
  return config.method === 'q' ? createQTrainer(level, config) : createGATrainer(level, config);
}

export * from './types';
export * from './program';
