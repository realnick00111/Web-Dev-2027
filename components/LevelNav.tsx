'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearAllProgress, getBest, PROGRESS_EVENT, starsFor } from '@/lib/progress';
import { LEVELS } from '@/levels';

function useBestScores() {
  const [best, setBest] = useState<Record<number, number | null>>({});
  useEffect(() => {
    const load = () => setBest(Object.fromEntries(LEVELS.map((l) => [l.id, getBest(l.id)])));
    load();
    window.addEventListener(PROGRESS_EVENT, load);
    return () => window.removeEventListener(PROGRESS_EVENT, load);
  }, []);
  return best;
}

export default function LevelNav() {
  const path = usePathname().replace(/\/$/, '');
  const best = useBestScores();

  const tab = (active: boolean) =>
    `block rounded-t-md px-4 pb-2 pt-2 text-[15px] ${active ? 'bg-grass font-bold text-white' : 'text-paper/80 hover:bg-white/10 hover:text-paper'}`;

  return (
    <nav aria-label="Levels" className="flex flex-wrap gap-1">
      {LEVELS.map((l) => {
        const stars = starsFor(l, best[l.id] ?? null);
        return (
          <Link key={l.id} href={`/play/${l.id}`} className={tab(path.endsWith(`/play/${l.id}`))}>
            Level {l.id}: {l.name}
            {stars > 0 && <span className="ml-2 text-star" aria-label={`${stars} of 3 stars`}>{'★'.repeat(stars)}</span>}
          </Link>
        );
      })}
      <Link href="/learn" className={tab(path.endsWith('/learn'))}>Glossary</Link>
    </nav>
  );
}

export function ClearProgress() {
  return (
    <button
      onClick={() => { if (confirm('Clear your best scores and saved blocks for every level?')) clearAllProgress(); }}
      className="underline decoration-line underline-offset-2 hover:text-ink"
    >
      Clear saved progress
    </button>
  );
}
