// Headless check (Integration 1): train each level with no graphics and report
// how many generations it takes to clear. Run with: npm run test:sim
import { LEVELS } from '../levels';
import { createTrainer, DEFAULT_GA, DEFAULT_Q, type FitnessRule, type Level, type RewardRule, type TrainerConfig } from '../lib/sim/trainer';

const MAX_GENS = 100;

const Q_BLOCKS: Record<string, RewardRule[]> = {
  starter: [{ event: 'reachFlag', value: 100 }],
  good: [
    { event: 'reachFlag', value: 100 },
    { event: 'fellInPit', value: -50 },
    { event: 'closer', value: 1 },
    { event: 'farther', value: -1 },
  ],
};
const GA_BLOCKS: Record<string, FitnessRule[]> = {
  starter: [{ measure: 'reachedFlag', weight: 100 }],
  good: [
    { measure: 'reachedFlag', weight: 100 },
    { measure: 'distance', weight: 2 },
    { measure: 'fellInPit', weight: -10 },
  ],
};

function clearGen(level: Level, config: TrainerConfig): number | null {
  const t = createTrainer(level, config);
  for (let g = 0; g < MAX_GENS; g++) if (t.runGeneration().cleared) return t.generation;
  return null;
}

let failed = false;
for (const level of LEVELS) {
  const sets = level.method === 'q' ? Q_BLOCKS : GA_BLOCKS;
  for (const [name, rules] of Object.entries(sets)) {
    const config: TrainerConfig = level.method === 'q'
      ? { method: 'q', rules: rules as RewardRule[], ...DEFAULT_Q }
      : { method: 'ga', rules: rules as FitnessRule[], ...DEFAULT_GA };
    const a = clearGen(level, config);
    const b = clearGen(level, config);
    if (a !== b) { failed = true; console.log(`  NOT DETERMINISTIC: ${a} vs ${b}`); }
    console.log(`L${level.id} ${level.name.padEnd(24)} ${name.padEnd(8)} → ${a === null ? `not cleared in ${MAX_GENS}` : `cleared in ${a} generations`}`);
    if (name === 'good' && a === null) failed = true;
  }
}
process.exit(failed ? 1 : 0);
