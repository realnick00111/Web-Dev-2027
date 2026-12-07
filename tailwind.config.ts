import type { Config } from 'tailwindcss';

// Colors are taken from the game world: dirt and grass from the ground tiles,
// sky from the level background, blue from the jumpers, orange from the test run.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#f6f1e7',
        ink: '#1e2933',
        muted: '#5b6570',
        line: '#ddd3c1',
        soil: '#3d2b1f',
        grass: { DEFAULT: '#5d9c2b', dark: '#467a1d' },
        sky: '#dcefff',
        jumper: { DEFAULT: '#2f63c9', dark: '#22489a' },
        flagrun: '#e8742a',
        star: '#e2a516',
        note: '#fbf5dc',
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        pixel: ['var(--font-pixel)', 'var(--font-body)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
