import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedIsSoftwareWebGL: boolean | null = null;

/** Detect software WebGL rasterizers once per session solely to tune cost. */
export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareWebGL !== null) return cachedIsSoftwareWebGL;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareWebGL = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    cachedIsSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareWebGL;
  } catch {
    cachedIsSoftwareWebGL = true;
    return true;
  }
}

/** Compute an optimal WebGL pixel ratio capped for smooth mobile and desktop rendering. */
export function getOptimalPixelRatio(isSoftwareGl: boolean): number {
  if (isSoftwareGl || typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  return window.innerWidth < 768 ? Math.min(dpr, 1.15) : Math.min(dpr, 1.35);
}

/** Generate a procedural studio reflection environment map and dispose the temporary room scene. */
export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): THREE.Texture | null {
  try {
    const gl = renderer.getContext();
    if (!gl || gl.isContextLost()) return null;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();
    return envTarget.texture;
  } catch {
    return null;
  }
}

/** Schedule the next animation tick cleanly on both hardware GPUs and software WebGL. */
export function createFrameScheduler(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
) {
  let frameId = 0;
  let cancelled = false;

  const scheduleNext = (cb: () => void) => {
    if (cancelled) return;
    if (typeof document !== 'undefined' && document.hidden) {
      frameId = window.setTimeout(cb, 250);
      return;
    }
    if (!isSoftwareGl) {
      frameId = window.requestAnimationFrame(cb);
      return;
    }
    const gl = renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (cancelled) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      if (gl.isContextLost()) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const stop = () => {
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
  };

  return { scheduleNext, stop };
}

/** Soft radial contact shadow plane texture. */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(72, 28, 40, 0.48)');
  grad.addColorStop(0.55, 'rgba(104, 48, 62, 0.2)');
  grad.addColorStop(1, 'rgba(104, 48, 62, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft warm radial glow texture for candlelight sprites. */
export function createGlowTexture(color = '255, 206, 118'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(255, 252, 224, 0.95)`);
  grad.addColorStop(0.28, `rgba(${color}, 0.58)`);
  grad.addColorStop(0.65, `rgba(${color}, 0.16)`);
  grad.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fluffy smoke puff sprite texture. */
export function createSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(218, 210, 212, 0.72)');
  grad.addColorStop(0.5, 'rgba(195, 185, 188, 0.34)');
  grad.addColorStop(1, 'rgba(195, 185, 188, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Diagonal ivory beeswax + champagne-gold satin striped candle texture. */
export function createCandleStripeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFF1E3';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#BE7E26';
  ctx.lineWidth = 18;
  for (let i = -size; i < size * 2; i += 46) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.9, size);
    ctx.stroke();
  }
  ctx.strokeStyle = '#C94B72';
  ctx.lineWidth = 6;
  for (let i = -size + 22; i < size * 2; i += 46) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.9, size);
    ctx.stroke();
  }
  // Subtle highlight streak for waxy sheen
  const sheen = ctx.createLinearGradient(0, 0, size, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Richly veined butterfly wing CanvasTexture (pink sakura or champagne gold). */
export function createButterflyWingTexture(
  variant: 'pink' | 'gold',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(20, size * 0.52, 8, size * 0.45, size * 0.48, size * 0.95);
  if (variant === 'pink') {
    grad.addColorStop(0, '#FFCCD9');
    grad.addColorStop(0.28, '#EC6E96');
    grad.addColorStop(0.68, '#C83566');
    grad.addColorStop(0.92, '#8E1D43');
    grad.addColorStop(1, '#520E25');
  } else {
    grad.addColorStop(0, '#FFEAB8');
    grad.addColorStop(0.3, '#EBB146');
    grad.addColorStop(0.7, '#C47E1E');
    grad.addColorStop(0.92, '#8A5210');
    grad.addColorStop(1, '#4C2A06');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Crisp organic wing veins radiating from base for vivid contrast against light pages
  ctx.strokeStyle = variant === 'pink' ? 'rgba(68, 14, 34, 0.72)' : 'rgba(62, 34, 6, 0.72)';
  ctx.lineWidth = 3.2;
  for (let i = 0; i < 8; i++) {
    const endY = size * (0.1 + i * 0.115);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.quadraticCurveTo(size * 0.48, (size * 0.5 + endY) * 0.5 - 12, size, endY);
    ctx.stroke();
  }

  // Pearl & iridescent margin spots
  for (let i = 0; i < 6; i++) {
    const sy = size * (0.15 + i * 0.13);
    const sx = size * (0.78 + (i % 2) * 0.06);
    ctx.fillStyle = 'rgba(255, 248, 238, 0.94)';
    ctx.beginPath();
    ctx.arc(sx, sy, 7 - (i % 2) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Delicate rose petal texture with subtle soft vein gradient. */
export function createRosePetalTexture(
  baseHex: string,
  tipHex: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.72, tipHex);
  grad.addColorStop(1, tipHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.4;
  for (let x = 16; x < size; x += 18) {
    ctx.beginPath();
    ctx.moveTo(size / 2, size);
    ctx.quadraticCurveTo(x, size * 0.5, x + (x - size / 2) * 0.15, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Circular embossed champagne-gold age topper medallion texture. */
export function createAgeTopperTexture(age: number, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Subtle gold ring medallion
  const ringGrad = ctx.createLinearGradient(0, 0, size, size);
  ringGrad.addColorStop(0, '#F5E0B5');
  ringGrad.addColorStop(0.5, '#C8984E');
  ringGrad.addColorStop(1, '#8D6424');

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF9F4';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = ringGrad;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(200, 152, 78, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#99641B';
  ctx.font = '700 108px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(age), size / 2, size / 2 + 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
