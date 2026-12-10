# Train the Jumpers

TSA High School Webmaster 2026 project draft. Players don't beat the platformer: they **train AI characters** to beat it, by building a reward program out of blocks: if / else if / else, loops, math, variables and sensors. The program runs after every move and decides what that move earned (Q-learning, levels 1 to 3). Score = how few generations it takes to clear the level.

See `../PLAN.md` for the full plan.

## Live site

- https://realnick00111.github.io/Web-Dev-2027/draft2/ is this version (built from `main`).
- https://realnick00111.github.io/Web-Dev-2027/draft1/ is the first draft (built from the `draft1` tag), with the simpler "when this happens, give points" blocks.

The GitHub Pages workflow builds both on every push to `main`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run test:sim   # headless check: trains every level with no graphics
npm run build      # production build
```

## Layout

| Folder | What's in it |
|---|---|
| `lib/sim/` | Game logic in pure TypeScript (no React/DOM): physics, seeded RNG, Q-learning, genetic algorithm, the reward program interpreter (`program.ts`), `createTrainer()` |
| `lib/blocks/` | Our Blockly blocks (reward + sensors), the toolbox, and blocks → reward program |
| `lib/progress.ts` | Best scores and saved blocks in `localStorage` |
| `levels/` | Level JSON files (`#` solid, `.` empty, `S` start, `F` flag) |
| `content/lessons.ts` | Lesson cards, per-level block setup, glossary |
| `components/` | Game screen: canvas, block editor, controls, chart, Q heatmap, lesson card, level tabs |
| `app/` | Pages: `/play/[levelId]`, `/learn` glossary. `/` forwards to level 1 (there's no landing page) |
| `scripts/headless.ts` | Integration check: generations to clear each level with "starter" and "good" blocks |

## Current headless results (seeded, repeatable)

Test programs live in `scripts/headless.ts`.

| Level | Starter (+100 at the flag) | If blocks | Math (distance before − distance) | Loop (jump bonus near pits) |
|---|---|---|---|---|
| 1 First Steps | 72 gens | 2 gens | 2 gens | 2 gens |
| 2 Mind the Gap | not cleared in 100 | 8 gens | 8 gens | not cleared in 100 (reward hacking) |
| 3 Look Before You Leap | not cleared in 100 | 24 gens | 24 gens | not cleared in 100 (reward hacking) |

## Look and feel

Colors come from the game itself (dirt, grass, sky, the blue jumpers, the orange test run). Body text is Atkinson Hyperlegible and titles use Pixelify Sans, both loaded with `next/font`. The genetic algorithm code in `lib/sim` is still there for a future level, but no level uses it right now.

## Not in the draft yet

Supabase login / leaderboards / server score checking, text-code mode, art and sound, mobile layout.
