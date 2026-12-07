// Browser-only progress storage. Every access is wrapped: storage can be blocked or empty.
import type { Level } from './sim/types';
import { LEVELS } from '@/levels';

const BEST = (id: number) => `rlp.best.${id}`;
/** Fired on window whenever best scores change, so the level tabs can update their stars. */
export const PROGRESS_EVENT = 'rlp-progress';
const announce = () => { try { window.dispatchEvent(new Event(PROGRESS_EVENT)); } catch { /* not in a browser */ } };
const BLOCKS = (id: number) => `rlp.program.${id}`; // was rlp.blocks before the blocks became programs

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

export function clearAllProgress() {
  for (const { id } of LEVELS) { write(BEST(id), null); write(BLOCKS(id), null); }
  announce();
}
