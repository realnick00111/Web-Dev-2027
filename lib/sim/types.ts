// Shared contracts (PLAN.md §5). No React, DOM, or Canvas in lib/sim.
import type { RewardProgram } from './program';

export type Action = 'left' | 'right' | 'jump' | 'wait';
export const ACTIONS: Action[] = ['left', 'right', 'jump', 'wait'];

export type GameEvent = 'reachFlag' | 'fellInPit' | 'step' | 'closer' | 'farther' | 'hitWall';

export type Measure = 'distance' | 'reachedFlag' | 'fellInPit' | 'stepsUsed';
export interface FitnessRule { measure: Measure; weight: number }

export interface Level {
  id: number;
  name: string;
  method: 'q' | 'ga';
  maxSteps: number;
  population: number;
  seed: number;
  rows: string[];
  /** Max generations for 3 / 2 stars (any clear gets 1). Set by playtesting. */
  par?: { three: number; two: number };
}

export interface CharState { x: number; y: number; jumpPhase: number; alive: boolean; done: boolean }

export interface GenerationResult {
  generation: number;
  frames: CharState[][]; // frames[tick][character], for the drawing code to replay
  scores: number[]; // total reward (Q) or fitness (GA) per character
  avgScore: number;
  bestScore: number;
  testRun: CharState[]; // path of the test run with no randomness
  cleared: boolean;
  /** True if the reward program ran out of steps on at least one move (Q-learning only). */
  overBudget?: boolean;
}

export interface QConfig {
  method: 'q';
  program: RewardProgram; // the player's reward blocks, run after every move
  alpha: number; // learning rate
  gamma: number; // discount
  epsDecay: number; // ε multiplier per generation
}

export interface GAConfig {
  method: 'ga';
  rules: FitnessRule[];
  mutationRate: number;
  population: number;
}

export type TrainerConfig = QConfig | GAConfig;

export interface Trainer {
  runGeneration(): GenerationResult;
  reset(): void;
  /** Change rules / settings between generations without losing progress. */
  updateConfig(config: TrainerConfig): void;
  readonly generation: number;
  qTableSnapshot?(): Record<string, number[]>; // Q-learning only, for the heatmap
}
