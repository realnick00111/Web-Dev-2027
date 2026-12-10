import type { Level } from '@/lib/sim/types';
import levelOne from './level-1.json';
import levelTwo from './level-2.json';
import levelThree from './level-3.json';

export const LEVELS: Level[] = [levelOne as Level, levelTwo as Level, levelThree as Level];
export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
