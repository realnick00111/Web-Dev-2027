import Link from 'next/link';
import { GLOSSARY } from '@/content/lessons';

export const metadata = { title: 'Glossary | Train the Jumpers' };

export default function Learn() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-pixel text-3xl font-bold">Glossary</h1>
      <p className="mt-2 text-lg text-muted">Every word the game uses, in plain language.</p>
      <dl className="mt-6 space-y-5">
        {GLOSSARY.map((g) => (
          <div key={g.term} className="border-b border-line pb-5">
            <dt className="text-lg font-bold">{g.term}</dt>
            <dd className="mt-1 leading-relaxed">{g.def}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8">
        <Link href="/play/1" className="font-bold text-jumper underline decoration-2 underline-offset-4">Back to level 1</Link>
      </p>
    </main>
  );
}
