// Browser-only progress storage. Every access is wrapped: storage can be blocked or empty.
import type { Level } from './sim/types';
import { LEVELS } from '@/levels';

// Draft 1 is on the same website and uses rlp.best.N, so this draft keeps its own best scores.
const BEST = (id: number) => `rlp.v2.best.${id}`;
const BLOCKS = (id: number) => `rlp.program.${id}`; // was rlp.blocks before the blocks became programs
const SEEN_LESSON = (id: number) => `rlp.v2.lesson.${id}`;

/**
 * Fired on window whenever saved progress changes, so the level tabs and the game screen can update.
 * `detail.cleared` is true when the player wiped all saved progress.
 */
export const PROGRESS_EVENT = 'rlp-progress';
export interface ProgressDetail { cleared: boolean }
const announce = (cleared = false) => {
  try {
    window.dispatchEvent(new CustomEvent<ProgressDetail>(PROGRESS_EVENT, { detail: { cleared } }));
  } catch { /* not in a browser */ }
};

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch { /* storage unavailable: progress just isn't kept */ }
}

/** Fewest generations this browser has cleared the level in, or null. */
export function getBest(levelId: number): number | null {
  const v = Number(read(BEST(levelId)));
  return Number.isFinite(v) && v > 0 ? v : null;
}

/** Saves a clear. Returns true if it's a new best. */
export function saveClear(levelId: number, generations: number): boolean {
  const best = getBest(levelId);
  if (best !== null && best <= generations) return false;
  write(BEST(levelId), String(generations));
  announce();
  return true;
}

export function starsFor(level: Level, generations: number | null): number {
  if (generations === null) return 0;
  if (!level.par) return 1;
  if (generations <= level.par.three) return 3;
  if (generations <= level.par.two) return 2;
  return 1;
}

export function loadBlocks(levelId: number): unknown | null {
  const v = read(BLOCKS(levelId));
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}
export function saveBlocks(levelId: number, state: unknown) {
  write(BLOCKS(levelId), JSON.stringify(state));
}
export function clearBlocks(levelId: number) {
  write(BLOCKS(levelId), null);
}

/** True the first time a level is opened in this browser, so its lesson shows once. */
export function firstVisit(levelId: number): boolean {
  if (read(SEEN_LESSON(levelId))) return false;
  write(SEEN_LESSON(levelId), '1');
  return true;
}

export function clearAllProgress() {
  for (const { id } of LEVELS) { write(BEST(id), null); write(BLOCKS(id), null); write(SEEN_LESSON(id), null); }
  announce(true);
}
