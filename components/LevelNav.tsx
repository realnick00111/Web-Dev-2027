'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearAllProgress, getBest, PROGRESS_EVENT, starsFor } from '@/lib/progress';
import { LEVELS } from '@/levels';

function useBestScores() {
  const [best, setBest] = useState<Record<number, number | null>>({});
  useEffect(() => {
    const load = () => setBest(Object.fromEntries(LEVELS.map((level) => [level.id, getBest(level.id)])));
    load();
    window.addEventListener(PROGRESS_EVENT, load);
    return () => window.removeEventListener(PROGRESS_EVENT, load);
  }, []);
  return best;
}

export default function LevelNav() {
  const path = usePathname().replace(/\/$/, '');
  const best = useBestScores();

  const tabClass = (active: boolean) =>
    `block rounded-t-md px-4 pb-2 pt-2 text-[15px] ${active ? 'bg-grass font-bold text-white' : 'text-paper/80 hover:bg-white/10 hover:text-paper'}`;

  return (
    <nav aria-label="Levels" className="flex flex-wrap gap-1">
      {LEVELS.map((level) => {
        const stars = starsFor(level, best[level.id] ?? null);
        return (
          <Link key={level.id} href={`/play/${level.id}`} className={tabClass(path.endsWith(`/play/${level.id}`))}>
            Level {level.id}: {level.name}
            {stars > 0 && <span className="ml-2 text-star" aria-label={`${stars} of 3 stars`}>{'★'.repeat(stars)}</span>}
          </Link>
        );
      })}
      <Link href="/learn" className={tabClass(path.endsWith('/learn'))}>Glossary</Link>
      <Link href="/references" className={tabClass(path.endsWith('/references'))}>References</Link>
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
