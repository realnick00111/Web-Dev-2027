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
  3: {
    measures: ['distance', 'reachedFlag', 'fellInPit', 'stepsUsed'],
    starting: [{ a: 'reachedFlag', n: 100 }],
    toolbox: [
      { a: 'reachedFlag', n: 100 },
      { a: 'distance', n: 2 },
      { a: 'fellInPit', n: -10 },
      { a: 'stepsUsed', n: -0.1 },
    ],
    sliders: ['mutationRate', 'population'],
  },
};

export const LESSONS: Record<number, Lesson> = {
  1: {
    title: 'Level 1: First Steps',
    idea: 'Reward, episode, generation',
    body: [
      "You don't play this level. You teach. Ten characters start out pressing buttons at random. Your job is to tell them what counts as \"good\" by handing out rewards.",
      'Each character\'s run from start to finish is called an episode. A batch of runs together is a generation. After every generation, all ten characters share what they learned in one table of notes.',
      'Right now the only reward is +100 for reaching the flag. That\'s hard to find by accident. Try adding a small reward for moving closer to the flag, and see how much faster they learn.',
    ],
    deeper: [
      'This is Q-learning. For every tile (the "state") and every button (the "action"), the AI keeps a score Q(s, a): how much reward it expects if it presses that button there.',
      'After every step it nudges that score: Q[s][a] += α × (reward + γ × best Q of the next tile − Q[s][a]). α is how fast it learns, γ is how much it cares about the future.',
      'Early on it explores (random buttons). Each generation it explores a bit less (ε goes down) and trusts its table more.',
    ],
    tips: [
      'Small rewards that point the way ("closer" +1) help a lot.',
      'Careful: if stepping closer earns points but stepping away costs nothing, they can learn to pace back and forth to farm points. Add "moves away" −1 to stop that.',
      'Clearing = one test run with no randomness reaches the flag.',
    ],
  },
  2: {
    title: 'Level 2: Mind the Gap',
    idea: 'Penalties, runs that end early, settings',
    body: [
      'Now there are pits. A character that falls in is out for the rest of the episode, so it collects no more reward.',
      'Penalties are just negative rewards. Telling the AI that falling in a pit is bad (−50) teaches it to jump instead.',
      'You can also change two settings: the learning rate (α) and how fast exploring fades (ε decay).',
    ],
    deeper: [
      'A run that ends early is called a terminal state. There is no "future reward" after it, so the update uses just the reward: Q[s][a] += α × (reward − Q[s][a]).',
      'If ε decays too fast, the AI stops exploring before it finds the jump. Too slow, and it wastes generations acting randomly. That trade-off is called exploration vs. exploitation.',
    ],
    tips: [
      'Only +100 at the flag is very hard here. Watch the chart to see why.',
      'Stuck pacing in front of a pit? That\'s reward hacking: back-and-forth still earns "closer" points. Make "moves away" cost as much as "closer" pays.',
      'Try ε decay closer to 0.95 if they give up exploring too soon.',
    ],
  },
  3: {
    title: 'Level 3: Survival of the Fittest',
    idea: 'Evolution vs. learning, fitness, mutation',
    body: [
      'This level uses a different kind of AI: a genetic algorithm. Each character is born with a fixed list of moves (its genome). It doesn\'t look around. It just plays its list.',
      'After each generation, you score every character with fitness blocks. The best 4 survive unchanged. The rest are children: two good parents\' move lists cut and joined, plus a few random changes (mutations).',
      'Think about it: Q-learning learned what to do on each tile. This evolves a memorized list. Would that list still work if the level changed?',
    ],
    deeper: [
      'Selection: the top half are parents. Crossover: pick a random cut point, take parent A\'s moves before it and parent B\'s after it. Mutation: each move has a small chance (the mutation rate) of being replaced by a random one.',
      'The best genome is kept forever (elitism), so the best fitness never goes down. A higher mutation rate explores more but can break good move lists.',
      'Answer: no. A memorized list fails on a new layout. Q-learning\'s table reacts to where the character is, which is why it generalizes better.',
    ],
    tips: ['Fitness only for reaching the flag gives evolution nothing to climb. Reward distance too.', 'Population and mutation rate change how fast it evolves.'],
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
  { term: 'Genetic algorithm (GA)', def: 'An AI inspired by evolution: keep the best, breed them, add random mutations, repeat.' },
  { term: 'Genome', def: 'In this game, a character\'s fixed list of moves, one per step.' },
  { term: 'Fitness', def: 'The score a genetic algorithm uses to decide who survives and who gets to be a parent.' },
  { term: 'Elite', def: 'The top characters that are copied into the next generation unchanged.' },
  { term: 'Crossover', def: 'Making a child by cutting two parents\' move lists at the same point and joining the halves.' },
  { term: 'Mutation', def: 'A random change to a move in a child\'s list. The mutation rate is the chance each move changes.' },
  { term: 'Seed', def: 'The starting number for the random number generator. Same blocks + same seed always give the same result.' },
];
