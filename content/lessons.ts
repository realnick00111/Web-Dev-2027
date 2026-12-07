import type { GameEvent, Measure } from '@/lib/sim/types';

export interface LevelSetup {
  /** Events (Q-learning) or measures (GA) the player can pick from. */
  events?: GameEvent[];
  measures?: Measure[];
  /** Blocks on the workspace when the level starts. */
  starting: { a: string; n: number }[];
  /** Ready-made blocks in the toolbox. */
  toolbox: { a: string; n: number }[];
  sliders: ('alpha' | 'epsDecay' | 'mutationRate' | 'population')[];
}

export interface Lesson {
  title: string;
  idea: string;
  body: string[];
  deeper: string[];
  tips: string[];
}

export const SETUPS: Record<number, LevelSetup> = {
  1: {
    events: ['reachFlag', 'step', 'closer', 'farther', 'hitWall'],
    starting: [{ a: 'reachFlag', n: 100 }],
    toolbox: [
      { a: 'reachFlag', n: 100 },
      { a: 'closer', n: 1 },
      { a: 'farther', n: -1 },
      { a: 'step', n: -1 },
      { a: 'hitWall', n: -1 },
    ],
    sliders: [],
  },
  2: {
    events: ['reachFlag', 'fellInPit', 'step', 'closer', 'farther', 'hitWall'],
    starting: [{ a: 'reachFlag', n: 100 }],
    toolbox: [
      { a: 'reachFlag', n: 100 },
      { a: 'fellInPit', n: -50 },
      { a: 'closer', n: 1 },
      { a: 'farther', n: -1 },
      { a: 'step', n: -1 },
      { a: 'hitWall', n: -1 },
    ],
    sliders: ['alpha', 'epsDecay'],
  },
};

export const LESSONS: Record<number, Lesson> = {
  1: {
    title: 'Level 1: First Steps',
    idea: 'Rewards and generations',
    body: [
      "Here you're the coach. Ten characters start out pressing buttons at random, and the rewards you hand out tell them what counts as good.",
      'One character\'s run from start to finish is called an episode. All ten runs together make a generation. The characters share one table of notes, so whatever one of them learns, they all know.',
      'Right now the only reward is +100 for reaching the flag, and they almost never get there by accident. Add a small reward for moving closer to the flag and see how much faster they learn.',
    ],
    deeper: [
      'This is Q-learning. For every tile (the "state") and every button (the "action"), the AI keeps a score Q(s, a): how much reward it expects if it presses that button there.',
      'After every step it nudges that score: Q[s][a] += α × (reward + γ × best Q of the next tile − Q[s][a]). α is how fast it learns, γ is how much it cares about the future.',
      'Early on it explores by pressing random buttons. Each generation it explores a bit less (ε goes down) and trusts its table more.',
    ],
    tips: [
      'Small rewards that point the way (like +1 for moving closer) help a lot.',
      'If stepping closer earns points but stepping away costs nothing, they may learn to pace back and forth to farm points. A −1 for moving away fixes that.',
      'You clear the level when the test run (no randomness at all) reaches the flag.',
    ],
  },
  2: {
    title: 'Level 2: Mind the Gap',
    idea: 'Penalties and settings',
    body: [
      'Now there are pits. A character that falls in is out for the rest of the episode, so it collects no more reward.',
      'A penalty is just a negative reward. Give −50 for falling in a pit and the AI learns to jump instead.',
      'You can also change two settings: the learning rate (α) and how fast exploring fades (ε decay).',
    ],
    deeper: [
      'A run that ends early is called a terminal state. There is no "future reward" after it, so the update uses just the reward: Q[s][a] += α × (reward − Q[s][a]).',
      'If ε decays too fast, the AI stops exploring before it finds the jump. If it decays too slowly, it wastes generations acting randomly. That trade-off is called exploration vs. exploitation.',
    ],
    tips: [
      'With only +100 at the flag, this level is very hard. Watch the chart to see why.',
      'If they get stuck pacing in front of a pit, that\'s reward hacking. Walking back and forth still earns points for moving closer, so make moving away cost as much as moving closer pays.',
      'Try ε decay closer to 0.95 if they give up exploring too soon.',
    ],
  },
};

export const GLOSSARY: { term: string; def: string }[] = [
  { term: 'Artificial intelligence (AI)', def: 'Software that makes decisions that seem smart, often by learning from experience instead of following hand-written steps.' },
  { term: 'Reinforcement learning (RL)', def: 'Learning by trial and error. The AI tries actions, gets rewards or penalties, and slowly prefers actions that earned more reward.' },
  { term: 'Reward', def: 'A number you give the AI when something happens. Positive means "more of that", negative (a penalty) means "less of that".' },
  { term: 'Penalty', def: 'A negative reward.' },
  { term: 'Episode', def: 'One character\'s single run, from the start until it reaches the flag, falls in a pit, or runs out of steps.' },
  { term: 'Generation', def: 'One round of training: a batch of characters each play an episode, then the AI updates.' },
  { term: 'State', def: 'What the AI knows about its situation. Here: which tile it\'s on and whether it\'s mid-jump.' },
  { term: 'Action', def: 'A button the AI can press: left, right, jump, or wait.' },
  { term: 'Q-table', def: 'The AI\'s notebook for Q-learning: for every state and action, a score for how good that action is there. The arrows on the heatmap show the best action on each tile.' },
  { term: 'Learning rate (α)', def: 'How big a step the AI takes when updating a score. High = learns fast but jumpy, low = slow but steady.' },
  { term: 'Discount (γ)', def: 'How much the AI cares about future rewards compared to rewards right now.' },
  { term: 'Exploration (ε)', def: 'The chance the AI presses a random button instead of the one it thinks is best. It starts at 100% and shrinks each generation (ε decay).' },
  { term: 'Test run', def: 'After each generation, one run with no randomness at all. If it reaches the flag, the level is cleared.' },
  { term: 'Seed', def: 'The starting number for the random number generator. Same blocks + same seed always give the same result.' },
];
