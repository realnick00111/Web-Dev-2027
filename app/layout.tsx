import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import LevelNav, { ClearProgress } from '@/components/LevelNav';
import './globals.css';

// Atkinson Hyperlegible was designed by the Braille Institute for readers with low vision.
// Pixelify Sans is only for titles, to match the pixel look of the game.
// Both are stored in app/fonts so the build never has to download them.
const body = localFont({
  src: [
    { path: './fonts/atkinson-hyperlegible-latin-400-normal.woff2', weight: '400' },
    { path: './fonts/atkinson-hyperlegible-latin-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-body',
});
const pixel = localFont({
  src: [
    { path: './fonts/pixelify-sans-latin-500-normal.woff2', weight: '500' },
    { path: './fonts/pixelify-sans-latin-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-pixel',
});

export const metadata: Metadata = {
  title: 'Train the Jumpers',
  description: 'Train AI characters to beat a platformer, and learn how reinforcement learning works.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${pixel.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased">
        <header className="border-b-[6px] border-grass bg-soil text-paper">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end gap-x-10 gap-y-1 px-4 pt-3">
            <Link href="/play/1" className="pb-2.5 font-pixel text-2xl font-bold tracking-tight">
              Train the Jumpers
            </Link>
            <LevelNav />
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="mx-auto w-full max-w-7xl px-4 pb-6 pt-10 text-sm text-muted">
          Made for TSA High School Webmaster 2026-27. Your best scores are saved in this browser only.{' '}
          <ClearProgress />
        </footer>
      </body>
    </html>
  );
}
