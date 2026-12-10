'use client';

import { useEffect, useRef } from 'react';
import { parseLevel } from '@/lib/sim/level';
import type { CharState, GenerationResult, Level } from '@/lib/sim/types';

const TILE = 32;

interface Props {
  level: Level;
  result: GenerationResult | null;
  tickMs: number;
  skip?: number;
  onDone?: () => void;
}

const characterHue = (index: number) => (index * 137) % 360;

export default function GameCanvas({ level, result, tickMs, skip = 0, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const skipRequested = useRef(false);
  const initialSkip = useRef(skip);

  useEffect(() => {
    if (skip !== initialSkip.current) skipRequested.current = true;
  }, [skip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const grid = parseLevel(level);
    const ctx = canvas.getContext('2d')!;

    // Match the canvas to its on-screen size so it stays sharp in full screen. Drawing below uses tile units.
    const fitToScreen = () => {
      const pixelRatio = window.devicePixelRatio || 1;
      const shownWidth = canvas.clientWidth || grid.width * TILE;
      const shownHeight = canvas.clientHeight || grid.height * TILE;
      const width = Math.max(1, Math.round(shownWidth * pixelRatio));
      const height = Math.max(1, Math.round(shownHeight * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(width / (grid.width * TILE), 0, 0, height / (grid.height * TILE), 0, 0);
    };
    fitToScreen();

    const levelWidth = grid.width * TILE, levelHeight = grid.height * TILE;

    const sky = ctx.createLinearGradient(0, 0, 0, levelHeight);
    sky.addColorStop(0, '#b9dcf5');
    sky.addColorStop(1, '#e6f3fc');
    // Clouds come from the level seed so a level always looks the same.
    let cloudSeed = level.seed;
    const random = () => ((cloudSeed = (cloudSeed * 16807) % 2147483647) / 2147483647);
    const cloudCount = Math.max(2, Math.round(grid.width / 9));
    const clouds = Array.from({ length: cloudCount }, (_, index) => ({
      x: (index + 0.2 + random() * 0.6) * (levelWidth / cloudCount),
      y: TILE * (0.8 + random() * 2.2),
      radius: TILE * (0.45 + random() * 0.3),
    }));

    const drawCloud = (x: number, y: number, radius: number) => {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.arc(x + radius * 0.9, y + radius * 0.25, radius * 0.75, 0, Math.PI * 2);
      ctx.arc(x - radius * 0.9, y + radius * 0.3, radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawLevel = () => {
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, levelWidth, levelHeight);
      clouds.forEach((cloud) => drawCloud(cloud.x, cloud.y, cloud.radius));

      for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) {
          if (!grid.solid[y][x]) continue;
          const left = x * TILE, top = y * TILE;
          if (y === grid.height - 1) {
            ctx.fillStyle = '#8a5a2b';
            ctx.fillRect(left, top, TILE, TILE);
            ctx.fillStyle = '#7a4e24';
            ctx.fillRect(left + 6, top + 16, 4, 4);
            ctx.fillRect(left + 20, top + 23, 4, 4);
            ctx.fillStyle = '#5d9c2b';
            ctx.fillRect(left, top, TILE, 8);
            ctx.fillStyle = '#467a1d';
            ctx.fillRect(left, top + 8, TILE, 2);
            if (!grid.solid[y][x - 1] && x > 0) ctx.fillRect(left, top, 3, TILE);
            if (!grid.solid[y][x + 1] && x < grid.width - 1) ctx.fillRect(left + TILE - 3, top, 3, TILE);
          } else {
            ctx.fillStyle = '#c0843d';
            ctx.fillRect(left + 1, top + 1, TILE - 2, TILE - 2);
            ctx.strokeStyle = '#6e4419';
            ctx.lineWidth = 2;
            ctx.strokeRect(left + 2, top + 2, TILE - 4, TILE - 4);
            ctx.beginPath();
            ctx.moveTo(left + 4, top + 4); ctx.lineTo(left + TILE - 4, top + TILE - 4);
            ctx.moveTo(left + TILE - 4, top + 4); ctx.lineTo(left + 4, top + TILE - 4);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        }
      }
      for (let x = 0; x < grid.width; x++) {
        if (!grid.solid[grid.height - 1][x]) {
          const pit = ctx.createLinearGradient(0, (grid.height - 1) * TILE, 0, levelHeight);
          pit.addColorStop(0, '#2a1d14');
          pit.addColorStop(1, '#0d0907');
          ctx.fillStyle = pit;
          ctx.fillRect(x * TILE, (grid.height - 1) * TILE, TILE, TILE);
        }
      }
      ctx.fillStyle = 'rgba(47,99,201,0.18)';
      ctx.fillRect(grid.start.x * TILE + 2, grid.start.y * TILE + TILE - 5, TILE - 4, 5);

      const flagX = grid.flag.x * TILE, flagY = grid.flag.y * TILE;
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(flagX + 7, flagY - 10, 3, TILE + 10);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(flagX + 8.5, flagY - 11, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8742a';
      ctx.beginPath();
      ctx.moveTo(flagX + 10, flagY - 7); ctx.lineTo(flagX + 28, flagY - 1); ctx.lineTo(flagX + 10, flagY + 6);
      ctx.fill();
    };

    const drawCharacter = (x: number, y: number, color: string, opacity: number, outline = false) => {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      const left = x * TILE + 7, top = y * TILE + 7, size = TILE - 14;
      ctx.beginPath();
      ctx.roundRect(left, top, size, size, 5);
      ctx.fill();
      if (outline) { ctx.strokeStyle = '#1e2933'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; }
      ctx.fillStyle = '#fff';
      ctx.fillRect(left + 4, top + 5, 4, 4);
      ctx.fillRect(left + size - 8, top + 5, 4, 4);
      ctx.globalAlpha = 1;
    };

    const drawTestRun = (path: CharState[], upTo: number) => {
      if (path.length < 2) return;
      ctx.strokeStyle = '#e8742a';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      path.slice(0, upTo + 1).forEach((state, index) => {
        const centerX = state.x * TILE + TILE / 2, centerY = state.y * TILE + TILE / 2;
        if (index === 0) ctx.moveTo(centerX, centerY); else ctx.lineTo(centerX, centerY);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
      const end = path[Math.min(upTo, path.length - 1)];
      drawCharacter(end.x, end.y, '#e8742a', 1, true);
    };

    if (!result) {
      const drawStill = () => {
        drawLevel();
        drawCharacter(grid.start.x, grid.start.y, '#2f63c9', 1);
      };
      drawStill();
      const resizeWatcher = new ResizeObserver(() => { fitToScreen(); drawStill(); });
      resizeWatcher.observe(canvas);
      return () => resizeWatcher.disconnect();
    }

    const frames = result.frames;
    const lastFrame = frames.length - 1;
    const msPerTick = Math.max(1, tickMs);
    skipRequested.current = false;
    let animationFrame = 0;
    let startTime: number | null = null;
    let finished = false;
    let playing = true;
    let latestTime = 0;

    const render = (now: number) => {
      latestTime = now;
      if (startTime === null) startTime = now;
      if (skipRequested.current) {
        // Pretend the whole replay and test run already played.
        skipRequested.current = false;
        startTime = now - (lastFrame + result.testRun.length / 1.5 + 1) * msPerTick;
      }
      const ticks = (now - startTime) / msPerTick;
      const frameIndex = Math.min(Math.floor(ticks), lastFrame);
      const progress = Math.min(ticks - frameIndex, 1);
      drawLevel();
      const current = frames[frameIndex], upcoming = frames[Math.min(frameIndex + 1, lastFrame)];
      current.forEach((state, character) => {
        const next = upcoming[character];
        const x = state.x + (next.x - state.x) * (state.done ? 0 : progress);
        const y = state.y + (next.y - state.y) * (state.done ? 0 : progress);
        const dead = !state.alive;
        drawCharacter(x, y, dead ? '#ef4444' : `hsl(${characterHue(character)} 70% 50%)`, dead ? 0.25 : 0.75);
      });
      if (frameIndex >= lastFrame) {
        const testStep = Math.floor((ticks - lastFrame) * 1.5);
        drawTestRun(result.testRun, Math.max(0, testStep));
        if (testStep >= result.testRun.length - 1) {
          playing = false;
          if (!finished) { finished = true; onDoneRef.current?.(); }
          return;
        }
      }
      animationFrame = requestAnimationFrame(render);
    };
    animationFrame = requestAnimationFrame(render);

    // Resizing clears the canvas, so redraw the last frame once the replay has ended.
    const resizeWatcher = new ResizeObserver(() => {
      fitToScreen();
      if (!playing && startTime !== null) render(latestTime);
    });
    resizeWatcher.observe(canvas);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeWatcher.disconnect();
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
