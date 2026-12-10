import type { Check, Comparison, Expr, MathOperator, Operation, Reading, RewardProgram, Stmt, Thing } from '../sim/program';
import type { Action } from '../sim/types';

export const REWARD_HUE = 25;
export const SENSOR_HUE = 165;

export const CHECK_LABELS: Record<Check, string> = {
  reachFlag: 'reached the flag',
  fellInPit: 'fell in a pit',
  hitWall: 'bumped into a wall',
  closer: 'moved closer to the flag',
  farther: 'moved away from the flag',
  onGround: 'is standing on the ground',
};
export const READING_LABELS: Record<Reading, string> = {
  distance: 'distance to flag',
  prevDistance: 'distance to flag before this move',
  x: 'x position',
  height: 'height above the floor',
  step: 'move number',
};
const THING_LABELS: Record<Thing, string> = { pit: 'a pit', crate: 'a crate' };
const MOVES: Action[] = ['left', 'right', 'jump', 'wait'];

export interface SensorSet { checks: Check[]; readings: Reading[]; ahead: Thing[] }

export function rewardBlockDefs(sensors: SensorSet) {
  const definitions: object[] = [
    {
      type: 'reward_change',
      message0: 'change reward by %1',
      args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: REWARD_HUE,
      tooltip: 'Adds this number to the reward for the move. Use a negative number for a penalty.',
    },
    {
      type: 'reward_set',
      message0: 'set reward to %1',
      args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
      colour: REWARD_HUE,
      tooltip: 'Replaces the reward for this move with this number.',
    },
    {
      type: 'sense_check',
      message0: 'character %1',
      args0: [{ type: 'field_dropdown', name: 'CHECK', options: sensors.checks.map((check) => [CHECK_LABELS[check], check]) }],
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'True or false, for the move that just happened.',
    },
    {
      type: 'sense_read',
      message0: '%1',
      args0: [{ type: 'field_dropdown', name: 'READING', options: sensors.readings.map((reading) => [READING_LABELS[reading], reading]) }],
      output: 'Number',
      colour: SENSOR_HUE,
      tooltip: 'A number about the character, measured in tiles (or moves).',
    },
    {
      type: 'sense_move',
      message0: 'last move was %1',
      args0: [{ type: 'field_dropdown', name: 'MOVE', options: MOVES.map((move) => [move, move]) }],
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'True if the character just pressed this button.',
    },
  ];
  if (sensors.ahead.length) {
    definitions.push({
      type: 'sense_ahead',
      message0: 'there is %1 %2 tiles ahead',
      args0: [
        { type: 'field_dropdown', name: 'THING', options: sensors.ahead.map((thing) => [THING_LABELS[thing], thing]) },
        { type: 'input_value', name: 'DIST', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'Looks this many tiles toward the flag from where the character is now.',
    });
  }
  return definitions;
}

const numberSlot = (value: number) => ({ shadow: { type: 'math_number', fields: { NUM: value } } });

export function rewardToolbox(sensors: SensorSet) {
  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category', name: 'Reward', colour: String(REWARD_HUE),
        contents: [
          { kind: 'block', type: 'reward_change', inputs: { NUM: numberSlot(1) } },
          { kind: 'block', type: 'reward_set', inputs: { NUM: numberSlot(0) } },
        ],
      },
      {
        kind: 'category', name: 'Sensors', colour: String(SENSOR_HUE),
        contents: [
          { kind: 'block', type: 'sense_check' },
          { kind: 'block', type: 'sense_read' },
          { kind: 'block', type: 'sense_move' },
          ...(sensors.ahead.length ? [{ kind: 'block', type: 'sense_ahead', inputs: { DIST: numberSlot(1) } }] : []),
        ],
      },
      {
        kind: 'category', name: 'Logic', categorystyle: 'logic_category',
        contents: [
          { kind: 'block', type: 'controls_if' },
          { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
          { kind: 'block', type: 'controls_if', extraState: { elseIfCount: 1, hasElse: true } },
          { kind: 'block', type: 'logic_compare' },
          { kind: 'block', type: 'logic_operation' },
          { kind: 'block', type: 'logic_negate' },
          { kind: 'block', type: 'logic_boolean' },
        ],
      },
      {
        kind: 'category', name: 'Loops', categorystyle: 'loop_category',
        contents: [
          { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: numberSlot(3) } },
          { kind: 'block', type: 'controls_for', fields: { VAR: { name: 'i' } }, inputs: { FROM: numberSlot(1), TO: numberSlot(3), BY: numberSlot(1) } },
        ],
      },
      {
        kind: 'category', name: 'Math', categorystyle: 'math_category',
        contents: [
          { kind: 'block', type: 'math_number', fields: { NUM: 1 } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: { A: numberSlot(1), B: numberSlot(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: numberSlot(1), B: numberSlot(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: numberSlot(2), B: numberSlot(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'DIVIDE' }, inputs: { A: numberSlot(1), B: numberSlot(2) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'POWER' }, inputs: { A: numberSlot(2), B: numberSlot(2) } },
          { kind: 'block', type: 'math_single', fields: { OP: 'ABS' }, inputs: { NUM: numberSlot(-1) } },
          { kind: 'block', type: 'math_single', fields: { OP: 'ROOT' }, inputs: { NUM: numberSlot(9) } },
          { kind: 'block', type: 'math_modulo', inputs: { DIVIDEND: numberSlot(7), DIVISOR: numberSlot(2) } },
        ],
      },
      { kind: 'category', name: 'Variables', categorystyle: 'variable_category', custom: 'VARIABLE' },
    ],
  };
}

// Only the parts of a Blockly block the compiler uses, so this file doesn't need Blockly itself.
export interface BlockLike {
  type: string;
  getFieldValue(name: string): unknown;
  getField(name: string): { getText(): string } | null;
  getInput(name: string): unknown;
  getInputTargetBlock(name: string): BlockLike | null;
  getNextBlock(): BlockLike | null;
  isEnabled(): boolean;
  outputConnection: unknown;
}

const MATH_OPERATORS: Record<string, MathOperator> = { ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/', POWER: '^' };
const OPERATIONS: Record<string, Operation> = {
  ROOT: 'sqrt', ABS: 'abs', NEG: 'neg', LN: 'ln', LOG10: 'log10', EXP: 'exp', POW10: 'pow10',
};
const COMPARISONS: Record<string, Comparison> = { EQ: '=', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' };

const ZERO: Expr = { kind: 'number', value: 0 };
const FALSE: Expr = { kind: 'boolean', value: false };

function toExpr(block: BlockLike | null, fallback: Expr = ZERO): Expr {
  if (!block || !block.isEnabled()) return fallback;
  const input = (name: string, empty: Expr = ZERO) => toExpr(block.getInputTargetBlock(name), empty);
  const field = (name: string) => String(block.getFieldValue(name));
  const variableName = () => block.getField('VAR')?.getText() ?? 'x';
  switch (block.type) {
    case 'math_number': return { kind: 'number', value: Number(block.getFieldValue('NUM')) || 0 };
    case 'logic_boolean': return { kind: 'boolean', value: field('BOOL') === 'TRUE' };
    case 'variables_get': return { kind: 'variable', name: variableName() };
    case 'sense_check': return { kind: 'check', check: field('CHECK') as Check };
    case 'sense_read': return { kind: 'reading', reading: field('READING') as Reading };
    case 'sense_move': return { kind: 'lastMove', move: field('MOVE') as Action };
    case 'sense_ahead': return { kind: 'ahead', thing: field('THING') as Thing, distance: input('DIST', { kind: 'number', value: 1 }) };
    case 'math_arithmetic': return { kind: 'math', operator: MATH_OPERATORS[field('OP')] ?? '+', left: input('A'), right: input('B') };
    case 'math_modulo': return { kind: 'math', operator: '%', left: input('DIVIDEND'), right: input('DIVISOR') };
    case 'math_single': {
      const operation = OPERATIONS[field('OP')];
      return operation ? { kind: 'function', operation, input: input('NUM') } : input('NUM');
    }
    case 'logic_compare': return { kind: 'compare', operator: COMPARISONS[field('OP')] ?? '=', left: input('A'), right: input('B') };
    case 'logic_operation': return { kind: field('OP') === 'OR' ? 'or' : 'and', left: input('A', FALSE), right: input('B', FALSE) };
    case 'logic_negate': return { kind: 'not', input: input('BOOL', FALSE) };
    default: return fallback;
  }
}

function toStatements(first: BlockLike | null): Stmt[] {
  const statements: Stmt[] = [];
  for (let block = first; block; block = block.getNextBlock()) {
    if (!block.isEnabled()) continue;
    const statement = toStatement(block);
    if (statement) statements.push(statement);
  }
  return statements;
}

function toStatement(block: BlockLike): Stmt | null {
  const input = (name: string) => toExpr(block.getInputTargetBlock(name));
  const body = (name: string) => toStatements(block.getInputTargetBlock(name));
  const variableName = () => block.getField('VAR')?.getText() ?? 'x';
  switch (block.type) {
    case 'reward_change': return { kind: 'reward', mode: 'change', value: input('NUM') };
    case 'reward_set': return { kind: 'reward', mode: 'set', value: input('NUM') };
    case 'variables_set': return { kind: 'setVariable', name: variableName(), value: input('VALUE') };
    case 'math_change': return { kind: 'changeVariable', name: variableName(), value: input('DELTA') };
    case 'controls_repeat_ext': return { kind: 'repeat', times: input('TIMES'), body: body('DO') };
    case 'controls_for':
      return { kind: 'for', name: variableName(), from: input('FROM'), to: input('TO'), by: input('BY'), body: body('DO') };
    case 'controls_if': {
      const branches: { condition: Expr; body: Stmt[] }[] = [];
      for (let index = 0; block.getInput(`IF${index}`); index++) {
        branches.push({ condition: toExpr(block.getInputTargetBlock(`IF${index}`), FALSE), body: body(`DO${index}`) });
      }
      return { kind: 'if', branches, otherwise: block.getInput('ELSE') ? body('ELSE') : undefined };
    }
    default: return null;
  }
}

// Every stack on the workspace runs, top to bottom. Loose value blocks are skipped.
export function toProgram(topBlocks: BlockLike[]): RewardProgram {
  return topBlocks.filter((block) => !block.outputConnection).flatMap((block) => toStatements(block));
}
