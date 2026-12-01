import Link from 'next/link';
import LevelList from '@/components/LevelList';

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">An AI learning game</p>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Train the Jumpers</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-700">
        You don&apos;t beat these levels. You teach AI characters to beat them. Every level starts with characters pressing
        buttons at random. Snap together reward blocks to tell them what &quot;good&quot; means, then watch them learn.
      </p>
      <p className="mt-2 max-w-2xl text-slate-700">
        Your score is how <b>few generations</b> it takes them to reach the flag.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/play/1" className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Start Level 1</Link>
        <Link href="/learn" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-50">Glossary</Link>
      </div>

      <h2 className="mb-3 mt-12 text-2xl font-bold">Levels</h2>
      <LevelList />

      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          ['1. Set rewards', 'Use blocks to give points for good things (reaching the flag) and take them away for bad things (falling in a pit).'],
          ['2. Train', 'Run a generation. The characters try, get rewarded, and update what they know.'],
          ['3. Clear the level', 'After each generation, one test run with no randomness tries the level. Reach the flag and you clear it.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl bg-white p-5 shadow-sm">
            <h3 className="font-bold">{t}</h3>
            <p className="mt-1 text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>

      <footer className="mt-12 text-xs text-slate-500">TSA High School Webmaster 2026 · Draft build</footer>
    </main>
  );
}
