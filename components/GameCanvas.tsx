'use client';

import { useEffect, useRef } from 'react';
import { parseLevel } from '@/lib/sim/level';
import type { CharState, GenerationResult, Level } from '@/lib/sim/types';

const TILE = 32;

interface Props {
  level: Level;
  result: GenerationResult | null;
  /** Milliseconds per tick during replay. */
  tickMs: number;
  /** Bump this to jump to the end of the current replay. */
  skip?: number;
  onDone?: () => void;
}

const hue = (i: number) => (i * 137) % 360;

export default function GameCanvas({ level, result, tickMs, skip = 0, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const skipRef = useRef(false);
  const firstSkip = useRef(skip);

  useEffect(() => {
    if (skip !== firstSkip.current) skipRef.current = true;
  }, [skip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = parseLevel(level);
    const ctx = canvas.getContext('2d')!;

    // Draw at the size the canvas is shown at (it grows in full screen), so it stays sharp.
    // Everything below draws in level units: one tile = TILE.
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth || g.width * TILE;
      const cssH = canvas.clientHeight || g.height * TILE;
      const w = Math.max(1, Math.round(cssW * dpr));
      const h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(w / (g.width * TILE), 0, 0, h / (g.height * TILE), 0, 0);
    };
    fit();

    const W = g.width * TILE, H = g.height * TILE;

    // Sky, plus a few clouds placed from the level seed so each level always looks the same.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#b9dcf5');
    sky.addColorStop(1, '#e6f3fc');
    let cs = level.seed;
    const rand = () => ((cs = (cs * 16807) % 2147483647) / 2147483647);
    const clouds = Array.from({ length: Math.max(2, Math.round(g.width / 9)) }, (_, i) => ({
      x: (i + 0.2 + rand() * 0.6) * (W / Math.max(2, Math.round(g.width / 9))),
      y: TILE * (0.8 + rand() * 2.2),
      r: TILE * (0.45 + rand() * 0.3),
    }));

    const drawCloud = (cx: number, cy: number, r: number) => {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.9, cy + r * 0.25, r * 0.75, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.9, cy + r * 0.3, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawLevel = () => {
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      clouds.forEach((c) => drawCloud(c.x, c.y, c.r));

      for (let y = 0; y < g.height; y++) {
        for (let x = 0; x < g.width; x++) {
          if (!g.solid[y][x]) continue;
          const px = x * TILE, py = y * TILE;
          const ground = y === g.height - 1;
          if (ground) {
            // dirt with a grass top, and a darker side where the ground meets a pit
            ctx.fillStyle = '#8a5a2b';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#7a4e24';
            ctx.fillRect(px + 6, py + 16, 4, 4);
            ctx.fillRect(px + 20, py + 23, 4, 4);
            ctx.fillStyle = '#5d9c2b';
            ctx.fillRect(px, py, TILE, 8);
            ctx.fillStyle = '#467a1d';
            ctx.fillRect(px, py + 8, TILE, 2);
            if (!g.solid[y][x - 1] && x > 0) ctx.fillRect(px, py, 3, TILE);
            if (!g.solid[y][x + 1] && x < g.width - 1) ctx.fillRect(px + TILE - 3, py, 3, TILE);
          } else {
            // wooden crate
            ctx.fillStyle = '#c0843d';
            ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
            ctx.strokeStyle = '#6e4419';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
            ctx.beginPath();
            ctx.moveTo(px + 4, py + 4); ctx.lineTo(px + TILE - 4, py + TILE - 4);
            ctx.moveTo(px + TILE - 4, py + 4); ctx.lineTo(px + 4, py + TILE - 4);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        }
      }
      // pits: a dark hole in the floor row
      for (let x = 0; x < g.width; x++) {
        if (!g.solid[g.height - 1][x]) {
          const pit = ctx.createLinearGradient(0, (g.height - 1) * TILE, 0, H);
          pit.addColorStop(0, '#2a1d14');
          pit.addColorStop(1, '#0d0907');
          ctx.fillStyle = pit;
          ctx.fillRect(x * TILE, (g.height - 1) * TILE, TILE, TILE);
        }
      }
      // start pad
      ctx.fillStyle = 'rgba(47,99,201,0.18)';
      ctx.fillRect(g.start.x * TILE + 2, g.start.y * TILE + TILE - 5, TILE - 4, 5);
      // flag
      const fx = g.flag.x * TILE, fy = g.flag.y * TILE;
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(fx + 7, fy - 10, 3, TILE + 10);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(fx + 8.5, fy - 11, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8742a';
      ctx.beginPath();
      ctx.moveTo(fx + 10, fy - 7); ctx.lineTo(fx + 28, fy - 1); ctx.lineTo(fx + 10, fy + 6);
      ctx.fill();
    };

    const drawChar = (x: number, y: number, color: string, alpha: number, outline = false) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      const px = x * TILE + 7, py = y * TILE + 7, s = TILE - 14;
      ctx.beginPath();
      ctx.roundRect(px, py, s, s, 5);
      ctx.fill();
      if (outline) { ctx.strokeStyle = '#1e2933'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; }
      ctx.fillStyle = '#fff';
      ctx.fillRect(px + 4, py + 5, 4, 4);
      ctx.fillRect(px + s - 8, py + 5, 4, 4);
      ctx.globalAlpha = 1;
    };

    const drawTestRun = (path: CharState[], upTo: number) => {
      if (path.length < 2) return;
      ctx.strokeStyle = '#e8742a';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      path.slice(0, upTo + 1).forEach((s, i) => {
        const px = s.x * TILE + TILE / 2, py = s.y * TILE + TILE / 2;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
      const end = path[Math.min(upTo, path.length - 1)];
      drawChar(end.x, end.y, '#e8742a', 1, true);
    };

    if (!result) {
      const drawStill = () => {
        drawLevel();
        drawChar(g.start.x, g.start.y, '#2f63c9', 1);
      };
      drawStill();
      const ro = new ResizeObserver(() => { fit(); drawStill(); });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    const frames = result.frames;
    const last = frames.length - 1;
    const tickMsSafe = Math.max(1, tickMs);
    skipRef.current = false; // a new replay starts from the beginning
    let raf = 0;
    let startT: number | null = null;
    let finished = false;
    let running = true;
    let lastNow = 0;

    const render = (now: number) => {
      lastNow = now;
      if (startT === null) startT = now;
      if (skipRef.current) {
        // Move the clock so this frame is the end of the replay, with the whole test run drawn.
        skipRef.current = false;
        startT = now - (last + result.testRun.length / 1.5 + 1) * tickMsSafe;
      }
      const t = (now - startT) / tickMsSafe; // fractional tick
      const i = Math.min(Math.floor(t), last);
      const f = Math.min(t - i, 1);
      drawLevel();
      const a = frames[i], b = frames[Math.min(i + 1, last)];
      a.forEach((s, c) => {
        const n = b[c];
        const x = s.x + (n.x - s.x) * (s.done ? 0 : f);
        const y = s.y + (n.y - s.y) * (s.done ? 0 : f);
        const dead = !s.alive;
        drawChar(x, y, dead ? '#ef4444' : `hsl(${hue(c)} 70% 50%)`, dead ? 0.25 : 0.75);
      });
      if (i >= last) {
        // Replay done: show the test run (no randomness) on top.
        const tt = Math.floor((t - last) * 1.5);
        drawTestRun(result.testRun, Math.max(0, tt));
        if (tt >= result.testRun.length - 1) {
          running = false;
          if (!finished) { finished = true; onDoneRef.current?.(); }
          return;
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    // Resizing clears the canvas. While the replay runs the next frame redraws it;
    // after it ends, draw the final frame again.
    const ro = new ResizeObserver(() => {
      fit();
      if (!running && startT !== null) render(lastNow);
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [level, result, tickMs]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full rounded-md border-[3px] border-ink"
      style={{ aspectRatio: `${level.rows[0].length} / ${level.rows.length}` }}
    />
  );
}
