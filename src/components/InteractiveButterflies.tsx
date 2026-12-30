import { useEffect, useRef } from 'react';
import {
  BUTTERFLY_SPECIES,
  drawCachedButterfly,
  getButterflySprite,
  type ButterflySpecies,
} from '../lib/butterflySprites';

interface InteractiveButterfliesProps {
  mode?: 'landing' | 'garden' | 'edge';
}

interface AmbientActor {
  species: ButterflySpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  phase: number;
  flapSpeed: number;
  scale: number;
  angle: number;
  bank: number;
  side: 'left' | 'right';
  excited: number;
  retargetTimer: number;
  glideTimer: number;
  glideCooldown: number;
  isGliding: boolean;
}

interface MiniBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

export function InteractiveButterflies({ mode = 'garden' }: InteractiveButterfliesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const pickTarget = (side: 'left' | 'right', out: { tx: number; ty: number }) => {
      const m = modeRef.current;
      const isNarrow = width < 640;
      if (isNarrow) {
        // Keep butterflies gracefully along outer side edges on mobile so reading text stays clear
        out.tx =
          side === 'left'
            ? 24 + Math.random() * Math.max(18, width * 0.08)
            : width - 24 - Math.random() * Math.max(18, width * 0.08);
        out.ty = 96 + Math.random() * Math.max(80, height - 190);
        return;
      }

      if (m === 'edge') {
        out.tx =
          side === 'left'
            ? 42 + Math.random() * Math.max(40, width * 0.14)
            : width - 42 - Math.random() * Math.max(40, width * 0.14);
        out.ty = 96 + Math.random() * Math.max(80, height - 190);
      } else if (m === 'garden') {
        out.tx =
          side === 'left'
            ? 44 + Math.random() * Math.max(50, width * 0.18)
            : width - 44 - Math.random() * Math.max(50, width * 0.18);
        out.ty = 96 + Math.random() * Math.max(80, height - 180);
      } else {
        if (Math.random() < 0.74) {
          out.tx =
            side === 'left'
              ? 46 + Math.random() * Math.max(60, width * 0.24)
              : width - 46 - Math.random() * Math.max(60, width * 0.24);
          out.ty = 76 + Math.random() * Math.max(80, height - 152);
        } else {
          out.tx = width * 0.2 + Math.random() * width * 0.6;
          out.ty =
            Math.random() < 0.5
              ? 68 + Math.random() * (height * 0.14)
              : height - 84 - Math.random() * (height * 0.14);
        }
      }
    };

    const specs: Array<{ idx: number; side: 'left' | 'right'; scale: number; speed: number }> = [
      { idx: 0, side: 'left', scale: 1.06, speed: 9.4 },
      { idx: 1, side: 'right', scale: 1.08, speed: 10.2 },
      { idx: 2, side: 'left', scale: 0.94, speed: 8.6 },
      { idx: 3, side: 'right', scale: 0.96, speed: 11.0 },
      { idx: 1, side: 'left', scale: 0.84, speed: 9.8 },
      { idx: 0, side: 'right', scale: 0.88, speed: 9.0 },
    ];

    const actors: AmbientActor[] = specs.map((spec, i) => {
      const sp = BUTTERFLY_SPECIES[spec.idx] ?? BUTTERFLY_SPECIES[0];
      const start = { tx: 0, ty: 0 };
      const goal = { tx: 0, ty: 0 };
      pickTarget(spec.side, start);
      pickTarget(spec.side, goal);
      const initAngle = Math.atan2(goal.ty - start.ty, goal.tx - start.tx) + Math.PI * 0.5;
      return {
        species: sp,
        x: start.tx,
        y: start.ty,
        vx: 0,
        vy: 0,
        tx: goal.tx,
        ty: goal.ty,
        phase: i * 1.45,
        flapSpeed: spec.speed,
        scale: spec.scale,
        angle: initAngle,
        bank: 0,
        side: spec.side,
        excited: 0,
        retargetTimer: 2.2 + Math.random() * 2.6,
        glideTimer: 0,
        glideCooldown: 1.5 + Math.random() * 2.5,
        isGliding: false,
      };
    });

    const bursts: MiniBurst[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerDown = (e: PointerEvent) => {
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const dx = e.clientX - a.x;
        const dy = e.clientY - a.y;
        if (dx * dx + dy * dy < 76 * 76) {
          a.excited = 1.5;
          a.isGliding = false;
          a.glideCooldown = 1.8;
          pickTarget(a.side, a);
          a.vy -= 95;
          for (let k = 0; k < 8 && bursts.length < 32; k++) {
            const ang = (k / 8) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 46 + Math.random() * 76;
            bursts.push({
              x: a.x,
              y: a.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 18,
              size: 2.2 + Math.random() * 2.4,
              color: k % 2 === 0 ? a.species.dust : '#F7DC94',
              life: 0,
              maxLife: 0.7 + Math.random() * 0.32,
            });
          }
          break;
        }
      }
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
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

    const tick = (now: number) => {
      if (paused || disposed) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const isNarrow = width < 640;
      const visibleCount = isNarrow ? 4 : actors.length;

      for (let i = 0; i < visibleCount; i++) {
        const a = actors[i];
        const isExcited = a.excited > 0;
        if (isExcited) a.excited = Math.max(0, a.excited - dt);

        if (!prefersReduced) {
          if (a.isGliding && !isExcited) {
            a.glideTimer -= dt;
            const openDiff = shortestAngleDiff(a.phase, Math.PI * 0.5);
            a.phase += openDiff * Math.min(1, dt * 8);
            if (a.glideTimer <= 0) {
              a.isGliding = false;
              a.glideCooldown = 1.6 + Math.random() * 2.4;
            }
          } else {
            a.glideCooldown -= dt;
            a.phase += dt * a.flapSpeed * (isExcited ? 2.05 : 1.0);
            if (a.glideCooldown <= 0 && !isExcited && Math.sin(a.phase) > 0.72) {
              a.isGliding = true;
              a.glideTimer = 0.42 + Math.random() * 0.52;
            }
          }

          a.retargetTimer -= dt;
          const dist = Math.hypot(a.tx - a.x, a.ty - a.y);
          if (a.retargetTimer <= 0 || dist < 44) {
            pickTarget(a.side, a);
            a.retargetTimer = 2.6 + Math.random() * 3.0;
          }

          const d = dist || 1;
          const baseSpeed = isExcited ? 185 : a.isGliding ? 44 : 62;
          const wanderX = Math.sin(elapsed * 1.45 + i * 2.1) * (isNarrow ? 8 : 20);
          const wanderY = Math.cos(elapsed * 1.75 + i * 1.3) * 16;
          const dvx = ((a.tx - a.x) / d) * baseSpeed + wanderX;
          const dvy = ((a.ty - a.y) / d) * baseSpeed + wanderY;
          const steer = 1 - Math.exp(-(isExcited ? 4.8 : a.isGliding ? 1.5 : 2.3) * dt);
          a.vx += (dvx - a.vx) * steer;
          a.vy += (dvy - a.vy) * steer;

          const beatLift = a.isGliding ? 10 : Math.cos(a.phase) * 14;
          a.x += a.vx * dt;
          a.y += (a.vy + beatLift) * dt;

          const speedMag = Math.hypot(a.vx, a.vy);
          if (speedMag > 6) {
            const targetAngle = Math.atan2(a.vy, a.vx) + Math.PI * 0.5;
            const turnDiff = shortestAngleDiff(a.angle, targetAngle);
            a.angle += turnDiff * (1 - Math.exp(-5.4 * dt));
            const targetBank = Math.max(-0.24, Math.min(0.24, turnDiff * 0.42));
            a.bank += (targetBank - a.bank) * (1 - Math.exp(-6 * dt));
          }
        } else {
          a.phase += dt * 2.2;
        }

        const sprite = getButterflySprite(a.species.id);
        const responsiveScale = isNarrow ? a.scale * 0.86 : a.scale;
        drawCachedButterfly(
          ctx,
          sprite,
          a.x,
          a.y,
          a.angle,
          responsiveScale,
          a.phase,
          0.98,
          true,
          a.bank,
        );
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.vy += 65 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        ctx.save();
        ctx.globalAlpha = 1 - b.life / b.maxLife;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * (1 - (b.life / b.maxLife) * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (!paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none fixed inset-0 h-full w-full overflow-hidden ${
        mode === 'landing' ? 'z-[5]' : 'z-[5]'
      }`}
      aria-hidden="true"
    />
  );
}
