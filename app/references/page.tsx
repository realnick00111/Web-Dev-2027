export const metadata = { title: 'References | Train the Jumpers' };

const REFERENCES = [
  { tool: 'Next.js 14 (App Router) with React', use: 'Exported as a static site and hosted on GitHub Pages through GitHub Actions.' },
  { tool: 'TypeScript', use: 'Used throughout.' },
  { tool: 'Tailwind CSS', use: 'Styling, with a custom color palette taken from the game world.' },
  { tool: 'Blockly 11', use: 'The drag-and-drop block editor where players build the reward program.' },
  { tool: 'Recharts', use: 'The reward-per-generation chart.' },
  { tool: 'next/font/local', use: 'The bundled fonts, Atkinson Hyperlegible and Pixelify Sans (font files from Fontsource).' },
];

export default function References() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-pixel text-3xl font-bold">References</h1>
      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-ink">
            <th className="py-2 pr-4">Tool</th>
            <th className="py-2">What it&apos;s used for</th>
          </tr>
        </thead>
        <tbody>
          {REFERENCES.map((reference) => (
            <tr key={reference.tool} className="border-b border-line align-top">
              <td className="py-2 pr-4 font-bold">{reference.tool}</td>
              <td className="py-2">{reference.use}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
