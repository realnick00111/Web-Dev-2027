import type { Level } from './sim/types';
import { LEVELS } from '@/levels';

// Draft 1 is on the same site and uses rlp.best.N, so these keys are different.
const bestKey = (levelId: number) => `rlp.v2.best.${levelId}`;
const blocksKey = (levelId: number) => `rlp.program.${levelId}`;
const lessonKey = (levelId: number) => `rlp.v2.lesson.${levelId}`;

export const PROGRESS_EVENT = 'rlp-progress';
export interface ProgressDetail { cleared: boolean }
const announceChange = (cleared = false) => {
  try {
    window.dispatchEvent(new CustomEvent<ProgressDetail>(PROGRESS_EVENT, { detail: { cleared } }));
  } catch {}
};

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {}
}

export function getBest(levelId: number): number | null {
  const saved = Number(read(bestKey(levelId)));
  return Number.isFinite(saved) && saved > 0 ? saved : null;
}

export function saveClear(levelId: number, generations: number): boolean {
  const best = getBest(levelId);
  if (best !== null && best <= generations) return false;
  write(bestKey(levelId), String(generations));
  announceChange();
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
  const saved = read(blocksKey(levelId));
  if (!saved) return null;
  try { return JSON.parse(saved); } catch { return null; }
}
export function saveBlocks(levelId: number, state: unknown) {
  write(blocksKey(levelId), JSON.stringify(state));
}
export function clearBlocks(levelId: number) {
  write(blocksKey(levelId), null);
}

export function firstVisit(levelId: number): boolean {
  if (read(lessonKey(levelId))) return false;
  write(lessonKey(levelId), '1');
  return true;
}

export function clearAllProgress() {
  for (const { id } of LEVELS) { write(bestKey(id), null); write(blocksKey(id), null); write(lessonKey(id), null); }
  announceChange(true);
}
