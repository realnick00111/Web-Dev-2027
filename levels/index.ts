import type { Level } from '@/lib/sim/types';
import l1 from './level-1.json';
import l2 from './level-2.json';
import l3 from './level-3.json';

export const LEVELS: Level[] = [l1 as Level, l2 as Level, l3 as Level];
export const getLevel = (id: number) => LEVELS.find((l) => l.id === id);
