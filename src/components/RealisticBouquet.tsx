import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  applyStudioEnvironment,
  createContactShadowTexture,
  createFrameScheduler,
  detectSoftwareWebGL,
  getOptimalPixelRatio,
} from '../lib/threeUtils';

interface FallingPetal {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _resizeVec = new THREE.Vector3();
const _normalDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

/** Velvet rose petal CanvasTexture with rich base depth, fine radiating veins, and luminous tip. */
function createVelvetPetalTexture(
  coreHex: string,
  midHex: string,
  tipHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, coreHex);
  grad.addColorStop(0.32, midHex);
  grad.addColorStop(0.78, tipHex);
  grad.addColorStop(1, '#FFF6F8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal velvet edge warmth
  const sideShade = ctx.createLinearGradient(0, 0, size, 0);
  sideShade.addColorStop(0, 'rgba(60, 12, 28, 0.12)');
  sideShade.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  sideShade.addColorStop(1, 'rgba(60, 12, 28, 0.12)');
  ctx.fillStyle = sideShade;
  ctx.fillRect(0, 0, size, size);

  // Fine organic radiating petal veins
  ctx.lineWidth = 1.6;
  for (let i = -7; i <= 7; i++) {
    const t = i / 7;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.18)' : 'rgba(90, 20, 42, 0.09)';
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + t * size * 0.08, size);
    ctx.quadraticCurveTo(
      size * 0.5 + t * size * 0.28,
      size * 0.52,
      size * 0.5 + t * size * 0.48,
      0,
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Matte linen florist wrapping paper texture with delicate woven grain and gold foil top edge. */
function createFloristPaperTexture(
  baseHex: string,
  bottomShadeHex: string,
  hasGoldEdge: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, bottomShadeHex);
  grad.addColorStop(0.55, baseHex);
  grad.addColorStop(1, '#FFF3F6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle cotton linen weave lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  // Printed champagne-gold pin border along top and side edges (follows pleats seamlessly)
  if (hasGoldEdge) {
    ctx.strokeStyle = 'rgba(202, 152, 68, 0.85)';
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, size - 16, size - 16);
    ctx.strokeStyle = 'rgba(232, 196, 128, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Silver-dollar eucalyptus leaf CanvasTexture with soft midrib and dusty sage shading. */
function createEucalyptusTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, '#3D6244');
  grad.addColorStop(0.5, '#598261');
  grad.addColorStop(1, '#7BA081');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft pale dusty midrib
  ctx.strokeStyle = 'rgba(218, 232, 214, 0.58)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size);
  ctx.lineTo(size * 0.5, size * 0.08);
  ctx.stroke();

  // Delicate diagonal side veins
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(218, 232, 214, 0.34)';
  for (let i = 1; i <= 5; i++) {
    const y = size * (1 - i * 0.16);
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.3, y - 10, size * 0.14, y - 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.7, y - 10, size * 0.86, y - 18);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Grid-subdivided parametric velvet rose petal with normalized 0..1 UVs and realistic lip curl. */
function createVelvetPetalGeometry(
  width = 0.27,
  height = 0.33,
  uSegs = 10,
  vSegs = 10,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    // Rounded heart-shaped rose petal silhouette width profile
    const halfW =
      width *
      0.5 *
      Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI * 0.96), 0.72) *
      (0.88 + v * 0.26);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = (u - 0.5) * 2; // -1..1 across petal width

      // Delicate heart notch / peak near upper center
      const tipWave = v > 0.75 ? Math.cos(s * Math.PI * 0.5) * 0.014 * ((v - 0.75) / 0.25) : 0;
      const x = s * halfW;
      const y = v * height + tipWave;

      // Smooth deep cup + natural upper lip roll outward + soft velvet edge ruffle
      const cupX = (1 - s * s) * 0.072 * Math.sin(v * Math.PI * 0.92);
      const bellyZ = Math.pow(Math.sin(v * Math.PI * 0.86), 1.15) * 0.068;
      const lipCurl = v > 0.58 ? Math.pow((v - 0.58) / 0.42, 1.9) * (0.095 + Math.abs(s) * 0.032) : 0;
      const ruffle = Math.sin(s * Math.PI * 2.2) * 0.011 * Math.pow(v, 1.8);
      const z = bellyZ + cupX - lipCurl + ruffle;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Grid-subdivided curved eucalyptus leaf with gentle V-midrib fold and normalized UVs. */
function createEucalyptusLeafGeometry(width = 0.26, length = 0.48): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const halfW = width * 0.5 * Math.sin(Math.pow(v, 0.78) * Math.PI);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = (u - 0.5) * 2;
      const x = s * halfW;
      const y = v * length;
      const fold = Math.abs(s) * 0.036 * Math.sin(v * Math.PI);
      const droop = -Math.pow(v, 1.8) * 0.095;
      positions.push(x, y, fold + droop);
      uvs.push(u, v);
    }
  }

  const row = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Tapered pleated florist wrapping paper sheet fanning smoothly upward from the cinched waist. */
function createPleatedWrapSheet(
  baseRadius: number,
  topRadius: number,
  arcAngle: number,
  height: number,
  pleatCount: number,
  pleatAmp: number,
  topFlare: number,
): THREE.BufferGeometry {
  const uSegs = 22;
  const vSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const ease = Math.pow(v, 0.9);
    const flare = v > 0.65 ? Math.pow((v - 0.65) / 0.35, 2) * topFlare : 0;
    const rBase = THREE.MathUtils.lerp(baseRadius, topRadius, ease) + flare;
    const yBase = v * height;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = (u - 0.5) * 2; // -1..1
      const angle = s * (arcAngle * 0.5) * (0.72 + v * 0.28);
      const pleat = Math.sin(u * Math.PI * pleatCount) * pleatAmp * (0.18 + v * 0.92);
      const cornerLift = Math.sin(u * Math.PI) * 0.14 * Math.pow(v, 1.4);
      const r = rBase + pleat;
      const x = Math.sin(angle) * r;
      const z = -Math.cos(angle) * r;
      const y = yBase + cornerLift;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Wide flat sculpted satin ribbon loop geometry emerging cleanly from the center knot. */
function createFlatRibbonLoop(
  side: -1 | 1,
  width = 0.135,
  reach = 0.42,
  lift = 0.19,
  depth = 0.17,
): THREE.BufferGeometry {
  const segs = 24;
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * reach * 0.48, lift * 0.95, depth * 0.85),
      new THREE.Vector3(side * reach, lift * 0.18, depth * 0.52),
      new THREE.Vector3(side * reach * 0.58, -lift * 0.72, depth * 0.65),
      new THREE.Vector3(0, -0.025, 0.015),
    ],
    false,
  );

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const binorm = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    curve.getTangent(t, tangent).normalize();
    // Pinch ribbon slightly at the knot so it tucks cleanly inside
    const w = width * (0.48 + 0.58 * Math.sin(t * Math.PI));
    binorm.set(0, 0.92, -0.35).normalize();
    // Keep ribbon broad horizontally near the outer loop
    const cross = tangent.clone().cross(binorm);
    if (cross.lengthSq() > 0.001) {
      binorm.copy(cross).cross(tangent).normalize();
    }
    const half = w * 0.5;
    positions.push(p.x - binorm.x * half, p.y - binorm.y * half, p.z - binorm.z * half);
    positions.push(p.x + binorm.x * half, p.y + binorm.y * half, p.z + binorm.z * half);
    uvs.push(0, t, 1, t);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Draped flat satin ribbon tail with a crisp V-notch cut at the tip. */
function createRibbonTailGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 16;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.04, -0.02, 0.015),
    new THREE.Vector3(side * 0.15, -0.26, 0.04),
    new THREE.Vector3(side * 0.24, -0.54, -0.01),
    new THREE.Vector3(side * 0.29, -0.80, -0.08),
  ]);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const width = 0.115;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const w = width * (0.68 + t * 0.42);
    const half = w * 0.5;
    const twist = side * t * 0.22;
    const ox = Math.cos(twist) * half;
    const oz = Math.sin(twist) * half;
    positions.push(p.x - ox, p.y, p.z - oz);
    positions.push(p.x + ox, p.y, p.z + oz);
    uvs.push(0, t, 1, t);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }

  // Swallowtail notch tip points
  const endP = curve.getPoint(1);
  const wEnd = width * 1.1;
  const notchY = endP.y + 0.095;
  const tipLIdx = positions.length / 3;
  positions.push(endP.x - wEnd * 0.5, endP.y - 0.08, endP.z - 0.01);
  uvs.push(0, 1);
  const tipMIdx = positions.length / 3;
  positions.push(endP.x, notchY, endP.z);
  uvs.push(0.5, 0.92);
  const tipRIdx = positions.length / 3;
  positions.push(endP.x + wEnd * 0.5, endP.y - 0.08, endP.z + 0.01);
  uvs.push(1, 1);

  const lastL = segs * 2;
  const lastR = segs * 2 + 1;
  indices.push(lastL, tipLIdx, tipMIdx, lastL, tipMIdx, lastR, lastR, tipMIdx, tipRIdx);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function RealisticBouquet() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let initialized = false;
    let isVisible = false;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (initialized || disposed) return;
      initialized = true;

      const width = mount.clientWidth || 400;
      const height = mount.clientHeight || 420;
      const isSoftwareGl = detectSoftwareWebGL();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
          premultipliedAlpha: true,
        });
      } catch {
        return;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(getOptimalPixelRatio(isSoftwareGl));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = !isSoftwareGl && window.innerWidth >= 768;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.background = 'transparent';
      mount.appendChild(renderer.domElement);

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      const scene = new THREE.Scene();
      scene.background = null;
      const envTex = applyStudioEnvironment(renderer, scene);

      const fov = 32;
      const aspect = width / height;
      const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 45);
      const computeFitDistance = (a: number) => {
        const halfTanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
        const distV = 2.02 / halfTanV;
        const distH = 2.05 / (halfTanV * Math.max(0.6, a));
        return Math.max(6.6, distV, distH);
      };

      const viewDir = new THREE.Vector3(0.28, 1.5, 6.2).normalize();
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.14, 0);
      camera.position.copy(controls.target).addScaledVector(viewDir, computeFitDistance(aspect));

      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minPolarAngle = Math.PI * 0.18;
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.autoRotate = !isSoftwareGl;
      controls.autoRotateSpeed = 0.72;
      controls.update();

      // Balanced studio 3-point warm/cool lighting
      const hemi = new THREE.HemisphereLight('#FFF7F9', '#9C7380', 0.96);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFF2E0', 2.05);
      keyLight.position.set(3.8, 6.4, 4.9);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
        keyLight.shadow.camera.left = -2.2;
        keyLight.shadow.camera.right = 2.2;
        keyLight.shadow.camera.top = 2.2;
        keyLight.shadow.camera.bottom = -2.2;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#F6B8CC', 0.92);
      rimLight.position.set(-4.4, 3.0, -3.6);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight('#FAE6D4', 0.52);
      fillLight.position.set(-2.4, 1.0, 4.0);
      scene.add(fillLight);

      const bouquet = new THREE.Group();
      scene.add(bouquet);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const geos: THREE.BufferGeometry[] = [];
      const mats: THREE.Material[] = [];
      const texs: THREE.Texture[] = [];
      const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        geos.push(g);
        return g;
      };
      const tMat = <T extends THREE.Material>(m: T): T => {
        mats.push(m);
        return m;
      };
      const tTex = <T extends THREE.Texture>(t: T): T => {
        texs.push(t);
        return t;
      };

      // Soft contact shadow grounded right under the bouquet stems
      const shadowTex = tTex(createContactShadowTexture());
      const contactShadow = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(2.6, 2.6)),
        tMat(
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.34,
          }),
        ),
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = -1.42;
      scene.add(contactShadow);

      // Rich high-contrast velvet rose palettes (with full UV gradient!)
      const texBerry = tTex(createVelvetPetalTexture('#5B0F2B', '#A92A56', '#E06E96', maxAniso));
      const texBlush = tTex(createVelvetPetalTexture('#93244B', '#D45A84', '#F6ACC6', maxAniso));
      const texPeach = tTex(createVelvetPetalTexture('#A94330', '#DF7962', '#F7BFA8', maxAniso));
      const texIvory = tTex(createVelvetPetalTexture('#B88B68', '#E2C3A6', '#FAF0E6', maxAniso));

      const makePetalMat = (map: THREE.Texture, sheenHex: string) =>
        tMat(
          new THREE.MeshPhysicalMaterial({
            map,
            roughness: 0.68,
            metalness: 0.0,
            sheen: 0.55,
            sheenRoughness: 0.62,
            sheenColor: new THREE.Color(sheenHex),
            side: THREE.DoubleSide,
          }),
        );

      const petalMatBerry = makePetalMat(texBerry, '#F5A2BD');
      const petalMatBlush = makePetalMat(texBlush, '#FCD0DF');
      const petalMatPeach = makePetalMat(texPeach, '#FBD2C4');
      const petalMatIvory = makePetalMat(texIvory, '#FFF2E6');

      // Matte cotton linen florist papers + printed gold foil pin edge
      const paperOuterTex = tTex(createFloristPaperTexture('#D4849D', '#AE5F79', true, maxAniso));
      const paperBlushTex = tTex(createFloristPaperTexture('#EAC0CE', '#CC96A8', true, maxAniso));
      const paperTissueTex = tTex(createFloristPaperTexture('#FBF4EE', '#EADCD2', false, maxAniso));
      const leafTex = tTex(createEucalyptusTexture(maxAniso));

      const wrapOuterMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: paperOuterTex,
          roughness: 0.86,
          sheen: 0.28,
          sheenColor: new THREE.Color('#F2C2D1'),
          side: THREE.DoubleSide,
        }),
      );
      const wrapBlushMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: paperBlushTex,
          roughness: 0.85,
          sheen: 0.25,
          sheenColor: new THREE.Color('#FDE4EC'),
          side: THREE.DoubleSide,
        }),
      );
      const tissueMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: paperTissueTex,
          roughness: 0.92,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        }),
      );
      const goldRibbonMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#CE9230',
          roughness: 0.26,
          metalness: 0.82,
          clearcoat: 0.55,
          clearcoatRoughness: 0.24,
          side: THREE.DoubleSide,
        }),
      );
      const eucalyptusMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: leafTex,
          roughness: 0.62,
          sheen: 0.26,
          sheenColor: new THREE.Color('#BDD4BE'),
          side: THREE.DoubleSide,
        }),
      );
      const calyxMat = tMat(new THREE.MeshStandardMaterial({ color: '#426444', roughness: 0.72, side: THREE.DoubleSide }));
      const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#38573B', roughness: 0.78 }));
      const stemCutMat = tMat(new THREE.MeshStandardMaterial({ color: '#869F74', roughness: 0.82 }));
      const floretMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFBF5', roughness: 0.48 }));
      const floretCenterMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8C66D', roughness: 0.52 }));

      // ---- 1. CINCHED WAIST & LOWER WRAPPED CONE ----
      const waistY = -0.34;
      const lowerConePts = [
        new THREE.Vector2(0.155, -1.08),
        new THREE.Vector2(0.195, -0.78),
        new THREE.Vector2(0.245, -0.44),
        new THREE.Vector2(0.258, waistY),
        new THREE.Vector2(0.32, -0.18),
        new THREE.Vector2(0.64, 0.24),
        new THREE.Vector2(0.84, 0.52),
      ];
      const lowerCone = new THREE.Mesh(tGeo(new THREE.LatheGeometry(lowerConePts, 40)), wrapOuterMat);
      lowerCone.castShadow = !isSoftwareGl;
      lowerCone.receiveShadow = !isSoftwareGl;
      bouquet.add(lowerCone);

      // Subtle inner blush paper lining folded tightly along lower opening
      const innerBottomCone = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.24, 0.145, 0.72, 24, 1, true)),
        wrapBlushMat,
      );
      innerBottomCone.position.y = -0.72;
      bouquet.add(innerBottomCone);

      // Real bundled floral stems emerging cleanly below the lower cone with cut ends
      const stemGeo = tGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.76, 8));
      const stemCapGeo = tGeo(new THREE.CircleGeometry(0.023, 8));
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const dist = i === 0 ? 0 : 0.068 + (i % 2) * 0.022;
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(Math.cos(ang) * dist, -0.96 - (i % 3) * 0.03, Math.sin(ang) * dist);
        stem.rotation.set(Math.sin(ang) * 0.055, 0, -Math.cos(ang) * 0.055);
        bouquet.add(stem);

        const cap = new THREE.Mesh(stemCapGeo, stemCutMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.y = -0.381;
        stem.add(cap);
      }

      // ---- 2. KOREAN LUXURY PLEATED FLORIST WRAP (5 FANNED LAYERS + IVORY TISSUE) ----
      const backFanGeo = tGeo(createPleatedWrapSheet(0.26, 1.38, 1.48, 1.88, 5, 0.055, 0.22));
      const sideFanGeo = tGeo(createPleatedWrapSheet(0.26, 1.18, 1.24, 1.56, 4, 0.045, 0.18));
      const frontLapelGeo = tGeo(createPleatedWrapSheet(0.27, 1.02, 1.18, 0.96, 3, 0.036, 0.14));
      const tissueSheetGeo = tGeo(createPleatedWrapSheet(0.25, 1.06, 1.52, 1.36, 7, 0.042, 0.12));

      // Tall central dusty-rose back halo sheet
      const backCenter = new THREE.Mesh(backFanGeo, wrapBlushMat);
      backCenter.position.set(0, waistY, 0);
      backCenter.rotation.set(-0.08, 0, 0);
      bouquet.add(backCenter);

      // Left & right angled outer rose wings
      const backLeft = new THREE.Mesh(sideFanGeo, wrapOuterMat);
      backLeft.position.set(0, waistY, 0);
      backLeft.rotation.set(-0.06, 0.62, 0.08);
      bouquet.add(backLeft);

      const backRight = new THREE.Mesh(sideFanGeo, wrapOuterMat);
      backRight.position.set(0, waistY, 0);
      backRight.rotation.set(-0.06, -0.62, -0.08);
      bouquet.add(backRight);

      // Soft lower folded front lapels framing the roses cleanly around the ribbon
      const frontLeft = new THREE.Mesh(frontLapelGeo, wrapBlushMat);
      frontLeft.position.set(0, waistY, 0);
      frontLeft.rotation.set(0.08, 2.38, 0.05);
      bouquet.add(frontLeft);

      const frontRight = new THREE.Mesh(frontLapelGeo, wrapBlushMat);
      frontRight.position.set(0, waistY, 0);
      frontRight.rotation.set(0.08, -2.38, -0.05);
      bouquet.add(frontRight);

      // Delicate crinkled ivory tissue paper tucked neatly inside the rose wrap
      [0, Math.PI * 0.52, -Math.PI * 0.52, Math.PI].forEach((yaw, idx) => {
        const tissue = new THREE.Mesh(tissueSheetGeo, tissueMat);
        tissue.position.set(0, waistY + 0.05, 0);
        tissue.rotation.set(0, yaw, 0);
        tissue.scale.setScalar(idx === 3 ? 0.78 : 0.94);
        bouquet.add(tissue);
      });

      // ---- 3. SCULPTED CHAMPAGNE-GOLD SATIN RIBBON BAND, BOW & DRAPED TAILS ----
      const ribbonBandPts = [
        new THREE.Vector2(0.245, -0.45),
        new THREE.Vector2(0.275, -0.37),
        new THREE.Vector2(0.276, -0.31),
        new THREE.Vector2(0.268, -0.23),
      ];
      const ribbonBand = new THREE.Mesh(tGeo(new THREE.LatheGeometry(ribbonBandPts, 36)), goldRibbonMat);
      bouquet.add(ribbonBand);

      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, waistY + 0.01, 0.272);
      bouquet.add(bowGroup);

      const loopL = new THREE.Mesh(tGeo(createFlatRibbonLoop(-1, 0.14, 0.42, 0.19, 0.16)), goldRibbonMat);
      const loopR = new THREE.Mesh(tGeo(createFlatRibbonLoop(1, 0.14, 0.42, 0.19, 0.16)), goldRibbonMat);
      bowGroup.add(loopL, loopR);

      // Second smaller angled upper accent loops for lush florist bow silhouette
      const loopL2 = new THREE.Mesh(tGeo(createFlatRibbonLoop(-1, 0.11, 0.34, 0.24, 0.12)), goldRibbonMat);
      loopL2.rotation.z = -0.26;
      const loopR2 = new THREE.Mesh(tGeo(createFlatRibbonLoop(1, 0.11, 0.34, 0.24, 0.12)), goldRibbonMat);
      loopR2.rotation.z = 0.26;
      bowGroup.add(loopL2, loopR2);

      // Crisp folded satin center knot
      const knot = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.11, 0.135, 0.095, 3, 3, 2)),
        goldRibbonMat,
      );
      knot.scale.set(1, 1, 0.9);
      knot.position.set(0, 0.005, 0.025);
      bowGroup.add(knot);

      // Smooth flowing double notched ribbon tails draped over the lower cone
      const tailL = new THREE.Mesh(tGeo(createRibbonTailGeometry(-1)), goldRibbonMat);
      const tailR = new THREE.Mesh(tGeo(createRibbonTailGeometry(1)), goldRibbonMat);
      bowGroup.add(tailL, tailR);

      // ---- 4. LUSH VELVET GARDEN ROSES WITH CLOSED BUDS & CALYX SEPAL CUPS ----
      const petalGeo = tGeo(createVelvetPetalGeometry(0.27, 0.34, 10, 10));
      const budCoreGeo = tGeo(new THREE.ConeGeometry(0.055, 0.15, 10, 1, false));
      const sepalGeo = tGeo(createEucalyptusLeafGeometry(0.1, 0.24));

      const buildRose = (mat: THREE.Material, scale = 1, petalCount = 24): THREE.Group => {
        const rose = new THREE.Group();

        // Tight inner bud core so zero gaps appear looking straight into the heart
        const core = new THREE.Mesh(budCoreGeo, mat);
        core.position.y = 0.068;
        core.rotation.x = Math.PI;
        rose.add(core);

        // Golden-angle spiral of lush velvet petals opening smoothly outward
        for (let i = 0; i < petalCount; i++) {
          const t = i / (petalCount - 1);
          const angle = i * 2.39996;
          const radius = 0.018 + Math.pow(t, 0.95) * 0.175;
          const p = new THREE.Mesh(petalGeo, mat);
          p.position.set(Math.cos(angle) * radius, (1 - t) * 0.028 - t * 0.048, Math.sin(angle) * radius);
          p.rotation.order = 'YXZ';
          p.rotation.y = -angle + Math.PI * 0.5;
          p.rotation.x = 0.14 + Math.pow(t, 1.06) * 0.92;
          const s = 0.44 + t * 0.78;
          p.scale.set(s, s, s);
          rose.add(p);
        }

        // Subtle green calyx cup with 5 sepals underneath each rose
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const sepal = new THREE.Mesh(sepalGeo, calyxMat);
          sepal.position.set(Math.cos(a) * 0.06, -0.05, Math.sin(a) * 0.06);
          sepal.rotation.order = 'YXZ';
          sepal.rotation.y = -a + Math.PI * 0.5;
          sepal.rotation.x = 1.62;
          rose.add(sepal);
        }

        rose.scale.setScalar(scale);
        return rose;
      };

      // Dense, lush floral dome centered at (0, 0.50, 0) with outward normal orientation
      const domeCenter = new THREE.Vector3(0, 0.44, 0);
      const roseSpecs: Array<{ pos: [number, number, number]; mat: THREE.Material; scale: number; petals: number }> = [
        // Top hero crown
        { pos: [0, 1.04, 0.06], mat: petalMatBerry, scale: 1.12, petals: 24 },
        { pos: [-0.34, 0.98, -0.18], mat: petalMatIvory, scale: 0.94, petals: 22 },
        { pos: [0.34, 0.98, -0.18], mat: petalMatPeach, scale: 0.94, petals: 22 },
        // Mid lush ring
        { pos: [-0.46, 0.80, 0.24], mat: petalMatBlush, scale: 1.02, petals: 22 },
        { pos: [0.46, 0.80, 0.24], mat: petalMatIvory, scale: 1.0, petals: 22 },
        { pos: [0, 0.78, 0.52], mat: petalMatPeach, scale: 1.04, petals: 24 },
        { pos: [0, 0.84, -0.48], mat: petalMatBlush, scale: 0.92, petals: 20 },
        // Outer apron tucked gracefully inside the ivory tissue rim
        { pos: [-0.66, 0.62, -0.06], mat: petalMatBerry, scale: 0.86, petals: 20 },
        { pos: [0.66, 0.62, -0.06], mat: petalMatBlush, scale: 0.86, petals: 20 },
        { pos: [-0.38, 0.56, 0.58], mat: petalMatIvory, scale: 0.84, petals: 20 },
        { pos: [0.38, 0.56, 0.58], mat: petalMatBerry, scale: 0.84, petals: 20 },
        // Charming smaller rosebuds peeking out between main roses
        { pos: [-0.22, 1.06, 0.30], mat: petalMatPeach, scale: 0.54, petals: 14 },
        { pos: [0.24, 1.05, 0.28], mat: petalMatBerry, scale: 0.52, petals: 14 },
        { pos: [-0.58, 0.84, 0.32], mat: petalMatIvory, scale: 0.50, petals: 14 },
        { pos: [0.58, 0.84, 0.32], mat: petalMatPeach, scale: 0.50, petals: 14 },
        { pos: [-0.52, 0.74, -0.38], mat: petalMatIvory, scale: 0.48, petals: 12 },
        { pos: [0.52, 0.74, -0.38], mat: petalMatBlush, scale: 0.48, petals: 12 },
      ];

      roseSpecs.forEach((spec) => {
        const rose = buildRose(spec.mat, spec.scale, spec.petals);
        rose.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        _normalDir.copy(rose.position).sub(domeCenter).normalize();
        rose.quaternion.setFromUnitVectors(_upVec, _normalDir);
        bouquet.add(rose);
      });

      // ---- 5. ORGANIC EUCALYPTUS LEAVES RADIATING FROM THE DOME RIM ----
      const leafGeo = tGeo(createEucalyptusLeafGeometry(0.28, 0.52));
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + 0.1;
        const leaf = new THREE.Mesh(leafGeo, eucalyptusMat);
        const rad = 0.62 + (i % 2) * 0.1;
        leaf.position.set(Math.cos(ang) * rad, 0.44 + (i % 3) * 0.1, Math.sin(ang) * rad);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = -ang + Math.PI * 0.5;
        leaf.rotation.x = 0.52 + (i % 2) * 0.28;
        leaf.scale.setScalar(0.8 + (i % 3) * 0.12);
        bouquet.add(leaf);
      }

      // ---- 6. REAL BRANCHED BABY'S BREATH SPRIGS (NO FLOATING BALLS) ----
      const twigGeo = tGeo(new THREE.CylinderGeometry(0.008, 0.011, 0.34, 5));
      const floretPetalGeo = tGeo(new THREE.OctahedronGeometry(0.025, 1));
      const floretCoreGeo = tGeo(new THREE.SphereGeometry(0.011, 6, 6));

      const sprigAnchors: Array<[number, number, number]> = [
        [-0.22, 0.88, -0.32],
        [0.26, 0.86, -0.30],
        [-0.56, 0.72, 0.08],
        [0.56, 0.72, 0.08],
        [-0.20, 0.78, 0.48],
        [0.22, 0.78, 0.48],
        [0.0, 0.96, -0.22],
        [-0.44, 0.84, -0.14],
        [0.44, 0.84, -0.14],
      ];

      sprigAnchors.forEach(([ax, ay, az], idx) => {
        const sprig = new THREE.Group();
        sprig.position.set(ax * 0.78, ay - 0.16, az * 0.78);
        _normalDir.set(ax, ay - 0.42, az).normalize();
        sprig.quaternion.setFromUnitVectors(_upVec, _normalDir);

        const mainStem = new THREE.Mesh(twigGeo, stemMat);
        mainStem.position.y = 0.17;
        sprig.add(mainStem);

        // 3 delicate branching floret clusters attached directly to twig tips
        for (let b = 0; b < 3; b++) {
          const ba = (b / 3) * Math.PI * 2 + idx * 0.7;
          const bx = Math.cos(ba) * 0.072;
          const bz = Math.sin(ba) * 0.072;
          const by = 0.28 + (b === 0 ? 0.08 : 0.02);

          const subStem = new THREE.Mesh(twigGeo, stemMat);
          subStem.scale.set(0.6, 0.34, 0.6);
          subStem.position.set(bx * 0.5, by - 0.055, bz * 0.5);
          subStem.rotation.set(bz * 4.5, 0, -bx * 4.5);
          sprig.add(subStem);

          const blossom = new THREE.Mesh(floretPetalGeo, floretMat);
          blossom.position.set(bx, by, bz);
          blossom.scale.set(1.15, 0.68, 1.15);
          sprig.add(blossom);

          const center = new THREE.Mesh(floretCoreGeo, floretCenterMat);
          center.position.set(bx, by + 0.012, bz);
          sprig.add(center);
        }

        bouquet.add(sprig);
      });

      // ---- 7. INTERACTIVE FALLING VELVET PETAL SHOWER ON CLICK/TAP ----
      const fallingGeo = tGeo(createVelvetPetalGeometry(0.11, 0.145, 5, 5));
      const fallingPetals: FallingPetal[] = [];
      let bounceScale = 1;
      let bounceVel = 0;

      const triggerBloomShower = () => {
        bounceVel = 1.45;
        const palette = [petalMatBerry, petalMatBlush, petalMatPeach, petalMatIvory];
        for (let i = 0; i < 20; i++) {
          const mesh = new THREE.Mesh(fallingGeo, palette[i % palette.length]);
          const ang = Math.random() * Math.PI * 2;
          const r = 0.12 + Math.random() * 0.68;
          mesh.position.set(Math.cos(ang) * r, 0.92 + Math.random() * 0.28, Math.sin(ang) * r);
          mesh.scale.setScalar(0.72 + Math.random() * 0.5);
          scene.add(mesh);
          fallingPetals.push({
            mesh,
            vel: new THREE.Vector3(
              Math.cos(ang) * (0.58 + Math.random() * 1.05),
              1.05 + Math.random() * 1.35,
              Math.sin(ang) * (0.58 + Math.random() * 1.05),
            ),
            rotVel: new THREE.Vector3(
              (Math.random() - 0.5) * 4.5,
              (Math.random() - 0.5) * 4.5,
              (Math.random() - 0.5) * 4.5,
            ),
            life: 0,
            maxLife: 1.8 + Math.random() * 0.85,
          });
        }
      };

      let pointerDownAt = { x: 0, y: 0 };
      const onPointerDown = (e: PointerEvent) => {
        pointerDownAt = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - pointerDownAt.x, e.clientY - pointerDownAt.y);
        if (dist < 6) {
          triggerBloomShower();
        }
      };
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const onResize = () => {
        const w = mount.clientWidth || 400;
        const h = mount.clientHeight || 420;
        const nextAspect = w / h;
        camera.aspect = nextAspect;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        _resizeVec.subVectors(camera.position, controls.target).normalize();
        camera.position.copy(controls.target).addScaledVector(_resizeVec, computeFitDistance(nextAspect));
        controls.update();
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(mount);

      const scheduler = createFrameScheduler(renderer, isSoftwareGl);
      let lastTime = performance.now();
      let elapsed = 0;

      const tick = () => {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        // Damped spring bounce on click + subtle breathing float
        const force = (1 - bounceScale) * 28;
        bounceVel = (bounceVel + force * dt) * Math.exp(-5.6 * dt);
        bounceScale += bounceVel * dt;
        bouquet.scale.setScalar(bounceScale);
        bouquet.position.y = Math.sin(elapsed * 1.25) * 0.025;
        bouquet.rotation.z = Math.sin(elapsed * 0.85) * 0.018;

        for (let i = fallingPetals.length - 1; i >= 0; i--) {
          const p = fallingPetals[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            scene.remove(p.mesh);
            fallingPetals.splice(i, 1);
            continue;
          }
          p.vel.y -= 1.75 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += p.rotVel.x * dt;
          p.mesh.rotation.y += p.rotVel.y * dt;
          p.mesh.rotation.z += p.rotVel.z * dt;
          const fade = Math.max(0, 1 - p.life / p.maxLife);
          p.mesh.scale.setScalar(fade * 1.02);
        }

        if (isVisible && !contextLost && !renderer.getContext().isContextLost()) {
          controls.update();
          renderer.render(scene, camera);
        }
        scheduler.scheduleNext(tick);
      };

      tick();

      cleanupScene = () => {
        scheduler.stop();
        ro.disconnect();
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        fallingPetals.forEach((p) => scene.remove(p.mesh));
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
        envTex?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
      };
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (entry.isIntersecting) {
          initScene();
        }
      },
      { rootMargin: '420px 0px' },
    );
    io.observe(mount);

    return () => {
      disposed = true;
      io.disconnect();
      cleanupScene?.();
    };
  }, []);

  return (
    <div className="relative flex w-full items-center justify-center">
      <div
        ref={mountRef}
        className="relative aspect-square w-full max-w-[440px] cursor-grab bg-transparent active:cursor-grabbing"
        aria-label="Buket bunga mawar 3D interaktif geser untuk memutar dan ketuk untuk menggugurkan kelopak"
      />
    </div>
  );
}
