import { distanceToFlag, isSolid, parseLevel } from './level';
import type { Action, CharState, GameEvent, Level } from './types';

export type Check = 'reachFlag' | 'fellInPit' | 'hitWall' | 'closer' | 'farther' | 'onGround';
export type Reading = 'distance' | 'prevDistance' | 'x' | 'height' | 'step';
export type Thing = 'pit' | 'crate';

export type MathOperator = '+' | '-' | '*' | '/' | '^' | '%';
export type Operation = 'sqrt' | 'abs' | 'neg' | 'round' | 'ln' | 'log10' | 'exp' | 'pow10';
export type Comparison = '=' | '!=' | '<' | '<=' | '>' | '>=';

export type Expr =
  | { kind: 'number'; value: number }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'variable'; name: string }
  | { kind: 'check'; check: Check }
  | { kind: 'reading'; reading: Reading }
  | { kind: 'lastMove'; move: Action }
  | { kind: 'ahead'; thing: Thing; distance: Expr }
  | { kind: 'math'; operator: MathOperator; left: Expr; right: Expr }
  | { kind: 'function'; operation: Operation; input: Expr }
  | { kind: 'compare'; operator: Comparison; left: Expr; right: Expr }
  | { kind: 'and' | 'or'; left: Expr; right: Expr }
  | { kind: 'not'; input: Expr };

export type Stmt =
  | { kind: 'reward'; mode: 'set' | 'change'; value: Expr }
  | { kind: 'setVariable' | 'changeVariable'; name: string; value: Expr }
  | { kind: 'if'; branches: { condition: Expr; body: Stmt[] }[]; otherwise?: Stmt[] }
  | { kind: 'repeat'; times: Expr; body: Stmt[] }
  | { kind: 'for'; name: string; from: Expr; to: Expr; by: Expr; body: Stmt[] };

export type RewardProgram = Stmt[];

export interface MoveInfo {
  level: Level;
  before: CharState;
  after: CharState;
  action: Action;
  events: GameEvent[];
  step: number;
}

export const MAX_LOOP = 100;
// Every statement and every pass of a loop counts, so nested loops can't freeze the page.
export const MAX_OPS = 2000;

class OutOfSteps extends Error {}

const isTrue = (value: number) => value !== 0 && !Number.isNaN(value);
const finiteOrZero = (value: number) => (Number.isFinite(value) ? value : 0);

export interface RunStats { overBudget: boolean }

export function runReward(program: RewardProgram, move: MoveInfo, stats?: RunStats): number {
  const grid = parseLevel(move.level);
  const variables = new Map<string, number>();
  let reward = 0;
  let stepsUsed = 0;
  const towardFlag = Math.sign(grid.flag.x - move.after.x) || 1;

  const isAhead = (thing: Thing, distance: number) => {
    const tiles = Math.round(distance);
    if (!Number.isFinite(distance) || tiles < 1) return false;
    const x = move.after.x + towardFlag * tiles;
    if (x < 0 || x >= grid.width) return false;
    if (thing === 'pit') return !grid.solid[grid.height - 1][x];
    return move.after.y < grid.height - 1 && isSolid(grid, x, move.after.y);
  };

  const checkIsTrue = (check: Check): boolean => {
    switch (check) {
      case 'onGround': return move.after.alive && isSolid(grid, move.after.x, move.after.y + 1);
      default: return move.events.includes(check);
    }
  };

  const readValue = (reading: Reading): number => {
    switch (reading) {
      case 'distance': return distanceToFlag(move.level, move.after);
      case 'prevDistance': return distanceToFlag(move.level, move.before);
      case 'x': return move.after.x;
      case 'height': return grid.height - 2 - move.after.y; // standing on the floor is 0
      case 'step': return move.step;
    }
  };

  const evaluate = (expr: Expr): number => {
    switch (expr.kind) {
      case 'number': return expr.value;
      case 'boolean': return expr.value ? 1 : 0;
      case 'variable': return variables.get(expr.name) ?? 0;
      case 'check': return checkIsTrue(expr.check) ? 1 : 0;
      case 'reading': return readValue(expr.reading);
      case 'lastMove': return move.action === expr.move ? 1 : 0;
      case 'ahead': return isAhead(expr.thing, evaluate(expr.distance)) ? 1 : 0;
      case 'math': {
        const left = evaluate(expr.left), right = evaluate(expr.right);
        switch (expr.operator) {
          case '+': return left + right;
          case '-': return left - right;
          case '*': return left * right;
          case '/': return right === 0 ? 0 : left / right;
          case '^': return finiteOrZero(Math.pow(left, right));
          case '%': return right === 0 ? 0 : left % right;
        }
        return 0;
      }
      case 'function': {
        const input = evaluate(expr.input);
        switch (expr.operation) {
          case 'sqrt': return input < 0 ? 0 : Math.sqrt(input);
          case 'abs': return Math.abs(input);
          case 'neg': return -input;
          case 'round': return Math.round(input);
          case 'ln': return input <= 0 ? 0 : Math.log(input);
          case 'log10': return input <= 0 ? 0 : Math.log10(input);
          case 'exp': return finiteOrZero(Math.exp(input));
          case 'pow10': return finiteOrZero(Math.pow(10, input));
        }
        return 0;
      }
      case 'compare': {
        const left = evaluate(expr.left), right = evaluate(expr.right);
        switch (expr.operator) {
          case '=': return left === right ? 1 : 0;
          case '!=': return left !== right ? 1 : 0;
          case '<': return left < right ? 1 : 0;
          case '<=': return left <= right ? 1 : 0;
          case '>': return left > right ? 1 : 0;
          case '>=': return left >= right ? 1 : 0;
        }
        return 0;
      }
      case 'and': return isTrue(evaluate(expr.left)) && isTrue(evaluate(expr.right)) ? 1 : 0;
      case 'or': return isTrue(evaluate(expr.left)) || isTrue(evaluate(expr.right)) ? 1 : 0;
      case 'not': return isTrue(evaluate(expr.input)) ? 0 : 1;
    }
    return 0;
  };

  const useStep = () => {
    if (++stepsUsed > MAX_OPS) throw new OutOfSteps();
  };

  const run = (body: Stmt[]) => {
    for (const statement of body) {
      useStep();
      switch (statement.kind) {
        case 'reward':
          reward = statement.mode === 'set'
            ? finiteOrZero(evaluate(statement.value))
            : finiteOrZero(reward + evaluate(statement.value));
          break;
        case 'setVariable':
          variables.set(statement.name, finiteOrZero(evaluate(statement.value)));
          break;
        case 'changeVariable':
          variables.set(statement.name, finiteOrZero((variables.get(statement.name) ?? 0) + evaluate(statement.value)));
          break;
        case 'if': {
          const branch = statement.branches.find((candidate) => isTrue(evaluate(candidate.condition)));
          if (branch) run(branch.body);
          else if (statement.otherwise) run(statement.otherwise);
          break;
        }
        case 'repeat': {
          const times = Math.min(MAX_LOOP, Math.max(0, Math.floor(evaluate(statement.times))));
          for (let pass = 0; pass < times; pass++) {
            useStep();
            run(statement.body);
          }
          break;
        }
        case 'for': {
          // Like Blockly's "count with": counts down when "from" is bigger than "to".
          const from = evaluate(statement.from), to = evaluate(statement.to);
          const by = Math.abs(evaluate(statement.by)) || 1;
          const countingUp = from <= to;
          for (
            let counter = from, pass = 0;
            (countingUp ? counter <= to : counter >= to) && pass < MAX_LOOP;
            counter += countingUp ? by : -by, pass++
          ) {
            useStep();
            variables.set(statement.name, counter);
            run(statement.body);
          }
          break;
        }
      }
    }
  };

  try {
    run(program);
  } catch (error) {
    if (!(error instanceof OutOfSteps)) throw error;
    if (stats) stats.overBudget = true;
  }
  return reward;
}

const CHECK_NAMES: Record<Check, string> = {
  reachFlag: 'reached_flag', fellInPit: 'fell_in_pit', hitWall: 'hit_wall',
  closer: 'moved_closer', farther: 'moved_away', onGround: 'on_ground',
};
const READING_NAMES: Record<Reading, string> = {
  distance: 'distance', prevDistance: 'distance_before', x: 'x', height: 'height', step: 'step',
};
const PRECEDENCE: Record<string, number> = { or: 1, and: 2, not: 3, compare: 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 7 };
const MINUS_SIGN = 8;

// A player's variable can't be shown with one of these names, or it would look like the reward or a sensor.
const TAKEN = new Set<string>([
  'reward', 'last_move', 'and', 'or', 'not', 'true', 'false', 'if', 'elif', 'else', 'repeat', 'for', 'pass',
  ...Object.values(CHECK_NAMES), ...Object.values(READING_NAMES), 'pit_ahead', 'crate_ahead',
]);

function shownName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, '_') || 'variable';
  return TAKEN.has(cleaned.toLowerCase()) ? `my_${cleaned}` : cleaned;
}

function exprText(expr: Expr, outer = 0): string {
  const bracket = (text: string, precedence: number) => (precedence < outer ? `(${text})` : text);
  switch (expr.kind) {
    case 'number': return expr.value < 0 ? bracket(String(expr.value), MINUS_SIGN) : String(expr.value);
    case 'boolean': return expr.value ? 'true' : 'false';
    case 'variable': return shownName(expr.name);
    case 'check': return CHECK_NAMES[expr.check];
    case 'reading': return READING_NAMES[expr.reading];
    case 'lastMove': return bracket(`last_move == "${expr.move}"`, PRECEDENCE.compare);
    case 'ahead': return `${expr.thing}_ahead(${exprText(expr.distance)})`;
    case 'math': {
      const precedence = PRECEDENCE[expr.operator];
      const symbol = expr.operator === '*' ? '×' : expr.operator === '/' ? '÷' : expr.operator;
      // ^ groups from the right (2 ^ 3 ^ 2 is 2 ^ 9), the rest from the left (8 - 3 - 1 is 4).
      const [leftLevel, rightLevel] = expr.operator === '^' ? [MINUS_SIGN + 1, precedence] : [precedence, precedence + 1];
      return bracket(`${exprText(expr.left, leftLevel)} ${symbol} ${exprText(expr.right, rightLevel)}`, precedence);
    }
    case 'function':
      if (expr.operation === 'neg') return bracket(`-${exprText(expr.input, MINUS_SIGN)}`, MINUS_SIGN);
      if (expr.operation === 'pow10') return bracket(`10 ^ ${exprText(expr.input, PRECEDENCE['^'])}`, PRECEDENCE['^']);
      return `${expr.operation}(${exprText(expr.input)})`;
    case 'compare': {
      const symbol = expr.operator === '=' ? '==' : expr.operator;
      return bracket(`${exprText(expr.left, PRECEDENCE.compare + 1)} ${symbol} ${exprText(expr.right, PRECEDENCE.compare + 1)}`, PRECEDENCE.compare);
    }
    case 'and':
    case 'or': {
      const precedence = PRECEDENCE[expr.kind];
      return bracket(`${exprText(expr.left, precedence)} ${expr.kind} ${exprText(expr.right, precedence + 1)}`, precedence);
    }
    case 'not': return bracket(`not ${exprText(expr.input, PRECEDENCE.not)}`, PRECEDENCE.not);
  }
}

function statementLines(statement: Stmt, indent: string): string[] {
  const inner = (body: Stmt[]) => (body.length ? body.flatMap((child) => statementLines(child, indent + '    ')) : [`${indent}    pass`]);
  switch (statement.kind) {
    case 'reward': return [`${indent}reward ${statement.mode === 'set' ? '=' : '+='} ${exprText(statement.value)}`];
    case 'setVariable': return [`${indent}${shownName(statement.name)} = ${exprText(statement.value)}`];
    case 'changeVariable': return [`${indent}${shownName(statement.name)} += ${exprText(statement.value)}`];
    case 'if': return [
      ...statement.branches.flatMap((branch, index) => [`${indent}${index === 0 ? 'if' : 'elif'} ${exprText(branch.condition)}:`, ...inner(branch.body)]),
      ...(statement.otherwise ? [`${indent}else:`, ...inner(statement.otherwise)] : []),
    ];
    case 'repeat': return [`${indent}repeat ${exprText(statement.times)} times:`, ...inner(statement.body)];
    case 'for': return [
      `${indent}for ${shownName(statement.name)} from ${exprText(statement.from)} to ${exprText(statement.to)} by ${exprText(statement.by)}:`,
      ...inner(statement.body),
    ];
  }
}

export function programText(program: RewardProgram): string {
  return ['reward = 0', ...program.flatMap((statement) => statementLines(statement, ''))].join('\n');
}
