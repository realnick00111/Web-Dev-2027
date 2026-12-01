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
  onDone?: () => void;
}

const hue = (i: number) => (i * 137) % 360;

export default function GameCanvas({ level, result, tickMs, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = parseLevel(level);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = g.width * TILE * dpr;
    canvas.height = g.height * TILE * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawLevel = () => {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(0, 0, g.width * TILE, g.height * TILE);
      for (let y = 0; y < g.height; y++) {
        for (let x = 0; x < g.width; x++) {
          if (!g.solid[y][x]) continue;
          const ground = y === g.height - 1;
          ctx.fillStyle = ground ? '#65a30d' : '#a16207';
          ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
          ctx.strokeStyle = ground ? '#3f6212' : '#713f12';
          ctx.strokeRect(x * TILE + 0.5, y * TILE + 0.5, TILE - 1, TILE - 1);
          if (!ground) { // crate cross
            ctx.beginPath();
            ctx.moveTo(x * TILE + 4, y * TILE + 4); ctx.lineTo(x * TILE + TILE - 4, y * TILE + TILE - 4);
            ctx.moveTo(x * TILE + TILE - 4, y * TILE + 4); ctx.lineTo(x * TILE + 4, y * TILE + TILE - 4);
            ctx.stroke();
          }
        }
      }
      // pits: dark gap in the floor row
      for (let x = 0; x < g.width; x++) {
        if (!g.solid[g.height - 1][x]) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x * TILE, (g.height - 1) * TILE, TILE, TILE);
        }
      }
      // start
      ctx.fillStyle = 'rgba(59,130,246,0.25)';
      ctx.fillRect(g.start.x * TILE, g.start.y * TILE, TILE, TILE);
      // flag
      const fx = g.flag.x * TILE, fy = g.flag.y * TILE;
      ctx.fillStyle = '#334155';
      ctx.fillRect(fx + 6, fy + 2, 3, TILE - 2);
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.moveTo(fx + 9, fy + 3); ctx.lineTo(fx + 26, fy + 9); ctx.lineTo(fx + 9, fy + 15);
      ctx.fill();
    };

    const drawChar = (x: number, y: number, color: string, alpha: number, outline = false) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      const px = x * TILE + 7, py = y * TILE + 7, s = TILE - 14;
      ctx.beginPath();
      ctx.roundRect(px, py, s, s, 5);
      ctx.fill();
      if (outline) { ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; }
      ctx.fillStyle = '#fff';
      ctx.fillRect(px + 4, py + 5, 4, 4);
      ctx.fillRect(px + s - 8, py + 5, 4, 4);
      ctx.globalAlpha = 1;
    };

    const drawTestRun = (path: CharState[], upTo: number) => {
      if (path.length < 2) return;
      ctx.strokeStyle = '#f97316';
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
      drawChar(end.x, end.y, '#f97316', 1, true);
    };

    if (!result) {
      drawLevel();
      drawChar(g.start.x, g.start.y, '#3b82f6', 1);
      return;
    }

    const frames = result.frames;
    const last = frames.length - 1;
    const tickMsSafe = Math.max(1, tickMs);
    let raf = 0;
    let startT: number | null = null;
    let finished = false;

    const render = (now: number) => {
      if (startT === null) startT = now;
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
          if (!finished) { finished = true; onDoneRef.current?.(); }
          return;
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [level, result, tickMs]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full rounded-lg border border-slate-300"
      style={{ aspectRatio: `${level.rows[0].length} / ${level.rows.length}` }}
    />
  );
}
