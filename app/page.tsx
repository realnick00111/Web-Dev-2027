// There's no landing page: the site opens straight into Level 1.
// A meta refresh works on GitHub Pages, which can't do server redirects.
const target = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/play/1/`;

export default function Root() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <p>
        Opening <a href={target} className="font-bold text-jumper underline">Level 1</a>...
      </p>
    </main>
  );
}
