import type { GameEvent, RewardRule } from './types';

/** Reward for one tick: sum of every rule whose event happened. */
export function rewardFor(events: GameEvent[], rules: RewardRule[]): number {
  let r = 0;
  for (const rule of rules) if (events.includes(rule.event)) r += rule.value;
  return r;
}
