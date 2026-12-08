// Headless check (Integration 1): train each level with no graphics and report
// how many generations it takes to clear. Run with: npm run test:sim
import { LEVELS } from '../levels';
import { createTrainer, DEFAULT_Q, MAX_OPS, programText, runReward, type Check, type Expr, type Level, type RewardProgram, type Stmt } from '../lib/sim/trainer';
import { startState } from '../lib/sim/level';
import { step } from '../lib/sim/physics';

const MAX_GENS = 100;

const n = (v: number): Expr => ({ k: 'num', n: v });
const when = (c: Check, v: number): Stmt => ({ k: 'if', branches: [{ cond: { k: 'check', c }, body: [{ k: 'reward', mode: 'change', e: n(v) }] }] });

const PROGRAMS: Record<string, RewardProgram> = {
  // the blocks each level starts with
  starter: [when('reachFlag', 100)],
  // four plain if blocks
  ifs: [when('reachFlag', 100), when('fellInPit', -50), when('closer', 1), when('farther', -1)],
  // the same idea with math: reward += distance before − distance now
  math: [
    when('reachFlag', 100),
    when('fellInPit', -50),
    { k: 'reward', mode: 'change', e: { k: 'math', op: '-', a: { k: 'read', r: 'prevDistance' }, b: { k: 'read', r: 'distance' } } },
  ],
  // math plus a loop: a bonus for jumping when a pit is 1 or 2 tiles ahead, bigger when it's closer
  loop: [
    when('reachFlag', 100),
    when('fellInPit', -50),
    { k: 'reward', mode: 'change', e: { k: 'math', op: '-', a: { k: 'read', r: 'prevDistance' }, b: { k: 'read', r: 'distance' } } },
    {
      k: 'for', name: 'i', from: n(1), to: n(2), by: n(1),
      body: [{
        k: 'if',
        branches: [{
          cond: { k: 'and', a: { k: 'ahead', thing: 'pit', dist: { k: 'var', name: 'i' } }, b: { k: 'lastMove', a: 'jump' } },
          body: [{ k: 'reward', mode: 'change', e: { k: 'math', op: '/', a: n(2), b: { k: 'var', name: 'i' } } }],
        }],
      }],
    },
  ],
};

// Programs the "good" result in README must keep clearing.
const MUST_CLEAR = ['ifs', 'math'];

function clearGen(level: Level, program: RewardProgram): number | null {
  const t = createTrainer(level, { method: 'q', program, ...DEFAULT_Q });
  for (let g = 0; g < MAX_GENS; g++) if (t.runGeneration().cleared) return t.generation;
  return null;
}

let failed = false;
const expect = (ok: boolean, what: string) => { if (!ok) { failed = true; console.log(`  FAILED: ${what}`); } };

// Interpreter spot checks on the first move of level 2 (pressing right from the start tile).
{
  const level = LEVELS[1];
  const before = startState(level);
  const { next, events } = step(level, before, 'right');
  const run = (p: RewardProgram) => runReward(p, { level, before, after: next, action: 'right', events, step: 1 });
  expect(run(PROGRAMS.ifs) === 1, 'moving closer earns 1');
  expect(run(PROGRAMS.math) === 1, 'distance before − distance now = 1');
  expect(run([{ k: 'repeat', times: n(4), body: [{ k: 'reward', mode: 'change', e: n(0.5) }] }]) === 2, 'repeat 4 × 0.5 = 2');
  expect(run([{ k: 'repeat', times: n(1e9), body: [{ k: 'reward', mode: 'change', e: n(1) }] }]) === 100, 'loops stop at 100');
  expect(run([{ k: 'reward', mode: 'set', e: { k: 'math', op: '/', a: n(1), b: n(0) } }]) === 0, 'divide by zero gives 0');
  expect(run([{ k: 'reward', mode: 'set', e: { k: 'math', op: '^', a: n(2), b: n(3) } }]) === 8, '2 ^ 3 = 8');

  const set = (e: Expr): RewardProgram => [{ k: 'reward', mode: 'set', e }];
  // every math_single option does something
  expect(Math.abs(run(set({ k: 'fn', op: 'ln', a: n(Math.E) })) - 1) < 1e-9, 'ln(e) = 1');
  expect(run(set({ k: 'fn', op: 'log10', a: n(100) })) === 2, 'log10(100) = 2');
  expect(run(set({ k: 'fn', op: 'pow10', a: n(2) })) === 100, '10 ^ 2 = 100');
  expect(run(set({ k: 'fn', op: 'exp', a: n(0) })) === 1, 'e ^ 0 = 1');
  expect(run(set({ k: 'fn', op: 'ln', a: n(-1) })) === 0, 'ln of a negative gives 0');
  // standing on the floor is height 0
  const still = step(level, before, 'wait');
  expect(runReward(set({ k: 'read', r: 'height' }), { level, before, after: still.next, action: 'wait', events: still.events, step: 1 }) === 0, 'height on the floor = 0');
  // the ahead sensor ignores broken distances and rounds the same way it checks
  const nan: Expr = { k: 'math', op: '-', a: { k: 'math', op: '*', a: n(1e200), b: n(1e200) }, b: { k: 'math', op: '*', a: n(1e200), b: n(1e200) } };
  expect(run(set({ k: 'ahead', thing: 'pit', dist: nan })) === 0, 'pit ahead(NaN) is false');
  const at7 = { ...before, x: 7 };
  const near = (d: number) => runReward(set({ k: 'ahead', thing: 'pit', dist: n(d) }), { level, before: at7, after: at7, action: 'wait', events: [], step: 1 });
  expect(near(1) === 1 && near(0.5) === 1 && near(0.4) === 0, 'pit ahead rounds 0.5 to 1 tile and 0.4 to 0 tiles');
  // nested loops stop at the step limit, report it, and can't run away
  const stats = { overBudget: false };
  const loopy: RewardProgram = [{ k: 'repeat', times: n(100), body: [{ k: 'repeat', times: n(100), body: [{ k: 'for', name: 'i', from: n(1), to: n(100), by: n(1), body: [] }] }] }];
  const t0 = Date.now();
  for (let i = 0; i < 1000; i++) runReward(loopy, { level, before, after: next, action: 'right', events, step: 1 }, stats);
  expect(stats.overBudget, 'nested loops report hitting the limit');
  expect(Date.now() - t0 < 2000, `1000 moves of nested loops finish quickly (took ${Date.now() - t0} ms, limit ${MAX_OPS} steps a move)`);
  // the code view keeps the brackets that change the answer
  const line2 = (p: RewardProgram) => programText(p).split(/\r?\n/)[1];
  const txt = (e: Expr) => line2(set(e));
  expect(txt({ k: 'math', op: '^', a: { k: 'math', op: '^', a: n(2), b: n(3) }, b: n(2) }) === 'reward = (2 ^ 3) ^ 2', '(2 ^ 3) ^ 2 keeps its brackets');
  expect(txt({ k: 'math', op: '^', a: n(2), b: { k: 'math', op: '^', a: n(3), b: n(2) } }) === 'reward = 2 ^ 3 ^ 2', '2 ^ (3 ^ 2) needs none');
  expect(txt({ k: 'math', op: '^', a: n(-2), b: n(2) }) === 'reward = (-2) ^ 2', '(-2) ^ 2 keeps its brackets');
  expect(txt({ k: 'math', op: '-', a: n(8), b: { k: 'math', op: '-', a: n(3), b: n(1) } }) === 'reward = 8 - (3 - 1)', '8 - (3 - 1) keeps its brackets');
  expect(line2([{ k: 'setVar', name: 'reward', e: n(5) }]) === 'my_reward = 5', 'a variable named reward is shown as my_reward');
}

for (const level of LEVELS) {
  for (const [name, program] of Object.entries(PROGRAMS)) {
    const a = clearGen(level, program);
    const b = clearGen(level, program);
    expect(a === b, `${name} is not deterministic: ${a} vs ${b}`);
    console.log(`L${level.id} ${level.name.padEnd(14)} ${name.padEnd(8)} → ${a === null ? `not cleared in ${MAX_GENS}` : `cleared in ${a} generations`}`);
    if (MUST_CLEAR.includes(name)) expect(a !== null, `${name} should clear level ${level.id}`);
  }
}
process.exit(failed ? 1 : 0);
