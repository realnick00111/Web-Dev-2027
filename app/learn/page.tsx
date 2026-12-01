import Link from 'next/link';
import { GLOSSARY } from '@/content/lessons';

export const metadata = { title: 'Glossary · Train the Jumpers' };

export default function Learn() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm text-blue-700 hover:underline">← Home</Link>
      <h1 className="mt-2 text-3xl font-bold">Glossary</h1>
      <p className="mt-2 text-slate-600">Every word the game uses, in plain language.</p>
      <dl className="mt-6 divide-y divide-slate-200 rounded-xl bg-white shadow-sm">
        {GLOSSARY.map((g) => (
          <div key={g.term} className="p-4">
            <dt className="font-semibold">{g.term}</dt>
            <dd className="mt-1 text-slate-700">{g.def}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
