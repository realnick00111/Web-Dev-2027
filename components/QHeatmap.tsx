'use client';

import { parseLevel } from '@/lib/sim/level';
import type { Level } from '@/lib/sim/types';

const ARROWS = ['←', '→', '↑', '•']; // left, right, jump, wait

/** Best action per tile (standing, not mid-jump), colored by how good the AI thinks that tile is. */
export default function QHeatmap({ level, table }: { level: Level; table: Record<string, number[]> | null }) {
  const g = parseLevel(level);
  const values = table ? Object.values(table).map((q) => Math.max(...q)) : [];
  const maxAbs = Math.max(1, ...values.map(Math.abs));

  return (
    <div>
      <div
        className="grid gap-px overflow-hidden rounded-md border border-line bg-line"
        style={{ gridTemplateColumns: `repeat(${g.width}, minmax(0, 1fr))` }}
      >
        {level.rows.flatMap((row, y) =>
          [...row].map((_, x) => {
            if (g.solid[y][x]) return <div key={`${x},${y}`} className="aspect-square bg-[#8a5a2b]" />;
            const q = table?.[`${x},${y},0`];
            if (!q) return <div key={`${x},${y}`} className="aspect-square bg-[#f4f9fd]" />;
            const best = Math.max(...q);
            const a = q.indexOf(best);
            const k = Math.min(1, Math.abs(best) / maxAbs);
            const bg = best >= 0 ? `rgba(93,156,43,${0.1 + 0.8 * k})` : `rgba(201,64,52,${0.1 + 0.8 * k})`;
            return (
              <div
                key={`${x},${y}`}
                title={`tile (${x}, ${y})  ←${q[0].toFixed(1)}  →${q[1].toFixed(1)}  ↑${q[2].toFixed(1)}  •${q[3].toFixed(1)}`}
                className="flex aspect-square items-center justify-center text-[10px] font-bold leading-none text-ink"
                style={{ background: bg }}
              >
                {q.every((v) => v === 0) ? '' : ARROWS[a]}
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
