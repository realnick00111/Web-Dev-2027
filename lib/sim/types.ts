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
  par?: { three: number; two: number };
}

export interface CharState { x: number; y: number; jumpPhase: number; alive: boolean; done: boolean }

export interface GenerationResult {
  generation: number;
  frames: CharState[][]; // frames[tick][character]
  scores: number[];
  avgScore: number;
  bestScore: number;
  testRun: CharState[];
  cleared: boolean;
  overBudget?: boolean;
}

export interface QConfig {
  method: 'q';
  program: RewardProgram;
  alpha: number;
  gamma: number;
  epsDecay: number;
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
  updateConfig(config: TrainerConfig): void;
  readonly generation: number;
  qTableSnapshot?(): Record<string, number[]>;
}
