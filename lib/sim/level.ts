import type { CharState, Level } from './types';

export interface Grid {
  width: number;
  height: number;
  solid: boolean[][];
  start: { x: number; y: number };
  flag: { x: number; y: number };
}

const cache = new WeakMap<Level, Grid>();

export function parseLevel(level: Level): Grid {
  const cached = cache.get(level);
  if (cached) return cached;
  const height = level.rows.length;
  const width = level.rows[0].length;
  let start: Grid['start'] | null = null;
  let flag: Grid['flag'] | null = null;
  const solid = level.rows.map((row, y) => {
    if (row.length !== width) throw new Error(`Level ${level.id}: row ${y} has length ${row.length}, expected ${width}`);
    return [...row].map((tile, x) => {
      if (tile === 'S') start = { x, y };
      if (tile === 'F') flag = { x, y };
      return tile === '#';
    });
  });
  if (!start) throw new Error(`Level ${level.id}: no start tile (S)`);
  if (!flag) throw new Error(`Level ${level.id}: no flag tile (F)`);
  const grid: Grid = { width, height, solid, start, flag };
  cache.set(level, grid);
  return grid;
}

export function isSolid(grid: Grid, x: number, y: number): boolean {
  if (x < 0 || x >= grid.width) return true;
  if (y < 0) return true;
  if (y >= grid.height) return false; // below the grid is a pit
  return grid.solid[y][x];
}

export function startState(level: Level): CharState {
  const { start } = parseLevel(level);
  return { x: start.x, y: start.y, jumpPhase: 0, alive: true, done: false };
}

// Only sideways distance counts, so jumping isn't "moving away".
export function distanceToFlag(level: Level, position: { x: number; y: number }): number {
  const { flag } = parseLevel(level);
  return Math.abs(flag.x - position.x);
}
