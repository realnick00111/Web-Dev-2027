// Trains every level with no graphics and checks the reward program interpreter. Run with: npm run test:sim
import { LEVELS } from '../levels';
import { createTrainer, DEFAULT_Q, MAX_OPS, programText, runReward, type Check, type Expr, type Level, type RewardProgram, type Stmt } from '../lib/sim/trainer';
import { startState } from '../lib/sim/level';
import { step } from '../lib/sim/physics';

const MAX_GENERATIONS = 100;

const number = (value: number): Expr => ({ kind: 'number', value });
const variable = (name: string): Expr => ({ kind: 'variable', name });
const giveWhen = (check: Check, amount: number): Stmt => ({
  kind: 'if',
  branches: [{ condition: { kind: 'check', check }, body: [{ kind: 'reward', mode: 'change', value: number(amount) }] }],
});
const closerByMath: Stmt = {
  kind: 'reward',
  mode: 'change',
  value: { kind: 'math', operator: '-', left: { kind: 'reading', reading: 'prevDistance' }, right: { kind: 'reading', reading: 'distance' } },
};

const PROGRAMS: Record<string, RewardProgram> = {
  starter: [giveWhen('reachFlag', 100)],
  ifs: [giveWhen('reachFlag', 100), giveWhen('fellInPit', -50), giveWhen('closer', 1), giveWhen('farther', -1)],
  math: [giveWhen('reachFlag', 100), giveWhen('fellInPit', -50), closerByMath],
  // a bonus for jumping when a pit is 1 or 2 tiles ahead (the characters learn to farm it)
  loop: [
    giveWhen('reachFlag', 100),
    giveWhen('fellInPit', -50),
    closerByMath,
    {
      kind: 'for', name: 'i', from: number(1), to: number(2), by: number(1),
      body: [{
        kind: 'if',
        branches: [{
          condition: { kind: 'and', left: { kind: 'ahead', thing: 'pit', distance: variable('i') }, right: { kind: 'lastMove', move: 'jump' } },
          body: [{ kind: 'reward', mode: 'change', value: { kind: 'math', operator: '/', left: number(2), right: variable('i') } }],
        }],
      }],
    },
  ],
};

const MUST_CLEAR = ['ifs', 'math'];

function generationsToClear(level: Level, program: RewardProgram): number | null {
  const trainer = createTrainer(level, { method: 'q', program, ...DEFAULT_Q });
  for (let generation = 0; generation < MAX_GENERATIONS; generation++) if (trainer.runGeneration().cleared) return trainer.generation;
  return null;
}

let failed = false;
const expect = (passed: boolean, description: string) => { if (!passed) { failed = true; console.log(`  FAILED: ${description}`); } };

// Interpreter checks, using the first move of level 2 (pressing right from the start).
{
  const level = LEVELS[1];
  const before = startState(level);
  const { next, events } = step(level, before, 'right');
  const run = (program: RewardProgram) => runReward(program, { level, before, after: next, action: 'right', events, step: 1 });
  const setReward = (value: Expr): RewardProgram => [{ kind: 'reward', mode: 'set', value }];
  const math = (operator: '+' | '-' | '*' | '/' | '^', left: Expr, right: Expr): Expr => ({ kind: 'math', operator, left, right });
  const fn = (operation: 'ln' | 'log10' | 'pow10' | 'exp', input: Expr): Expr => ({ kind: 'function', operation, input });

  expect(run(PROGRAMS.ifs) === 1, 'moving closer earns 1');
  expect(run(PROGRAMS.math) === 1, 'distance before − distance now = 1');
  expect(run([{ kind: 'repeat', times: number(4), body: [{ kind: 'reward', mode: 'change', value: number(0.5) }] }]) === 2, 'repeat 4 × 0.5 = 2');
  expect(run([{ kind: 'repeat', times: number(1e9), body: [{ kind: 'reward', mode: 'change', value: number(1) }] }]) === 100, 'loops stop at 100');
  expect(run(setReward(math('/', number(1), number(0)))) === 0, 'divide by zero gives 0');
  expect(run(setReward(math('^', number(2), number(3)))) === 8, '2 ^ 3 = 8');

  expect(Math.abs(run(setReward(fn('ln', number(Math.E)))) - 1) < 1e-9, 'ln(e) = 1');
  expect(run(setReward(fn('log10', number(100)))) === 2, 'log10(100) = 2');
  expect(run(setReward(fn('pow10', number(2)))) === 100, '10 ^ 2 = 100');
  expect(run(setReward(fn('exp', number(0)))) === 1, 'e ^ 0 = 1');
  expect(run(setReward(fn('ln', number(-1)))) === 0, 'ln of a negative gives 0');

  const standing = step(level, before, 'wait');
  const height = runReward(setReward({ kind: 'reading', reading: 'height' }), { level, before, after: standing.next, action: 'wait', events: standing.events, step: 1 });
  expect(height === 0, 'height on the floor = 0');

  const notANumber = math('-', math('*', number(1e200), number(1e200)), math('*', number(1e200), number(1e200)));
  expect(run(setReward({ kind: 'ahead', thing: 'pit', distance: notANumber })) === 0, 'pit ahead(NaN) is false');
  const atTile7 = { ...before, x: 7 };
  const pitAhead = (distance: number) =>
    runReward(setReward({ kind: 'ahead', thing: 'pit', distance: number(distance) }), { level, before: atTile7, after: atTile7, action: 'wait', events: [], step: 1 });
  expect(pitAhead(1) === 1 && pitAhead(0.5) === 1 && pitAhead(0.4) === 0, 'pit ahead rounds 0.5 to 1 tile and 0.4 to 0 tiles');

  const stats = { overBudget: false };
  const nestedLoops: RewardProgram = [{
    kind: 'repeat', times: number(100),
    body: [{ kind: 'repeat', times: number(100), body: [{ kind: 'for', name: 'i', from: number(1), to: number(100), by: number(1), body: [] }] }],
  }];
  const startedAt = Date.now();
  for (let move = 0; move < 1000; move++) runReward(nestedLoops, { level, before, after: next, action: 'right', events, step: 1 }, stats);
  expect(stats.overBudget, 'nested loops report hitting the limit');
  expect(Date.now() - startedAt < 2000, `1000 moves of nested loops finish quickly (took ${Date.now() - startedAt} ms, limit ${MAX_OPS} steps a move)`);

  const secondLine = (program: RewardProgram) => programText(program).split(/\r?\n/)[1];
  const shown = (value: Expr) => secondLine(setReward(value));
  expect(shown(math('^', math('^', number(2), number(3)), number(2))) === 'reward = (2 ^ 3) ^ 2', '(2 ^ 3) ^ 2 keeps its brackets');
  expect(shown(math('^', number(2), math('^', number(3), number(2)))) === 'reward = 2 ^ 3 ^ 2', '2 ^ (3 ^ 2) needs none');
  expect(shown(math('^', number(-2), number(2))) === 'reward = (-2) ^ 2', '(-2) ^ 2 keeps its brackets');
  expect(shown(math('-', number(8), math('-', number(3), number(1)))) === 'reward = 8 - (3 - 1)', '8 - (3 - 1) keeps its brackets');
  expect(secondLine([{ kind: 'setVariable', name: 'reward', value: number(5) }]) === 'my_reward = 5', 'a variable named reward is shown as my_reward');
}

for (const level of LEVELS) {
  for (const [name, program] of Object.entries(PROGRAMS)) {
    const first = generationsToClear(level, program);
    const second = generationsToClear(level, program);
    expect(first === second, `${name} is not deterministic: ${first} vs ${second}`);
    console.log(`L${level.id} ${level.name.padEnd(14)} ${name.padEnd(8)} → ${first === null ? `not cleared in ${MAX_GENERATIONS}` : `cleared in ${first} generations`}`);
    if (MUST_CLEAR.includes(name)) expect(first !== null, `${name} should clear level ${level.id}`);
  }
}
process.exit(failed ? 1 : 0);
