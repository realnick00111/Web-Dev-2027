import type { GameEvent } from '../sim/types';

export const EVENT_LABELS: Record<GameEvent, string> = {
  reachFlag: 'reaches flag',
  fellInPit: 'falls in pit',
  step: 'each step',
  closer: 'moves closer to flag',
  farther: 'moves away from flag',
  hitWall: 'hits wall',
};

/** WHEN [event] GIVE [number]  →  { event, value } */
export function rewardBlockDef(events: GameEvent[]) {
  return {
    type: 'reward_rule',
    message0: 'when %1 give %2',
    args0: [
      { type: 'field_dropdown', name: 'EVENT', options: events.map((e) => [EVENT_LABELS[e], e]) },
      { type: 'field_number', name: 'VALUE', value: 10 },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: 'Each time this happens to a character, add this number to its reward. Negative numbers are penalties.',
  };
}
