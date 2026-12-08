// The player's reward program: a small tree built from their blocks, run after every move.
// Pure TypeScript (no Blockly here), so the headless check and a future server can run it too.
import { distanceToFlag, isSolid, parseLevel } from './level';
import type { Action, CharState, GameEvent, Level } from './types';

/** Yes/no facts about the move that just happened. */
export type Check = 'reachFlag' | 'fellInPit' | 'hitWall' | 'closer' | 'farther' | 'onGround';
/** Numbers about the character after the move. */
export type Reading = 'distance' | 'prevDistance' | 'x' | 'height' | 'step';
export type Thing = 'pit' | 'crate';

export type Expr =
  | { k: 'num'; n: number }
  | { k: 'bool'; b: boolean }
  | { k: 'var'; name: string }
  | { k: 'check'; c: Check }
  | { k: 'read'; r: Reading }
  | { k: 'lastMove'; a: Action }
  | { k: 'ahead'; thing: Thing; dist: Expr }
  | { k: 'math'; op: '+' | '-' | '*' | '/' | '^' | '%'; a: Expr; b: Expr }
  | { k: 'fn'; op: 'sqrt' | 'abs' | 'neg' | 'round' | 'ln' | 'log10' | 'exp' | 'pow10'; a: Expr }
  | { k: 'cmp'; op: '=' | '!=' | '<' | '<=' | '>' | '>='; a: Expr; b: Expr }
  | { k: 'and' | 'or'; a: Expr; b: Expr }
  | { k: 'not'; a: Expr };

export type Stmt =
  | { k: 'reward'; mode: 'set' | 'change'; e: Expr }
  | { k: 'setVar' | 'changeVar'; name: string; e: Expr }
  | { k: 'if'; branches: { cond: Expr; body: Stmt[] }[]; otherwise?: Stmt[] }
  | { k: 'repeat'; times: Expr; body: Stmt[] }
  | { k: 'for'; name: string; from: Expr; to: Expr; by: Expr; body: Stmt[] };

export type RewardProgram = Stmt[];

/** Everything the program can look at for one move. */
export interface MoveInfo {
  level: Level;
  before: CharState;
  after: CharState;
  action: Action;
  events: GameEvent[];
  step: number; // 1 for the first move of a run
}

export const MAX_LOOP = 100; // most times one loop can run
// Most steps one move can run (every statement and every pass of a loop counts), so nested loops
// can't freeze the page. A program that hits it stops there for that move.
export const MAX_OPS = 2000;

class OutOfOps extends Error {}

const truthy = (v: number) => v !== 0 && !Number.isNaN(v);
const finite = (v: number) => (Number.isFinite(v) ? v : 0);

/** Filled in by runReward when the program ran out of steps on a move. */
export interface RunStats { overBudget: boolean }

/** Runs the program for one move and returns the reward it earned. */
export function runReward(program: RewardProgram, m: MoveInfo, stats?: RunStats): number {
  const g = parseLevel(m.level);
  const vars = new Map<string, number>(); // every variable starts at 0 on every move
  let reward = 0;
  let ops = 0;
  const dir = Math.sign(g.flag.x - m.after.x) || 1; // "ahead" means toward the flag

  const ahead = (thing: Thing, d: number) => {
    const tiles = Math.round(d);
    if (!Number.isFinite(d) || tiles < 1) return false;
    const x = m.after.x + dir * tiles;
    if (x < 0 || x >= g.width) return false;
    if (thing === 'pit') return !g.solid[g.height - 1][x];
    return m.after.y < g.height - 1 && isSolid(g, x, m.after.y);
  };

  const check = (c: Check): boolean => {
    switch (c) {
      case 'onGround': return m.after.alive && isSolid(g, m.after.x, m.after.y + 1);
      default: return m.events.includes(c);
    }
  };

  const read = (r: Reading): number => {
    switch (r) {
      case 'distance': return distanceToFlag(m.level, m.after);
      case 'prevDistance': return distanceToFlag(m.level, m.before);
      case 'x': return m.after.x;
      case 'height': return g.height - 2 - m.after.y; // 0 = standing on the floor (the floor row is height - 1)
      case 'step': return m.step;
    }
  };

  const ev = (e: Expr): number => {
    switch (e.k) {
      case 'num': return e.n;
      case 'bool': return e.b ? 1 : 0;
      case 'var': return vars.get(e.name) ?? 0;
      case 'check': return check(e.c) ? 1 : 0;
      case 'read': return read(e.r);
      case 'lastMove': return m.action === e.a ? 1 : 0;
      case 'ahead': return ahead(e.thing, ev(e.dist)) ? 1 : 0;
      case 'math': {
        const a = ev(e.a), b = ev(e.b);
        switch (e.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return b === 0 ? 0 : a / b;
          case '^': return finite(Math.pow(a, b));
          case '%': return b === 0 ? 0 : a % b;
        }
      }
      // falls through only if op is unknown, which the types rule out
      case 'fn': {
        const a = ev(e.a);
        switch (e.op) {
          case 'sqrt': return a < 0 ? 0 : Math.sqrt(a);
          case 'abs': return Math.abs(a);
          case 'neg': return -a;
          case 'round': return Math.round(a);
          case 'ln': return a <= 0 ? 0 : Math.log(a);
          case 'log10': return a <= 0 ? 0 : Math.log10(a);
          case 'exp': return finite(Math.exp(a));
          case 'pow10': return finite(Math.pow(10, a));
        }
      }
      case 'cmp': {
        const a = ev(e.a), b = ev(e.b);
        switch (e.op) {
          case '=': return a === b ? 1 : 0;
          case '!=': return a !== b ? 1 : 0;
          case '<': return a < b ? 1 : 0;
          case '<=': return a <= b ? 1 : 0;
          case '>': return a > b ? 1 : 0;
          case '>=': return a >= b ? 1 : 0;
        }
      }
      case 'and': return truthy(ev(e.a)) && truthy(ev(e.b)) ? 1 : 0;
      case 'or': return truthy(ev(e.a)) || truthy(ev(e.b)) ? 1 : 0;
      case 'not': return truthy(ev(e.a)) ? 0 : 1;
    }
    return 0;
  };

  const exec = (body: Stmt[]) => {
    for (const s of body) {
      if (++ops > MAX_OPS) throw new OutOfOps();
      switch (s.k) {
        case 'reward':
          reward = s.mode === 'set' ? finite(ev(s.e)) : finite(reward + ev(s.e));
          break;
        case 'setVar':
          vars.set(s.name, finite(ev(s.e)));
          break;
        case 'changeVar':
          vars.set(s.name, finite((vars.get(s.name) ?? 0) + ev(s.e)));
          break;
        case 'if': {
          const hit = s.branches.find((b) => truthy(ev(b.cond)));
          if (hit) exec(hit.body);
          else if (s.otherwise) exec(s.otherwise);
          break;
        }
        case 'repeat': {
          const n = Math.min(MAX_LOOP, Math.max(0, Math.floor(ev(s.times))));
          for (let i = 0; i < n; i++) {
            if (++ops > MAX_OPS) throw new OutOfOps();
            exec(s.body);
          }
          break;
        }
        case 'for': {
          // Same rules as Blockly's "count with": counts down if "from" is bigger than "to".
          const from = ev(s.from), to = ev(s.to);
          const by = Math.abs(ev(s.by)) || 1;
          const up = from <= to;
          for (let v = from, i = 0; (up ? v <= to : v >= to) && i < MAX_LOOP; v += up ? by : -by, i++) {
            if (++ops > MAX_OPS) throw new OutOfOps();
            vars.set(s.name, v);
            exec(s.body);
          }
          break;
        }
      }
    }
  };

  try {
    exec(program);
  } catch (err) {
    if (!(err instanceof OutOfOps)) throw err;
    if (stats) stats.overBudget = true;
  }
  return reward;
}

// ---- Turning a program back into text, for the "What the AI sees" panel ----

const CHECK_NAMES: Record<Check, string> = {
  reachFlag: 'reached_flag', fellInPit: 'fell_in_pit', hitWall: 'hit_wall',
  closer: 'moved_closer', farther: 'moved_away', onGround: 'on_ground',
};
const READING_NAMES: Record<Reading, string> = {
  distance: 'distance', prevDistance: 'distance_before', x: 'x', height: 'height', step: 'step',
};
const PREC: Record<string, number> = { or: 1, and: 2, not: 3, cmp: 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 7 };
const UNARY = 8; // a leading minus binds tighter than everything but ^

// Names a player's variable can't be shown as, or it would look like the real reward or a sensor.
const TAKEN = new Set<string>([
  'reward', 'last_move', 'and', 'or', 'not', 'true', 'false', 'if', 'elif', 'else', 'repeat', 'for', 'pass',
  ...Object.values(CHECK_NAMES), ...Object.values(READING_NAMES), 'pit_ahead', 'crate_ahead',
]);
function varName(name: string): string {
  const n = name.trim().replace(/\s+/g, '_') || 'variable';
  return TAKEN.has(n.toLowerCase()) ? `my_${n}` : n;
}

function exprText(e: Expr, parent = 0): string {
  const wrap = (s: string, p: number) => (p < parent ? `(${s})` : s);
  switch (e.k) {
    case 'num': return e.n < 0 ? wrap(String(e.n), UNARY) : String(e.n);
    case 'bool': return e.b ? 'true' : 'false';
    case 'var': return varName(e.name);
    case 'check': return CHECK_NAMES[e.c];
    case 'read': return READING_NAMES[e.r];
    case 'lastMove': return wrap(`last_move == "${e.a}"`, PREC.cmp);
    case 'ahead': return `${e.thing}_ahead(${exprText(e.dist)})`;
    case 'math': {
      const p = PREC[e.op];
      const sym = e.op === '*' ? '×' : e.op === '/' ? '÷' : e.op;
      // ^ groups from the right (2 ^ 3 ^ 2 = 2 ^ 9), the others from the left (8 - 3 - 1 = 4)
      const [pa, pb] = e.op === '^' ? [UNARY + 1, p] : [p, p + 1];
      return wrap(`${exprText(e.a, pa)} ${sym} ${exprText(e.b, pb)}`, p);
    }
    case 'fn':
      if (e.op === 'neg') return wrap(`-${exprText(e.a, UNARY)}`, UNARY);
      if (e.op === 'pow10') return wrap(`10 ^ ${exprText(e.a, PREC['^'])}`, PREC['^']);
      return `${e.op}(${exprText(e.a)})`;
    case 'cmp': return wrap(`${exprText(e.a, PREC.cmp + 1)} ${e.op === '=' ? '==' : e.op} ${exprText(e.b, PREC.cmp + 1)}`, PREC.cmp);
    case 'and': case 'or': return wrap(`${exprText(e.a, PREC[e.k])} ${e.k} ${exprText(e.b, PREC[e.k] + 1)}`, PREC[e.k]);
    case 'not': return wrap(`not ${exprText(e.a, PREC.not)}`, PREC.not);
  }
}

function stmtLines(s: Stmt, pad: string): string[] {
  const block = (body: Stmt[]) => (body.length ? body.flatMap((b) => stmtLines(b, pad + '    ')) : [`${pad}    pass`]);
  switch (s.k) {
    case 'reward': return [`${pad}reward ${s.mode === 'set' ? '=' : '+='} ${exprText(s.e)}`];
    case 'setVar': return [`${pad}${varName(s.name)} = ${exprText(s.e)}`];
    case 'changeVar': return [`${pad}${varName(s.name)} += ${exprText(s.e)}`];
    case 'if': return [
      ...s.branches.flatMap((b, i) => [`${pad}${i === 0 ? 'if' : 'elif'} ${exprText(b.cond)}:`, ...block(b.body)]),
      ...(s.otherwise ? [`${pad}else:`, ...block(s.otherwise)] : []),
    ];
    case 'repeat': return [`${pad}repeat ${exprText(s.times)} times:`, ...block(s.body)];
    case 'for': return [`${pad}for ${varName(s.name)} from ${exprText(s.from)} to ${exprText(s.to)} by ${exprText(s.by)}:`, ...block(s.body)];
  }
}

export function programText(program: RewardProgram): string {
  return ['reward = 0', ...program.flatMap((s) => stmtLines(s, ''))].join('\n');
}
