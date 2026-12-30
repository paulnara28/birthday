import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { drawCachedButterfly, getButterflySprite } from '../lib/butterflySprites';
import { launchConfetti } from '../lib/confetti';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useLanguage } from '../lib/i18n';

interface FollowButterflyGameProps {
  recipientName: string;
  onComplete: () => void;
  onNavigateAdmin: () => void;
}

// Handcrafted, 100% connected 11x9 royal botanical garden maze
// '#' = sculpted sage hedge, '.' = warm sandstone path, 'S' = start,
// 'B' = blooming sakura bud checkpoint, 'G' = Final Flower (Bunga Terakhir)
const MAZE_GRID: string[] = [
  '###########',
  '#S..#...#.#',
  '#.#.#.#.#.#',
  '#.#B..#.#.#',
  '#.#####.#.#',
  '#...#..B..#',
  '###.#.###B#',
  '#...#....G#',
  '###########',
];

const ROWS = MAZE_GRID.length;
const COLS = MAZE_GRID[0].length;

const START_CELL = { r: 1, c: 1 };
const GOAL_CELL = { r: 7, c: 9 };

const HINT_PATH: Array<{ r: number; c: number }> = [
  { r: 1, c: 1 },
  { r: 1, c: 2 },
  { r: 1, c: 3 },
  { r: 2, c: 3 },
  { r: 3, c: 3 },
  { r: 3, c: 4 },
  { r: 3, c: 5 },
  { r: 2, c: 5 },
  { r: 1, c: 5 },
  { r: 1, c: 6 },
  { r: 1, c: 7 },
  { r: 2, c: 7 },
  { r: 3, c: 7 },
  { r: 4, c: 7 },
  { r: 5, c: 7 },
  { r: 5, c: 8 },
  { r: 5, c: 9 },
  { r: 6, c: 9 },
  { r: 7, c: 9 },
];

const CHECKPOINT_CELLS: Array<{ r: number; c: number }> = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    if (MAZE_GRID[r][c] === 'B') CHECKPOINT_CELLS.push({ r, c });
  }
}

const AMBIENT_PETALS: Array<{ left: string; top: string; size: number; color: string; dur: string; delay: string }> = [
  { left: '7%', top: '14%', size: 10, color: '#F4BACB', dur: '11s', delay: '0s' },
  { left: '89%', top: '16%', size: 11, color: '#F8D4DF', dur: '13s', delay: '1.2s' },
  { left: '16%', top: '76%', size: 9, color: '#EED6A1', dur: '12s', delay: '2.4s' },
  { left: '84%', top: '72%', size: 10, color: '#F2AEBF', dur: '10.5s', delay: '3.1s' },
  { left: '46%', top: '8%', size: 8, color: '#F9DCE5', dur: '14s', delay: '0.8s' },
];

function isWall(r: number, c: number): boolean {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
  return MAZE_GRID[r][c] === '#';
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawBloomFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  bloom: number, // 0..1
  time: number,
  isFinal: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  if (isFinal) {
    // Soft rotating warm sunbeam halo beneath the final flower
    const pulse = 1 + Math.sin(time * 2.2) * 0.08 + bloom * 0.45;
    const halo = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.95 * pulse);
    halo.addColorStop(0, `rgba(255, 232, 168, ${0.52 + bloom * 0.2})`);
    halo.addColorStop(0.5, `rgba(246, 178, 200, ${0.28 + bloom * 0.15})`);
    halo.addColorStop(1, 'rgba(246, 178, 200, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.95 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Subtle stone garden medallion ring
    ctx.strokeStyle = 'rgba(200, 152, 78, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
    ctx.stroke();

    // Soft sage calyx leaves tucked behind the bloom
    const leafScale = 0.72 + bloom * 0.34;
    ctx.save();
    ctx.scale(leafScale, leafScale);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * (Math.PI * 0.5) + Math.PI * 0.25 + Math.sin(time * 1.1) * 0.03);
      ctx.fillStyle = i % 2 === 0 ? '#78926C' : '#8CA580';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-radius * 0.36, -radius * 0.6, 0, -radius * 1.02);
      ctx.quadraticCurveTo(radius * 0.36, -radius * 0.6, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Outer lush blush rose/sakura petals
  const open = isFinal ? 0.52 + bloom * 0.58 : 0.28 + bloom * 0.72;
  const outerCount = isFinal ? 8 : 5;
  ctx.save();
  ctx.rotate(isFinal ? time * 0.14 : 0);
  for (let i = 0; i < outerCount; i++) {
    const deg = (i / outerCount) * Math.PI * 2;
    ctx.save();
    ctx.rotate(deg);
    const pLen = radius * (isFinal ? 0.94 : 0.72) * open;
    const pWid = radius * (isFinal ? 0.34 : 0.28) * open;
    const grad = ctx.createLinearGradient(0, 0, 0, -pLen);
    grad.addColorStop(0, isFinal ? '#C8476D' : '#DC6F92');
    grad.addColorStop(0.65, isFinal ? '#F49EBA' : '#F8BED2');
    grad.addColorStop(1, '#FFF5F8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.08);
    ctx.bezierCurveTo(-pWid, -pLen * 0.38, -pWid * 0.85, -pLen * 0.92, 0, -pLen);
    ctx.bezierCurveTo(pWid * 0.85, -pLen * 0.92, pWid, -pLen * 0.38, 0, -radius * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Inner luminous petal crown (for the final flower)
  if (isFinal) {
    const innerCount = 6;
    ctx.save();
    ctx.rotate(-time * 0.2 + 0.3);
    for (let i = 0; i < innerCount; i++) {
      ctx.save();
      ctx.rotate((i / innerCount) * Math.PI * 2);
      const pLen = radius * 0.56 * open;
      const pWid = radius * 0.24 * open;
      ctx.fillStyle = i % 2 === 0 ? '#FFE3EE' : '#FFF7FA';
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.05);
      ctx.bezierCurveTo(-pWid, -pLen * 0.4, -pWid * 0.7, -pLen * 0.95, 0, -pLen);
      ctx.bezierCurveTo(pWid * 0.7, -pLen * 0.95, pWid, -pLen * 0.4, 0, -radius * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Radiant champagne-gold center pistil
  const coreR = radius * (isFinal ? 0.2 : 0.16) * (0.85 + bloom * 0.25);
  const coreGrad = ctx.createRadialGradient(-coreR * 0.25, -coreR * 0.25, 0.5, 0, 0, coreR);
  coreGrad.addColorStop(0, '#FFF8D4');
  coreGrad.addColorStop(0.55, '#EAB950');
  coreGrad.addColorStop(1, '#A97324');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

interface LanternSpot {
  x: number;
  y: number;
  phase: number;
}

function addRoundedWallSubpath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rtl: number,
  rtr: number,
  rbr: number,
  rbl: number,
) {
  ctx.moveTo(x + rtl, y);
  ctx.lineTo(x + w - rtr, y);
  if (rtr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + rtr);
  else ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - rbr);
  if (rbr > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - rbr, y + h);
  else ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + rbl, y + h);
  if (rbl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - rbl);
  else ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + rtl);
  if (rtl > 0) ctx.quadraticCurveTo(x, y, x + rtl, y);
  else ctx.lineTo(x, y);
  ctx.closePath();
}

function drawMiniBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  variant: 'pink' | 'rose' | 'ivory',
  rot: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const petals = variant === 'rose' ? 6 : 5;
  const baseColor = variant === 'pink' ? '#F6B1C6' : variant === 'rose' ? '#E37C9E' : '#FFF7EE';
  const tipColor = variant === 'ivory' ? '#FFFFFF' : '#FFE7EF';

  // Soft petal shadow on foliage
  ctx.fillStyle = 'rgba(46, 66, 42, 0.24)';
  ctx.beginPath();
  ctx.arc(0.8, 1.2, radius * 0.92, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    const pGrad = ctx.createRadialGradient(0, -radius * 0.35, 0.2, 0, -radius * 0.55, radius * 0.65);
    pGrad.addColorStop(0, baseColor);
    pGrad.addColorStop(1, tipColor);
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.52, radius * 0.34, radius * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = variant === 'ivory' ? '#E8B85B' : '#F4CF72';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.1, radius * 0.26), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGardenLantern(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  // Ground shadow
  ctx.fillStyle = 'rgba(45, 58, 40, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, r * 1.15, r * 1.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved warm limestone plinth
  const baseGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  baseGrad.addColorStop(0, '#F5EFE6');
  baseGrad.addColorStop(0.6, '#DFD2C3');
  baseGrad.addColorStop(1, '#B8A896');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner antique brass ring
  ctx.strokeStyle = '#C8984E';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();

  // Warm glowing glass core
  const glass = ctx.createRadialGradient(x - r * 0.14, y - r * 0.14, 0.3, x, y, r * 0.56);
  glass.addColorStop(0, '#FFFDF0');
  glass.addColorStop(0.55, '#FBE29D');
  glass.addColorStop(1, '#D9A043');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
}

function buildStaticMazeCanvas(
  width: number,
  height: number,
  cell: number,
  dpr: number,
): { canvas: HTMLCanvasElement; lanterns: LanternSpot[] } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  const ctx = canvas.getContext('2d');
  const lanterns: LanternSpot[] = [];
  if (!ctx) return { canvas, lanterns };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rand = seededRand(20070101);
  const wallInset = Math.max(1, cell * 0.045);
  const outerRad = cell * 0.3;
  const skirtDepth = Math.max(4, cell * 0.14);

  // Sunlit warm cream-sandstone courtyard floor
  const floorGrad = ctx.createLinearGradient(0, 0, width, height);
  floorGrad.addColorStop(0, '#FFFBF7');
  floorGrad.addColorStop(0.5, '#FAF0EB');
  floorGrad.addColorStop(1, '#F3E4E2');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle illustrated flagstone pavers on open paths + moss flecks near hedges
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isWall(r, c)) continue;
      const x = c * cell;
      const y = r * cell;

      const stoneGrad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      stoneGrad.addColorStop(0, 'rgba(255, 253, 250, 0.72)');
      stoneGrad.addColorStop(1, 'rgba(232, 213, 204, 0.34)');
      ctx.fillStyle = stoneGrad;
      ctx.strokeStyle = 'rgba(218, 194, 182, 0.34)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.roundRect(x + cell * 0.1, y + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.2);
      ctx.fill();
      ctx.stroke();

      // Tiny recessed decorative center paving pebble
      if (rand() < 0.55) {
        ctx.fillStyle = 'rgba(212, 188, 178, 0.22)';
        ctx.beginPath();
        ctx.arc(x + cell * (0.28 + rand() * 0.44), y + cell * (0.28 + rand() * 0.44), cell * 0.036, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft moss & fallen petal specks near adjacent hedge edges
      const adjWalls = [
        isWall(r - 1, c) ? 't' : '',
        isWall(r + 1, c) ? 'b' : '',
        isWall(r, c - 1) ? 'l' : '',
        isWall(r, c + 1) ? 'r' : '',
      ].filter(Boolean);

      if (adjWalls.length > 0 && rand() < 0.6) {
        const side = adjWalls[Math.floor(rand() * adjWalls.length)];
        const mx =
          side === 'l' ? x + cell * 0.09 : side === 'r' ? x + cell * 0.91 : x + cell * (0.22 + rand() * 0.56);
        const my =
          side === 't' ? y + cell * 0.09 : side === 'b' ? y + cell * 0.91 : y + cell * (0.22 + rand() * 0.56);
        ctx.fillStyle = rand() < 0.35 ? 'rgba(244, 176, 198, 0.55)' : 'rgba(130, 160, 114, 0.34)';
        ctx.beginPath();
        ctx.ellipse(mx, my, cell * 0.055, cell * 0.034, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Helper that computes connected bounding box & exposed corner radii for seamless auto-tiling
  const wallBox = (r: number, c: number) => {
    const t = isWall(r - 1, c);
    const b = isWall(r + 1, c);
    const l = isWall(r, c - 1);
    const ri = isWall(r, c + 1);
    const padT = t ? 0 : wallInset;
    const padB = b ? 0 : wallInset;
    const padL = l ? 0 : wallInset;
    const padR = ri ? 0 : wallInset;
    return {
      t,
      b,
      l,
      ri,
      x: c * cell + padL,
      y: r * cell + padT,
      w: cell - padL - padR + (ri ? 0.6 : 0),
      h: cell - padT - padB + (b ? 0.6 : 0),
      rtl: !t && !l ? outerRad : 0,
      rtr: !t && !ri ? outerRad : 0,
      rbr: !b && !ri ? outerRad : 0,
      rbl: !b && !l ? outerRad : 0,
    };
  };

  // Layer 1: Soft directional ambient shadow cast onto the sunlit garden path
  ctx.fillStyle = 'rgba(66, 84, 58, 0.2)';
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const wb = wallBox(r, c);
      addRoundedWallSubpath(
        ctx,
        wb.x + cell * 0.06,
        wb.y + skirtDepth * 0.8 + cell * 0.04,
        wb.w,
        wb.h,
        wb.rtl,
        wb.rtr,
        wb.rbr,
        wb.rbl,
      );
    }
  }
  ctx.fill();

  // Layer 2: Delicate warm limestone garden curb hugging the base of hedges
  ctx.fillStyle = '#E6D9CE';
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const wb = wallBox(r, c);
      const curb = Math.max(1.5, cell * 0.055);
      addRoundedWallSubpath(
        ctx,
        wb.x - (wb.l ? 0 : curb * 0.55),
        wb.y - (wb.t ? 0 : curb * 0.35),
        wb.w + (wb.l ? 0 : curb * 0.55) + (wb.ri ? 0 : curb * 0.55),
        wb.h + (wb.t ? 0 : curb * 0.35) + (wb.b ? 0 : curb * 0.72),
        wb.rtl ? wb.rtl + 1.5 : 0,
        wb.rtr ? wb.rtr + 1.5 : 0,
        wb.rbr ? wb.rbr + 1.5 : 0,
        wb.rbl ? wb.rbl + 1.5 : 0,
      );
    }
  }
  ctx.fill();

  // Layer 3: Deep forest-sage 3D wall body / lower skirt (gives real height!)
  const skirtGrad = ctx.createLinearGradient(0, 0, 0, height);
  skirtGrad.addColorStop(0, '#445F3F');
  skirtGrad.addColorStop(1, '#334930');
  ctx.fillStyle = skirtGrad;
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const wb = wallBox(r, c);
      addRoundedWallSubpath(
        ctx,
        wb.x,
        wb.y + skirtDepth * 0.25,
        wb.w,
        wb.h,
        wb.rtl,
        wb.rtr,
        wb.rbr,
        wb.rbl,
      );
    }
  }
  ctx.fill();

  // Layer 4: Continuous sunlit sculpted hedge canopy (seamless with zero grid seams!)
  ctx.save();
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const wb = wallBox(r, c);
      addRoundedWallSubpath(
        ctx,
        wb.x,
        wb.y - skirtDepth * 0.16,
        wb.w,
        wb.h - (wb.b ? 0 : skirtDepth * 0.36),
        wb.rtl,
        wb.rtr,
        wb.rbr,
        wb.rbl,
      );
    }
  }
  const topGrad = ctx.createLinearGradient(0, 0, width, height);
  topGrad.addColorStop(0, '#96B283');
  topGrad.addColorStop(0.5, '#739365');
  topGrad.addColorStop(1, '#58754E');
  ctx.fillStyle = topGrad;
  ctx.fill();

  // Clip organic foliage tufts & sunlit highlights strictly inside the seamless canopy
  ctx.clip();

  // Rich shaded foliage domes across all walls
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const x = c * cell;
      const y = r * cell - skirtDepth * 0.14;
      const count = 8;
      for (let i = 0; i < count; i++) {
        const tx = x + cell * (0.05 + rand() * 0.9);
        const ty = y + cell * (0.05 + rand() * 0.85);
        const tr = cell * (0.14 + rand() * 0.14);
        const shade = rand();
        ctx.fillStyle =
          shade < 0.32
            ? 'rgba(58, 82, 52, 0.28)'
            : shade < 0.68
              ? 'rgba(130, 162, 114, 0.32)'
              : 'rgba(182, 208, 158, 0.32)';
        ctx.beginPath();
        ctx.arc(tx, ty, tr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Sunlit northwest rim highlights on individual leaf bumps
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const x = c * cell;
      const y = r * cell - skirtDepth * 0.16;
      const specs = 5;
      for (let i = 0; i < specs; i++) {
        const sx = x + cell * (0.1 + rand() * 0.8);
        const sy = y + cell * (0.08 + rand() * 0.72);
        ctx.fillStyle = 'rgba(224, 240, 198, 0.28)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, cell * 0.08, cell * 0.05, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Layer 5: Delicate sculpted scalloped leaf border along exposed hedge top edges
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      const wb = wallBox(r, c);
      if (!wb.t) {
        for (let i = 0; i < 3; i++) {
          const lx = wb.x + wb.w * (0.2 + i * 0.3 + (rand() - 0.5) * 0.08);
          const ly = wb.y - skirtDepth * 0.14 + rand() * 1.4;
          const lr = cell * (0.11 + rand() * 0.04);
          ctx.fillStyle = i === 1 ? '#A3BE8E' : '#8FAE7C';
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!wb.l) {
        for (let i = 0; i < 2; i++) {
          const lx = wb.x + rand() * 1.6;
          const ly = wb.y + wb.h * (0.25 + i * 0.4);
          const lr = cell * (0.095 + rand() * 0.035);
          ctx.fillStyle = '#89A776';
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!wb.ri) {
        for (let i = 0; i < 2; i++) {
          const lx = wb.x + wb.w - rand() * 1.6;
          const ly = wb.y + wb.h * (0.25 + i * 0.4);
          const lr = cell * (0.095 + rand() * 0.035);
          ctx.fillStyle = '#56734B';
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Layer 6: Inner botanical blossoms & tiny climbing garden roses along hedges
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isWall(r, c)) continue;
      // Place charming limestone glowing lanterns at key inner garden ends/pivots
      const isInnerCorner = r > 0 && r < ROWS - 1 && c > 0 && c < COLS - 1;
      const deg =
        (isWall(r - 1, c) ? 1 : 0) +
        (isWall(r + 1, c) ? 1 : 0) +
        (isWall(r, c - 1) ? 1 : 0) +
        (isWall(r, c + 1) ? 1 : 0);
      if (isInnerCorner && deg === 1) {
        const lx = (c + 0.5) * cell;
        const ly = (r + 0.46) * cell;
        drawGardenLantern(ctx, lx, ly, Math.max(6, cell * 0.19));
        lanterns.push({ x: lx, y: ly, phase: r * 1.7 + c * 2.3 });
        continue;
      }

      if (rand() < 0.54) {
        const count = rand() < 0.35 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const bx = c * cell + cell * (0.22 + rand() * 0.56);
          const by = r * cell + cell * (0.14 + rand() * 0.54);
          const variantRoll = rand();
          const variant: 'pink' | 'rose' | 'ivory' =
            variantRoll < 0.46 ? 'pink' : variantRoll < 0.78 ? 'ivory' : 'rose';
          drawMiniBlossom(ctx, bx, by, Math.max(3.4, cell * (0.1 + rand() * 0.045)), variant, rand() * Math.PI * 2);
        }
      }
    }
  }

  // Starting meadow floral ring marker
  const sx = (START_CELL.c + 0.5) * cell;
  const sy = (START_CELL.r + 0.5) * cell;
  ctx.strokeStyle = 'rgba(190, 75, 108, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(sx, sy, cell * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  return { canvas, lanterns };
}

interface TrailDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind?: 'dot' | 'leaf';
  rot?: number;
  vrot?: number;
}

export function FollowButterflyGame({
  recipientName,
  onComplete,
  onNavigateAdmin,
}: FollowButterflyGameProps) {
  const { t } = useLanguage();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bloomCount, setBloomCount] = useState(0);
  const [won, setWon] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [showLangHint, setShowLangHint] = useState(true);
  const resetSignalRef = useRef<() => void>(() => {});
  const autoTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const proceedToLock = () => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    setFadingOut(true);
    window.setTimeout(onComplete, 420);
  };

  useEffect(() => {
    return () => {
      if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let cell = 48;
    let width = COLS * cell;
    let height = ROWS * cell;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    let built = buildStaticMazeCanvas(width, height, cell, dpr);
    let bgCanvas = built.canvas;
    let lanterns = built.lanterns;
    let leafCooldown = 0;

    // Player butterfly normalized in grid units so window resizing keeps exact position!
    const player = {
      gx: START_CELL.c + 0.5,
      gy: START_CELL.r + 0.5,
      vx: 0,
      vy: 0,
      angle: Math.PI * 0.5,
      bank: 0,
      phase: 0,
      idleSec: 0,
    };

    const checkpointState = CHECKPOINT_CELLS.map((cellPos) => ({
      r: cellPos.r,
      c: cellPos.c,
      bloomed: false,
      bloomAnim: 0,
    }));

    const trails: TrailDot[] = [];
    const keys = new Set<string>();
    let pointerActive = false;
    let pointerGx = player.gx;
    let pointerGy = player.gy;
    let hasWon = false;
    let goalBloom = 0;
    let trailAcc = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;
    let disposed = false;

    const resetGame = () => {
      player.gx = START_CELL.c + 0.5;
      player.gy = START_CELL.r + 0.5;
      player.vx = 0;
      player.vy = 0;
      player.angle = Math.PI * 0.5;
      player.bank = 0;
      player.idleSec = 0;
      hasWon = false;
      goalBloom = 0;
      trails.length = 0;
      pointerActive = false;
      checkpointState.forEach((cp) => {
        cp.bloomed = false;
        cp.bloomAnim = 0;
      });
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      setBloomCount(0);
      setWon(false);
      setFadingOut(false);
    };
    resetSignalRef.current = resetGame;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const maxW = Math.max(260, rect.width || window.innerWidth - 32);
      cell = Math.max(24, Math.min(58, Math.floor(maxW / COLS)));
      width = COLS * cell;
      height = ROWS * cell;
      dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      built = buildStaticMazeCanvas(width, height, cell, dpr);
      bgCanvas = built.canvas;
      lanterns = built.lanterns;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const resolveWallCollision = (gx: number, gy: number, radius: number) => {
      let nx = Math.max(radius, Math.min(COLS - radius, gx));
      let ny = Math.max(radius, Math.min(ROWS - radius, gy));
      let hit = false;
      let hitX = nx;
      let hitY = ny;
      const minC = Math.max(0, Math.floor(nx - radius) - 1);
      const maxC = Math.min(COLS - 1, Math.floor(nx + radius) + 1);
      const minR = Math.max(0, Math.floor(ny - radius) - 1);
      const maxR = Math.min(ROWS - 1, Math.floor(ny + radius) + 1);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (!isWall(r, c)) continue;
          const closestX = Math.max(c, Math.min(c + 1, nx));
          const closestY = Math.max(r, Math.min(r + 1, ny));
          const dx = nx - closestX;
          const dy = ny - closestY;
          const distSq = dx * dx + dy * dy;
          if (distSq < radius * radius) {
            hit = true;
            hitX = closestX;
            hitY = closestY;
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const push = radius - dist;
              nx += (dx / dist) * push;
              ny += (dy / dist) * push;
            } else {
              nx += radius * 0.2;
            }
          }
        }
      }
      return { gx: nx, gy: ny, hit, hitX, hitY };
    };

    const spawnLeafRustle = (px: number, py: number) => {
      for (let i = 0; i < 2 && trails.length < 160; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 16 + Math.random() * 28;
        trails.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + 10,
          size: 3.2 + Math.random() * 2.2,
          color: Math.random() < 0.35 ? '#F4B6C9' : '#8FAE7A',
          life: 0,
          maxLife: 0.7 + Math.random() * 0.35,
          kind: 'leaf',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 5.2,
        });
      }
    };

    const spawnBurst = (px: number, py: number, count: number, goldBias = false) => {
      for (let i = 0; i < count && trails.length < 140; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.45;
        const spd = 28 + Math.random() * 88;
        trails.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          size: 2.2 + Math.random() * 3.0,
          color: goldBias || i % 2 === 0 ? '#EFC86B' : '#F3A1BC',
          life: 0,
          maxLife: 0.72 + Math.random() * 0.55,
        });
      }
    };

    const toGrid = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        gx: (clientX - rect.left) / cell,
        gy: (clientY - rect.top) / cell,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (hasWon) return;
      canvas.setPointerCapture?.(e.pointerId);
      const p = toGrid(e.clientX, e.clientY);
      pointerActive = true;
      pointerGx = p.gx;
      pointerGy = p.gy;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (hasWon) return;
      if (!pointerActive && e.pointerType === 'touch') return;
      if (pointerActive || e.pointerType === 'mouse') {
        const p = toGrid(e.clientX, e.clientY);
        pointerActive = true;
        pointerGx = p.gx;
        pointerGy = p.gy;
      }
    };
    const onPointerUp = () => {
      pointerActive = false;
    };
    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
        e.preventDefault();
        keys.add(e.key.toLowerCase());
        pointerActive = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let paused = document.hidden;
    const onVisibility = () => {
      paused = document.hidden;
      if (paused) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!disposed && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const sprite = getButterflySprite('sakura');

    const tick = (now: number) => {
      if (paused || disposed) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Keyboard / pointer steering vector
      let dirX = 0;
      let dirY = 0;
      if (!hasWon) {
        if (keys.has('arrowleft') || keys.has('a')) dirX -= 1;
        if (keys.has('arrowright') || keys.has('d')) dirX += 1;
        if (keys.has('arrowup') || keys.has('w')) dirY -= 1;
        if (keys.has('arrowdown') || keys.has('s')) dirY += 1;

        if (dirX !== 0 || dirY !== 0) {
          const len = Math.hypot(dirX, dirY);
          dirX = (dirX / len) * 3.1;
          dirY = (dirY / len) * 3.1;
        } else if (pointerActive) {
          const dx = pointerGx - player.gx;
          const dy = pointerGy - player.gy;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.14) {
            const spd = Math.min(3.35, dist * 4.2);
            dirX = (dx / dist) * spd;
            dirY = (dy / dist) * spd;
          }
        }
      } else {
        // Gently circle/hover above the blooming final flower
        const hoverX = GOAL_CELL.c + 0.5 + Math.cos(elapsed * 1.4) * 0.16;
        const hoverY = GOAL_CELL.r + 0.42 + Math.sin(elapsed * 2.1) * 0.1;
        dirX = (hoverX - player.gx) * 3.2;
        dirY = (hoverY - player.gy) * 3.2;
      }

      const steer = 1 - Math.exp(-9.5 * dt);
      player.vx += (dirX - player.vx) * steer;
      player.vy += (dirY - player.vy) * steer;

      leafCooldown = Math.max(0, leafCooldown - dt);
      const nextPos = resolveWallCollision(
        player.gx + player.vx * dt,
        player.gy + player.vy * dt,
        0.26,
      );
      if (nextPos.hit && leafCooldown <= 0 && Math.hypot(player.vx, player.vy) > 0.45 && !hasWon) {
        spawnLeafRustle(nextPos.hitX * cell, nextPos.hitY * cell);
        leafCooldown = 0.22;
      }
      const moved = Math.hypot(nextPos.gx - player.gx, nextPos.gy - player.gy);
      player.gx = nextPos.gx;
      player.gy = nextPos.gy;

      const speed = Math.hypot(player.vx, player.vy);
      if (moved < 0.008 && !hasWon) {
        player.idleSec += dt;
      } else {
        player.idleSec = 0;
      }

      player.phase += dt * (hasWon ? 9.5 : 8.5 + Math.min(7, speed * 2.2));
      if (speed > 0.08) {
        const targetAngle = Math.atan2(player.vy, player.vx) + Math.PI * 0.5;
        const diff = shortestAngleDiff(player.angle, targetAngle);
        player.angle += diff * (1 - Math.exp(-10 * dt));
        const targetBank = Math.max(-0.24, Math.min(0.24, diff * 0.42));
        player.bank += (targetBank - player.bank) * (1 - Math.exp(-8 * dt));
      }

      // Shimmering pollen dust trail behind the butterfly
      trailAcc += dt * (speed > 0.25 ? 24 : 5);
      while (trailAcc >= 1 && trails.length < 140) {
        trailAcc -= 1;
        trails.push({
          x: player.gx * cell + (Math.random() - 0.5) * 6,
          y: player.gy * cell + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 14 + 4,
          size: 1.5 + Math.random() * 2.0,
          color: Math.random() < 0.55 ? '#F2CE74' : '#F4AEC5',
          life: 0,
          maxLife: 0.65 + Math.random() * 0.4,
        });
      }

      // Checkpoints blossom softly when visited
      let newlyBloomed = false;
      for (const cp of checkpointState) {
        if (cp.bloomed) {
          cp.bloomAnim = Math.min(1, cp.bloomAnim + dt * 2.8);
          continue;
        }
        const d = Math.hypot(player.gx - (cp.c + 0.5), player.gy - (cp.r + 0.5));
        if (d < 0.58) {
          cp.bloomed = true;
          newlyBloomed = true;
          spawnBurst((cp.c + 0.5) * cell, (cp.r + 0.5) * cell, 16, false);
        }
      }
      if (newlyBloomed) {
        setBloomCount(checkpointState.filter((c) => c.bloomed).length);
      }

      // Check arrival at the Final Flower (Bunga Terakhir)
      if (!hasWon) {
        const goalDist = Math.hypot(player.gx - (GOAL_CELL.c + 0.5), player.gy - (GOAL_CELL.r + 0.5));
        if (goalDist < 0.58) {
          hasWon = true;
          pointerActive = false;
          setWon(true);
          spawnBurst((GOAL_CELL.c + 0.5) * cell, (GOAL_CELL.r + 0.5) * cell, 36, true);
          launchConfetti(3200, 120);
          fadeTimerRef.current = window.setTimeout(() => {
            setFadingOut(true);
          }, 3400);
          autoTimerRef.current = window.setTimeout(() => {
            onComplete();
          }, 3850);
        }
      } else {
        goalBloom = Math.min(1, goalBloom + dt * 1.4);
      }

      // ---- DRAW FRAME ----
      ctx.drawImage(bgCanvas, 0, 0, width, height);

      // Soft pulsing warm glow halos around limestone garden lanterns on hedge ends
      for (const lamp of lanterns) {
        const pulse = 0.88 + Math.sin(elapsed * 2.1 + lamp.phase) * 0.14;
        const glowR = cell * 0.58 * pulse;
        const halo = ctx.createRadialGradient(lamp.x, lamp.y, cell * 0.06, lamp.x, lamp.y, glowR);
        halo.addColorStop(0, 'rgba(255, 232, 158, 0.42)');
        halo.addColorStop(0.55, 'rgba(246, 200, 120, 0.16)');
        halo.addColorStop(1, 'rgba(246, 200, 120, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gentle glowing breeze breadcrumb dots leading toward the final flower when idle
      if (!hasWon) {
        let closestIdx = 0;
        let closestDist = Infinity;
        for (let i = 0; i < HINT_PATH.length; i++) {
          const d = Math.hypot(player.gx - (HINT_PATH[i].c + 0.5), player.gy - (HINT_PATH[i].r + 0.5));
          if (d < closestDist) {
            closestDist = d;
            closestIdx = i;
          }
        }
        const hintAlpha = player.idleSec > 1.8 ? 0.7 : 0.28;
        for (let step = 1; step <= 3; step++) {
          const node = HINT_PATH[Math.min(HINT_PATH.length - 1, closestIdx + step)];
          const wave = 0.55 + 0.45 * Math.sin(elapsed * 4.2 - step * 1.0);
          ctx.save();
          ctx.globalAlpha = hintAlpha * wave * (1 - (step - 1) * 0.24);
          ctx.fillStyle = '#E6B95A';
          ctx.beginPath();
          ctx.arc((node.c + 0.5) * cell, (node.r + 0.5) * cell, Math.max(2.2, cell * 0.068), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Render blooming sakura bud checkpoints along the path
      for (const cp of checkpointState) {
        const cx = (cp.c + 0.5) * cell;
        const cy = (cp.r + 0.5) * cell;
        const idlePulse = cp.bloomed ? 1 : 0.92 + Math.sin(elapsed * 2.6 + cp.r) * 0.08;
        drawBloomFlower(ctx, cx, cy, cell * 0.3 * idlePulse, cp.bloomAnim, elapsed, false);
      }

      // Render radiant Final Flower (Bunga Terakhir)
      drawBloomFlower(
        ctx,
        (GOAL_CELL.c + 0.5) * cell,
        (GOAL_CELL.r + 0.5) * cell,
        cell * 0.44,
        goalBloom,
        elapsed,
        true,
      );

      // Update & draw golden pollen trail particles and fluttering hedge leaves
      for (let i = trails.length - 1; i >= 0; i--) {
        const pt = trails[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          trails.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        const ratio = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = ratio * (pt.kind === 'leaf' ? 0.92 : 0.85);
        ctx.fillStyle = pt.color;
        if (pt.kind === 'leaf') {
          const rot = (pt.rot || 0) + (pt.vrot || 0) * pt.life;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * ratio * 1.1, pt.size * ratio * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw hero sakura butterfly cleanly scaled to the garden path
      const bfScale = (cell / 48) * 0.62;
      drawCachedButterfly(
        ctx,
        sprite,
        player.gx * cell,
        player.gy * cell,
        player.angle,
        bfScale,
        player.phase,
        1,
        true,
        player.bank,
      );

      rafId = window.requestAnimationFrame(tick);
    };

    if (!paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [onComplete]);

  return (
    <div
      className={`cotton-paper relative flex min-h-screen flex-col justify-between overflow-x-clip px-4 py-6 transition-opacity duration-500 sm:px-8 sm:py-7 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Gentle drifting petals */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {AMBIENT_PETALS.map((p, idx) => (
          <span
            key={idx}
            className="animate-blossom-float absolute rounded-full opacity-0"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 0.68)}px`,
                background: p.color,
                borderRadius: '80% 0 80% 0',
                '--float-dur': p.dur,
                '--drift-x': idx % 2 === 0 ? '36px' : '-34px',
                '--drift-y': '140px',
                '--drift-rot': idx % 2 === 0 ? '150deg' : '-130deg',
                animationDelay: p.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Top right language switcher with gentle guidance tip */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-end">
        <div className="relative flex flex-col items-end">
          <LanguageSwitcher
            highlight={showLangHint}
            onInteract={() => setShowLangHint(false)}
          />
          {showLangHint && (
            <button
              type="button"
              onClick={() => setShowLangHint(false)}
              className="animate-fade-up absolute top-full right-0 mt-2.5 flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#E5C994]/90 bg-[#FFFCFB]/96 px-3.5 py-1.5 text-[11px] font-medium text-[#5A4542] shadow-[0_12px_26px_-12px_rgba(143,61,87,0.3)] backdrop-blur-md transition hover:border-[#BE4B6C] hover:text-[#AE3E60]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 right-4 h-2.5 w-2.5 rotate-45 border-t border-l border-[#E5C994]/90 bg-[#FFFCFB]"
              />
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
              <span>{t.maze.switchLangHint}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main game showcase */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-4 text-center">
        <div className="animate-fade-up inline-flex items-center justify-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-12" />
          <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-12" />
        </div>

        <p className="animate-fade-up mt-2.5 font-script text-[2.25rem] leading-[1.1] text-[#B84E6F] sm:text-[2.9rem]">
          {t.maze.eyebrow}
        </p>

        <h1 className="animate-fade-up heading-editorial mt-1 pb-0.5 text-[1.4rem] font-semibold leading-[1.24] sm:text-[1.85rem]">
          {t.maze.instruction(recipientName)}
        </h1>

        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#7E6662] sm:text-sm">
          {t.maze.hint}
        </p>

        {/* Garden Maze Card */}
        <div className="pressed-frame animate-fade-up relative mt-5 w-full overflow-hidden rounded-[26px] border border-[#EED9D6] bg-white/95 p-2.5 shadow-[0_22px_50px_-28px_rgba(143,61,87,0.34)] sm:p-4">
          <div className="mb-2.5 flex items-center justify-between gap-3 px-1.5 text-[11.5px] font-medium text-[#6B5450]">
            <div className="inline-flex items-center gap-1.5">
              {CHECKPOINT_CELLS.map((_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full border transition-all duration-500 ${
                    i < bloomCount
                      ? 'scale-110 border-[#C8476D] bg-[#F29AB7] shadow-[0_0_8px_rgba(242,154,183,0.75)]'
                      : 'border-[#D9C0C6] bg-[#FAF2F3]'
                  }`}
                />
              ))}
              <span className="ml-1 tabular-nums">
                {t.maze.blooms(bloomCount, CHECKPOINT_CELLS.length)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => resetSignalRef.current()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#EAD5D1] bg-[#FFFBF9] px-3 py-1 text-[11px] font-medium text-[#5A4542] transition hover:border-[#C8984E] hover:text-[#B84E6F]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.maze.reset}</span>
            </button>
          </div>

          <div
            ref={stageRef}
            className="relative flex w-full items-center justify-center overflow-hidden rounded-[18px] border border-[#E8DBD2] bg-[#FAF1ED]"
          >
            <canvas
              ref={canvasRef}
              className="block cursor-pointer touch-none select-none"
              aria-label={t.maze.canvasAria}
            />

            {/* Elegant victory overlay when the final flower blooms */}
            {won && (
              <div className="animate-fade-up absolute inset-0 flex flex-col items-center justify-center bg-[#FFF8F7]/86 px-5 text-center">
                <p className="font-script text-[2.2rem] leading-tight text-[#B84E6F] sm:text-[2.7rem]">
                  {t.maze.wonScript(recipientName)}
                </p>
                <p className="mt-1.5 max-w-sm font-serif text-base italic text-[#5B4542] sm:text-lg">
                  {t.maze.wonMessage}
                </p>
                <button
                  type="button"
                  onClick={proceedToLock}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A93E5E]/20 bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] px-7 py-2.5 text-sm font-medium text-white shadow-[0_12px_24px_-10px_rgba(166,61,92,0.58)] transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  <span>{t.maze.continueBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <div
                  aria-hidden="true"
                  className="mt-3 h-0.5 w-32 overflow-hidden rounded-full bg-[#F0DCE0]"
                >
                  <div
                    className="h-full w-full origin-left bg-gradient-to-r from-[#DFBE82] via-[#C8984E] to-[#BE4B6C]"
                    style={{ animation: 'prelude-progress 3.8s linear forwards' }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quiet footer matching LandingScreen */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl pt-2">
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-[#DFBE82]/75 to-transparent"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 pb-1 text-[11.5px] text-[#7A6460]">
          <button
            type="button"
            onClick={proceedToLock}
            className="cursor-pointer whitespace-nowrap text-[11px] font-medium text-[#8B7470] underline-offset-4 transition hover:text-[#B84E6F] hover:underline"
          >
            {t.maze.skipBtn}
          </button>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-full border border-[#EAD5D1] bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-[#5A4542] transition hover:border-[#C8984E] hover:text-[#B84E6F]"
          >
            {t.common.adminSpace}
          </button>
        </div>
      </footer>
    </div>
  );
}
