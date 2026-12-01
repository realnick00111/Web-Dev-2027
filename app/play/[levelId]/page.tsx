import { notFound } from 'next/navigation';
import Game from '@/components/Game';
import { getLevel, LEVELS } from '@/levels';

export function generateStaticParams() {
  return LEVELS.map((l) => ({ levelId: String(l.id) }));
}

export default function PlayPage({ params }: { params: { levelId: string } }) {
  const level = getLevel(Number(params.levelId));
  if (!level) notFound();
  // key: remount the game (fresh trainer, lesson card) when moving to another level
  return <Game key={level.id} level={level} />;
}
