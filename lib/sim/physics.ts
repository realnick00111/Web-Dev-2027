import { distanceToFlag, isSolid, parseLevel } from './level';
import type { Action, CharState, GameEvent, Level } from './types';

export const JUMP_HEIGHT = 2;

// Up/down moves first, then sideways at the new height, so jump + right can clear a crate.
export function step(level: Level, current: CharState, action: Action): { next: CharState; events: GameEvent[] } {
  if (current.done) return { next: current, events: [] };
  const grid = parseLevel(level);
  const events: GameEvent[] = ['step'];
  let { x, y, jumpPhase } = current;

  const onGround = isSolid(grid, x, y + 1);
  if (action === 'jump' && onGround && jumpPhase === 0) jumpPhase = JUMP_HEIGHT;

  if (jumpPhase > 0) {
    if (isSolid(grid, x, y - 1)) jumpPhase = 0;
    else { y -= 1; jumpPhase -= 1; }
  } else if (!isSolid(grid, x, y + 1)) {
    y += 1;
  }

  const sideways = action === 'left' ? -1 : action === 'right' ? 1 : 0;
  if (sideways !== 0) {
    if (isSolid(grid, x + sideways, y)) events.push('hitWall');
    else x += sideways;
  }

  const next: CharState = { x, y, jumpPhase, alive: true, done: false };

  // Being in the floor row without a floor tile means falling into a pit.
  if (y >= grid.height - 1 && !isSolid(grid, x, y)) {
    next.alive = false;
    next.done = true;
    events.push('fellInPit');
    return { next, events };
  }

  if (x === grid.flag.x && y === grid.flag.y) {
    next.done = true;
    events.push('reachFlag');
    return { next, events };
  }

  const before = distanceToFlag(level, current);
  const after = distanceToFlag(level, next);
  if (after < before) events.push('closer');
  else if (after > before) events.push('farther');

  return { next, events };
}
