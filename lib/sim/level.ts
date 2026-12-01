import type { CharState, Level } from './types';

/** Parsed, fast-lookup view of a Level. `#` solid, `.` empty, `S` start, `F` flag. */
export interface Grid {
  width: number;
  height: number;
  solid: boolean[][]; // solid[y][x]
  start: { x: number; y: number };
  flag: { x: number; y: number };
}

const cache = new WeakMap<Level, Grid>();

export function parseLevel(level: Level): Grid {
  const hit = cache.get(level);
  if (hit) return hit;
  const height = level.rows.length;
  const width = level.rows[0].length;
  let start: Grid['start'] | null = null;
  let flag: Grid['flag'] | null = null;
  const solid = level.rows.map((row, y) => {
    if (row.length !== width) throw new Error(`Level ${level.id}: row ${y} has length ${row.length}, expected ${width}`);
    return [...row].map((c, x) => {
      if (c === 'S') start = { x, y };
      if (c === 'F') flag = { x, y };
      return c === '#';
    });
  });
  if (!start) throw new Error(`Level ${level.id}: no start tile (S)`);
  if (!flag) throw new Error(`Level ${level.id}: no flag tile (F)`);
  const grid: Grid = { width, height, solid, start, flag };
  cache.set(level, grid);
  return grid;
}

export function isSolid(g: Grid, x: number, y: number): boolean {
  if (x < 0 || x >= g.width) return true; // side walls
  if (y < 0) return true; // ceiling
  if (y >= g.height) return false; // below the grid is open (pits)
  return g.solid[y][x];
}

export function startState(level: Level): CharState {
  const { start } = parseLevel(level);
  return { x: start.x, y: start.y, jumpPhase: 0, alive: true, done: false };
}

/** Horizontal distance (in tiles) from a character to the flag. Jumping doesn't count as moving away. */
export function distanceToFlag(level: Level, s: { x: number; y: number }): number {
  const { flag } = parseLevel(level);
  return Math.abs(flag.x - s.x);
}
