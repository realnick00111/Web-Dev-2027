import type { SensorSet } from '@/lib/blocks/rewardBlocks';

export interface LevelSetup {
  sensors: SensorSet;
  starting: object;
  sliders: ('alpha' | 'epsDecay' | 'mutationRate' | 'population')[];
}

export interface Lesson {
  title: string;
  idea: string;
  body: string[];
  deeper: string[];
  tips: string[];
}

// Both levels start with: if character reached the flag, change reward by 100.
const FLAG_ONLY = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: 'controls_if',
      x: 24,
      y: 24,
      inputs: {
        IF0: { block: { type: 'sense_check', fields: { CHECK: 'reachFlag' } } },
        DO0: { block: { type: 'reward_change', inputs: { NUM: { shadow: { type: 'math_number', fields: { NUM: 100 } } } } } },
      },
    }],
  },
};

export const SETUPS: Record<number, LevelSetup> = {
  1: {
    sensors: {
      checks: ['reachFlag', 'closer', 'farther', 'hitWall', 'onGround'],
      readings: ['distance', 'prevDistance', 'x', 'height', 'step'],
      ahead: ['crate'],
    },
    starting: FLAG_ONLY,
    sliders: [],
  },
  2: {
    sensors: {
      checks: ['reachFlag', 'fellInPit', 'closer', 'farther', 'hitWall', 'onGround'],
      readings: ['distance', 'prevDistance', 'x', 'height', 'step'],
      ahead: ['pit', 'crate'],
    },
    starting: FLAG_ONLY,
    sliders: ['alpha', 'epsDecay'],
  },
  3: {
    sensors: {
      checks: ['reachFlag', 'fellInPit', 'closer', 'farther', 'hitWall', 'onGround'],
      readings: ['distance', 'prevDistance', 'x', 'height', 'step'],
      ahead: ['pit', 'crate'],
    },
    starting: FLAG_ONLY,
    sliders: ['alpha', 'epsDecay'],
  },
};

export const LESSONS: Record<number, Lesson> = {
  1: {
    title: 'Level 1: First Steps',
    idea: 'Reward programs and generations',
    body: [
      'Ten characters start out pressing buttons at random, and the reward program you build tells them what counts as good.',
      'Your program runs after every single move. Reward starts at 0, your blocks change it, and whatever it ends up as is what that move earned. You can use if blocks, loops, math and variables, just like real code.',
      'One character\'s run from start to finish is called an episode. All ten runs together make a generation. The characters share one table of notes, so whatever one of them learns, they all know.',
      'Give them a small reward for getting closer and see how much faster they learn.',
    ],
    deeper: [
      'This is Q-learning. For every tile (the "state") and every button (the "action"), the AI keeps a score Q(s, a): how much reward it expects if it presses that button there.',
      'After every step it nudges that score: Q[s][a] += α × (reward + γ × best Q of the next tile − Q[s][a]). α is how fast it learns, γ is how much it cares about the future.',
      'Early on it explores by pressing random buttons. Each generation it explores a bit less (ε goes down) and trusts its table more.',
    ],
    tips: [
      'One way: an if block with "character moved closer to the flag" that changes reward by 1.',
      'A shorter way with math: change reward by (distance to flag before this move − distance to flag). That is +1 for a step closer and −1 for a step away.',
      'If stepping closer earns points but stepping away costs nothing, they may learn to pace back and forth to farm points.',
      'Variables reset to 0 before every move, so use them for working things out, not for keeping score.',
    ],
  },
  2: {
    title: 'Level 2: Mind the Gap',
    idea: 'Penalties, loops and settings',
    body: [
      'Now there are pits. A character that falls in is out for the rest of the episode, so it collects no more reward.',
      'A penalty is just a negative reward. Change reward by −50 when a character falls in a pit and the AI learns to jump instead.',
      'There\'s a new sensor that looks ahead for pits. Put it inside a "count with i from 1 to 3" loop to check several tiles at once.',
      'You can also change two settings: the learning rate (α) and how fast exploring fades (ε decay).',
    ],
    deeper: [
      'A run that ends early is called a terminal state. There is no "future reward" after it, so the update uses just the reward: Q[s][a] += α × (reward − Q[s][a]).',
      'If ε decays too fast, the AI stops exploring before it finds the jump. If it decays too slowly, it wastes generations acting randomly. That trade-off is called exploration vs. exploitation.',
    ],
    tips: [
      'With only +100 at the flag, this level is very hard. Watch the chart to see why.',
      'Try a loop that gives a bonus for jumping when a pit is 1 or 2 tiles ahead. Sounds smart, right? Watch what happens: they learn to hop in place in front of the pit to farm the bonus. That\'s called reward hacking.',
      'Rewards for getting closer, a penalty for falling and +100 at the flag clear this level in about 8 generations.',
      'Try ε decay closer to 0.95 if they give up exploring too soon.',
    ],
  },
  3: {
    title: 'Level 3: Look Before You Leap',
    idea: 'Putting it all together',
    body: [
      'No new blocks this time. The level is longer, it has seven pits, and two of them come right after a stack of crates, so a jump at the wrong moment lands in the hole.',
      'Every pit is one more place where a random move ends the run. The characters need a reward program that pulls them forward and makes falling hurt.',
      'The program that cleared level 2 will clear this one too, just slower. Getting 3 stars takes a sharper program or better settings.',
    ],
    deeper: [
      'The further the flag is, the less likely a random character ever reaches it. That is why a reward that only comes at the end (a sparse reward) gets harder to learn from as levels get longer.',
      'Small rewards along the way (shaping) give the AI something to learn from on every move. The catch is that the AI chases whatever you reward, so shaping rewards have to point at what you actually want.',
    ],
    tips: [
      'Start from the program that cleared level 2 and see how many generations it takes here.',
      'A bigger pit penalty, or a small penalty for bumping into crates, changes what the characters care about. Try one change at a time.',
      'Exploring for fewer generations (a lower ε decay) can help once the reward program is good, because the characters stop taking random steps into pits sooner.',
      'The jump bonus from level 2 still gets hacked here. Watch for characters hopping in place.',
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
  { term: 'Reward program', def: 'The blocks you build. They run after every move and decide how much reward that move earned.' },
  { term: 'If block', def: 'Runs the blocks inside it only when its condition is true. "Else if" and "else" give it other paths to take.' },
  { term: 'Loop', def: 'Runs the blocks inside it more than once. "Repeat" runs them a set number of times. "Count with" also gives you a variable that counts up each time.' },
  { term: 'Variable', def: 'A named box that holds a number. In this game every variable starts at 0 before each move.' },
  { term: 'Sensor', def: 'A block that reads something about the character, like its distance to the flag or whether a pit is ahead.' },
  { term: 'Reward hacking', def: 'When the AI finds a way to collect reward that you never meant to give, like pacing back and forth to farm "moved closer" points.' },
  { term: 'Seed', def: 'The starting number for the random number generator. Same blocks + same seed always give the same result.' },
];
