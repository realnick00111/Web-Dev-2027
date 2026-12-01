'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LESSONS } from '@/content/lessons';
import { clearAllProgress, getBest, starsFor } from '@/lib/progress';
import { LEVELS } from '@/levels';

export default function LevelList() {
  const [best, setBest] = useState<Record<number, number | null>>({});
  const load = () => setBest(Object.fromEntries(LEVELS.map((l) => [l.id, getBest(l.id)])));
  useEffect(load, []);

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {LEVELS.map((l) => {
          const b = best[l.id] ?? null;
          const stars = starsFor(l, b);
          return (
            <Link key={l.id} href={`/play/${l.id}`} className="block rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Level {l.id} · {l.method === 'q' ? 'Q-learning' : 'Genetic algorithm'}
              </p>
              <h3 className="mt-1 text-xl font-bold">{l.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{LESSONS[l.id].idea}</p>
              <p className="mt-3 text-sm">
                <span className="text-amber-500">{'★'.repeat(stars)}</span>
                <span className="text-slate-300">{'★'.repeat(3 - stars)}</span>
                <span className="ml-2 text-slate-600">{b === null ? 'Not cleared yet' : `Best: ${b} generation${b === 1 ? '' : 's'}`}</span>
              </p>
            </Link>
          );
        })}
      </div>
      <button
        onClick={() => { clearAllProgress(); load(); }}
        className="mt-3 text-xs text-slate-500 hover:underline"
      >
        Clear my progress
      </button>
    </div>
  );
}
