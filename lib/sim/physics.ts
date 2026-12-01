import { distanceToFlag, isSolid, parseLevel } from './level';
import type { Action, CharState, GameEvent, Level } from './types';

export const JUMP_HEIGHT = 2;

/**
 * One tick of grid physics. Vertical movement first (rise / fall), then
 * horizontal at the new height, so jump+right can clear a 1-tile crate.
 */
export function step(level: Level, s: CharState, a: Action): { next: CharState; events: GameEvent[] } {
  if (s.done) return { next: s, events: [] };
  const g = parseLevel(level);
  const events: GameEvent[] = ['step'];
  let { x, y, jumpPhase } = s;

  const onGround = isSolid(g, x, y + 1);
  if (a === 'jump' && onGround && jumpPhase === 0) jumpPhase = JUMP_HEIGHT;

  // Vertical
  if (jumpPhase > 0) {
    if (isSolid(g, x, y - 1)) jumpPhase = 0; // bonk on ceiling
    else { y -= 1; jumpPhase -= 1; }
  } else if (!isSolid(g, x, y + 1)) {
    y += 1; // gravity
  }

  // Horizontal
  const dx = a === 'left' ? -1 : a === 'right' ? 1 : 0;
  if (dx !== 0) {
    if (isSolid(g, x + dx, y)) events.push('hitWall');
    else x += dx;
  }

  const next: CharState = { x, y, jumpPhase, alive: true, done: false };

  // The bottom row is the floor row: being in it means you dropped into a pit.
  if (y >= g.height - 1 && !isSolid(g, x, y)) {
    next.alive = false;
    next.done = true;
    events.push('fellInPit');
    return { next, events };
  }

  if (x === g.flag.x && y === g.flag.y) {
    next.done = true;
    events.push('reachFlag');
    return { next, events };
  }

  const before = distanceToFlag(level, s);
  const after = distanceToFlag(level, next);
  if (after < before) events.push('closer');
  else if (after > before) events.push('farther');

  return { next, events };
}
