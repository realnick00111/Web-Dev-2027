import type { Level } from '@/lib/sim/types';
import levelOne from './level-1.json';
import levelTwo from './level-2.json';

export const LEVELS: Level[] = [levelOne as Level, levelTwo as Level];
export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
