// Our own Blockly blocks (reward + sensors), the toolbox for each level, and
// the compiler from a Blockly workspace to a RewardProgram that lib/sim can run.
// Logic, loops, math and variables are Blockly's built-in blocks.
import type { Check, Expr, Reading, RewardProgram, Stmt, Thing } from '../sim/program';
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

/** Which sensor options a level offers. */
export interface SensorSet { checks: Check[]; readings: Reading[]; ahead: Thing[] }

export function rewardBlockDefs(s: SensorSet) {
  const defs: object[] = [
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
      args0: [{ type: 'field_dropdown', name: 'CHECK', options: s.checks.map((c) => [CHECK_LABELS[c], c]) }],
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'True or false, for the move that just happened.',
    },
    {
      type: 'sense_read',
      message0: '%1',
      args0: [{ type: 'field_dropdown', name: 'READING', options: s.readings.map((r) => [READING_LABELS[r], r]) }],
      output: 'Number',
      colour: SENSOR_HUE,
      tooltip: 'A number about the character, measured in tiles (or moves).',
    },
    {
      type: 'sense_move',
      message0: 'last move was %1',
      args0: [{ type: 'field_dropdown', name: 'MOVE', options: MOVES.map((m) => [m, m]) }],
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'True if the character just pressed this button.',
    },
  ];
  if (s.ahead.length) {
    defs.push({
      type: 'sense_ahead',
      message0: 'there is %1 %2 tiles ahead',
      args0: [
        { type: 'field_dropdown', name: 'THING', options: s.ahead.map((t) => [THING_LABELS[t], t]) },
        { type: 'input_value', name: 'DIST', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Boolean',
      colour: SENSOR_HUE,
      tooltip: 'Looks this many tiles toward the flag from where the character is now.',
    });
  }
  return defs;
}

const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });

export function rewardToolbox(s: SensorSet) {
  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category', name: 'Reward', colour: String(REWARD_HUE),
        contents: [
          { kind: 'block', type: 'reward_change', inputs: { NUM: num(1) } },
          { kind: 'block', type: 'reward_set', inputs: { NUM: num(0) } },
        ],
      },
      {
        kind: 'category', name: 'Sensors', colour: String(SENSOR_HUE),
        contents: [
          { kind: 'block', type: 'sense_check' },
          { kind: 'block', type: 'sense_read' },
          { kind: 'block', type: 'sense_move' },
          ...(s.ahead.length ? [{ kind: 'block', type: 'sense_ahead', inputs: { DIST: num(1) } }] : []),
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
          { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: num(3) } },
          { kind: 'block', type: 'controls_for', fields: { VAR: { name: 'i' } }, inputs: { FROM: num(1), TO: num(3), BY: num(1) } },
        ],
      },
      {
        kind: 'category', name: 'Math', categorystyle: 'math_category',
        contents: [
          { kind: 'block', type: 'math_number', fields: { NUM: 1 } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: { A: num(1), B: num(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: num(1), B: num(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: num(2), B: num(1) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'DIVIDE' }, inputs: { A: num(1), B: num(2) } },
          { kind: 'block', type: 'math_arithmetic', fields: { OP: 'POWER' }, inputs: { A: num(2), B: num(2) } },
          { kind: 'block', type: 'math_single', fields: { OP: 'ABS' }, inputs: { NUM: num(-1) } },
          { kind: 'block', type: 'math_single', fields: { OP: 'ROOT' }, inputs: { NUM: num(9) } },
          { kind: 'block', type: 'math_modulo', inputs: { DIVIDEND: num(7), DIVISOR: num(2) } },
        ],
      },
      { kind: 'category', name: 'Variables', categorystyle: 'variable_category', custom: 'VARIABLE' },
    ],
  };
}

// ---------- Blockly workspace → RewardProgram ----------

/** The small part of a Blockly block the compiler needs, so this file doesn't import Blockly. */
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

const ARITH: Record<string, Extract<Expr, { k: 'math' }>['op']> = { ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/', POWER: '^' };
// Every option in Blockly's math_single dropdown.
const SINGLE: Record<string, Extract<Expr, { k: 'fn' }>['op']> = {
  ROOT: 'sqrt', ABS: 'abs', NEG: 'neg', LN: 'ln', LOG10: 'log10', EXP: 'exp', POW10: 'pow10',
};
const CMP: Record<string, Extract<Expr, { k: 'cmp' }>['op']> = { EQ: '=', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' };

const ZERO: Expr = { k: 'num', n: 0 };
const FALSE: Expr = { k: 'bool', b: false };

function expr(b: BlockLike | null, empty: Expr = ZERO): Expr {
  if (!b || !b.isEnabled()) return empty;
  const sub = (name: string, e: Expr = ZERO) => expr(b.getInputTargetBlock(name), e);
  const varName = () => b.getField('VAR')?.getText() ?? 'x';
  switch (b.type) {
    case 'math_number': return { k: 'num', n: Number(b.getFieldValue('NUM')) || 0 };
    case 'logic_boolean': return { k: 'bool', b: b.getFieldValue('BOOL') === 'TRUE' };
    case 'variables_get': return { k: 'var', name: varName() };
    case 'sense_check': return { k: 'check', c: b.getFieldValue('CHECK') as Check };
    case 'sense_read': return { k: 'read', r: b.getFieldValue('READING') as Reading };
    case 'sense_move': return { k: 'lastMove', a: b.getFieldValue('MOVE') as Action };
    case 'sense_ahead': return { k: 'ahead', thing: b.getFieldValue('THING') as Thing, dist: sub('DIST', { k: 'num', n: 1 }) };
    case 'math_arithmetic': return { k: 'math', op: ARITH[String(b.getFieldValue('OP'))] ?? '+', a: sub('A'), b: sub('B') };
    case 'math_modulo': return { k: 'math', op: '%', a: sub('DIVIDEND'), b: sub('DIVISOR') };
    case 'math_single': {
      const op = SINGLE[String(b.getFieldValue('OP'))];
      return op ? { k: 'fn', op, a: sub('NUM') } : sub('NUM');
    }
    case 'logic_compare': return { k: 'cmp', op: CMP[String(b.getFieldValue('OP'))] ?? '=', a: sub('A'), b: sub('B') };
    case 'logic_operation': return { k: b.getFieldValue('OP') === 'OR' ? 'or' : 'and', a: sub('A', FALSE), b: sub('B', FALSE) };
    case 'logic_negate': return { k: 'not', a: sub('BOOL', FALSE) };
    default: return empty;
  }
}

function stack(first: BlockLike | null): Stmt[] {
  const out: Stmt[] = [];
  for (let b = first; b; b = b.getNextBlock()) {
    if (!b.isEnabled()) continue;
    const s = stmt(b);
    if (s) out.push(s);
  }
  return out;
}

function stmt(b: BlockLike): Stmt | null {
  const sub = (name: string) => expr(b.getInputTargetBlock(name));
  const body = (name: string) => stack(b.getInputTargetBlock(name));
  const varName = () => b.getField('VAR')?.getText() ?? 'x';
  switch (b.type) {
    case 'reward_change': return { k: 'reward', mode: 'change', e: sub('NUM') };
    case 'reward_set': return { k: 'reward', mode: 'set', e: sub('NUM') };
    case 'variables_set': return { k: 'setVar', name: varName(), e: sub('VALUE') };
    case 'math_change': return { k: 'changeVar', name: varName(), e: sub('DELTA') };
    case 'controls_repeat_ext': return { k: 'repeat', times: sub('TIMES'), body: body('DO') };
    case 'controls_for':
      return { k: 'for', name: varName(), from: sub('FROM'), to: sub('TO'), by: sub('BY'), body: body('DO') };
    case 'controls_if': {
      const branches: { cond: Expr; body: Stmt[] }[] = [];
      for (let i = 0; b.getInput(`IF${i}`); i++) {
        branches.push({ cond: expr(b.getInputTargetBlock(`IF${i}`), FALSE), body: body(`DO${i}`) });
      }
      return { k: 'if', branches, otherwise: b.getInput('ELSE') ? body('ELSE') : undefined };
    }
    default: return null;
  }
}

/** Every stack of blocks on the workspace runs, top to bottom. Loose value blocks are ignored. */
export function toProgram(topBlocks: BlockLike[]): RewardProgram {
  return topBlocks.filter((b) => !b.outputConnection).flatMap((b) => stack(b));
}
