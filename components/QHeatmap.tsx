'use client';

import { parseLevel } from '@/lib/sim/level';
import type { Level } from '@/lib/sim/types';

const ARROWS = ['←', '→', '↑', '•'];

export default function QHeatmap({ level, table }: { level: Level; table: Record<string, number[]> | null }) {
  const grid = parseLevel(level);
  const bestValues = table ? Object.values(table).map((scores) => Math.max(...scores)) : [];
  const biggest = Math.max(1, ...bestValues.map(Math.abs));

  return (
    <div>
      <div
        className="grid gap-px overflow-hidden rounded-md border border-line bg-line"
        style={{ gridTemplateColumns: `repeat(${grid.width}, minmax(0, 1fr))` }}
      >
        {level.rows.flatMap((row, y) =>
          [...row].map((_, x) => {
            if (grid.solid[y][x]) return <div key={`${x},${y}`} className="aspect-square bg-[#8a5a2b]" />;
            const scores = table?.[`${x},${y},0`];
            if (!scores) return <div key={`${x},${y}`} className="aspect-square bg-[#f4f9fd]" />;
            const best = Math.max(...scores);
            const bestMove = scores.indexOf(best);
            const strength = Math.min(1, Math.abs(best) / biggest);
            const background = best >= 0 ? `rgba(93,156,43,${0.1 + 0.8 * strength})` : `rgba(201,64,52,${0.1 + 0.8 * strength})`;
            return (
              <div
                key={`${x},${y}`}
                title={`tile (${x}, ${y})  ←${scores[0].toFixed(1)}  →${scores[1].toFixed(1)}  ↑${scores[2].toFixed(1)}  •${scores[3].toFixed(1)}`}
                className="flex aspect-square items-center justify-center text-[10px] font-bold leading-none text-ink"
                style={{ background }}
              >
                {scores.every((score) => score === 0) ? '' : ARROWS[bestMove]}
              </div>
            );
          }),
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        Each arrow is the move the AI thinks is best on that tile. Green tiles are where it expects a reward and red tiles are where it expects a penalty. Hover over a tile to see the exact numbers.
      </p>
    </div>
  );
}
