import { notFound } from 'next/navigation';
import Game from '@/components/Game';
import { getLevel, LEVELS } from '@/levels';

export function generateStaticParams() {
  return LEVELS.map((level) => ({ levelId: String(level.id) }));
}

export default function PlayPage({ params }: { params: { levelId: string } }) {
  const level = getLevel(Number(params.levelId));
  if (!level) notFound();
  return <Game key={level.id} level={level} />;
}
