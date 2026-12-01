import type { FitnessRule, GameEvent, Measure, RewardRule } from '../sim/types';

/** Minimal shape of a Blockly block we need, so this file doesn't import Blockly. */
interface BlockLike {
  type: string;
  getFieldValue(name: string): unknown;
  isEnabled(): boolean;
}

export function toRewardRules(blocks: BlockLike[]): RewardRule[] {
  return blocks
    .filter((b) => b.type === 'reward_rule' && b.isEnabled())
    .map((b) => ({ event: b.getFieldValue('EVENT') as GameEvent, value: Number(b.getFieldValue('VALUE')) || 0 }));
}

export function toFitnessRules(blocks: BlockLike[]): FitnessRule[] {
  return blocks
    .filter((b) => b.type === 'fitness_rule' && b.isEnabled())
    .map((b) => ({ measure: b.getFieldValue('MEASURE') as Measure, weight: Number(b.getFieldValue('WEIGHT')) || 0 }));
}
