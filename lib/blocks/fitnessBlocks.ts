import type { Measure } from '../sim/types';

export const MEASURE_LABELS: Record<Measure, string> = {
  distance: 'distance traveled toward flag',
  reachedFlag: 'reached flag (1/0)',
  fellInPit: 'fell in pit (1/0)',
  stepsUsed: 'steps used',
};

/** FITNESS += [measure] × [number]  →  { measure, weight } */
export function fitnessBlockDef(measures: Measure[]) {
  return {
    type: 'fitness_rule',
    message0: 'fitness += %1 × %2',
    args0: [
      { type: 'field_dropdown', name: 'MEASURE', options: measures.map((m) => [MEASURE_LABELS[m], m]) },
      { type: 'field_number', name: 'WEIGHT', value: 1 },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
    tooltip: 'At the end of a run, multiply this measure by the number and add it to the character\'s fitness.',
  };
}
