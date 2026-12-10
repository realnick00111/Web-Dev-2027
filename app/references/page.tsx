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
      <section className="mt-10">
        <h2 className="font-pixel text-2xl font-bold">AI reflection: Claude Opus 5.5</h2>
        <div className="mt-4 space-y-4">
          <p>We are building an AI learning website for high school students that uses a video game where the player writes code through multiple generations. Our team had already written machine learning logic manually, and we needed help implementing the Code.org block APIs. A constraint we told the AI as well is to only use TypeScript, CSS, HTML, and JavaScript for the scope of the project.</p>
          <p>We wanted high school students to experiment with machine learning even if they had never written code. For our first level, we needed a block editor where students could define what a character earns for each move. We used Code.org as a reference for how students would put those instructions together. AI was used to make this block editor.</p>
          <p>We used Claude as a coding assistant, mainly to create and debug parts of the block editor. We also used it to explore visual ideas to polish our website. Our team (humans) wrote the ML learning logic and chose the fonts, colors, and design scheme. The idea was also created entirely by humans.</p>
          <p>We asked Claude to help us write code that mirrors how Code.org&apos;s blocks work. In our finished activity, a student can combine an &quot;if&quot; block with the condition &quot;character moved closer to the flag&quot; and increase the reward by one. The blocks let the student express the rule. Our team&apos;s machine learning code uses the resulting reward to update what the characters learn.</p>
          <p>We wanted students to experiment with a learning system we understood well enough to explain ourselves. That is why we wrote the ML logic by hand, including how the characters learn from the rewards students assign. We used Claude for a specific part of development: drafting and debugging the interface students use to build those reward rules. We also used it as a visual aid and chose the final fonts, colors, and design scheme ourselves.</p>
          <p>To conclude, we used Claude to help with the familiar task and visual tasks of designing a block editor, while our team created the game and wrote the machine learning logic ourselves. Humans were still involved at every part of the programming.</p>
        </div>
      </section>
    </main>
  );
}
