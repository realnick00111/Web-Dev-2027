# Train the Jumpers (Draft 1)

TSA High School Webmaster 2026 project draft. Players don't beat the platformer: they **train AI characters** to beat it, using reward blocks (Q-learning, levels 1 and 2). Score = how few generations it takes to clear the level.

See `../PLAN.md` for the full plan.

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
| `lib/sim/` | Game logic in pure TypeScript (no React/DOM): physics, seeded RNG, Q-learning, genetic algorithm, `createTrainer()` |
| `lib/blocks/` | Blockly block definitions and blocks → rules conversion |
| `lib/progress.ts` | Best scores and saved blocks in `localStorage` |
| `levels/` | Level JSON files (`#` solid, `.` empty, `S` start, `F` flag) |
| `content/lessons.ts` | Lesson cards, per-level block setup, glossary |
| `components/` | Game screen: canvas, block editor, controls, chart, Q heatmap, lesson card, level tabs |
| `app/` | Pages: `/play/[levelId]`, `/learn` glossary. `/` forwards to level 1 (there's no landing page) |
| `scripts/headless.ts` | Integration check: generations to clear each level with "starter" and "good" blocks |

## Current headless results (seeded, repeatable)

| Level | Starter blocks | Good blocks |
|---|---|---|
| 1 First Steps | 72 gens | 2 gens |
| 2 Mind the Gap | not cleared in 100 | 8 gens |

## Look and feel

Colors come from the game itself (dirt, grass, sky, the blue jumpers, the orange test run). Body text is Atkinson Hyperlegible and titles use Pixelify Sans, both loaded with `next/font`. The genetic algorithm code in `lib/sim` is still there for a future level, but no level uses it right now.

## Not in the draft yet

Supabase login / leaderboards / server score checking, text-code mode, art and sound, mobile layout, more levels.
