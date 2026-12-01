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
        className="grid gap-px rounded border border-slate-300 bg-slate-300"
        style={{ gridTemplateColumns: `repeat(${g.width}, minmax(0, 1fr))` }}
      >
        {level.rows.flatMap((row, y) =>
          [...row].map((_, x) => {
            if (g.solid[y][x]) return <div key={`${x},${y}`} className="aspect-square bg-amber-800" />;
            const q = table?.[`${x},${y},0`];
            if (!q) return <div key={`${x},${y}`} className="aspect-square bg-white" />;
            const best = Math.max(...q);
            const a = q.indexOf(best);
            const k = Math.min(1, Math.abs(best) / maxAbs);
            const bg = best >= 0 ? `rgba(22,163,74,${0.1 + 0.8 * k})` : `rgba(220,38,38,${0.1 + 0.8 * k})`;
            return (
              <div
                key={`${x},${y}`}
                title={`tile (${x}, ${y})  ←${q[0].toFixed(1)}  →${q[1].toFixed(1)}  ↑${q[2].toFixed(1)}  •${q[3].toFixed(1)}`}
                className="flex aspect-square items-center justify-center text-[10px] font-bold leading-none text-slate-900"
                style={{ background: bg }}
              >
                {q.every((v) => v === 0) ? '' : ARROWS[a]}
              </div>
            );
          }),
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Arrows = the best action the AI has found on each tile. Green = expects reward, red = expects penalty. Hover a tile for exact values.
      </p>
    </div>
  );
}
