import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { launchConfetti } from '../lib/confetti';
import {
  applyStudioEnvironment,
  createContactShadowTexture,
  createFrameScheduler,
  createGlowTexture,
  detectSoftwareWebGL,
  getOptimalPixelRatio,
} from '../lib/threeUtils';

interface GiftBox3DProps {
  /** External trigger (e.g. when a wish is saved) to pop the box open automatically. */
  isOpen: boolean;
  onToggleOpen: (nextOpen: boolean) => void;
  ariaLabel?: string;
}

interface SparkleParticle {
  mesh: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseScale: number;
  swayOffset: number;
}

/** Procedural luxury matte gift-wrap texture with subtle linen grain & soft champagne-gold dots. */
function createGiftWrapTexture(baseHex: string, dotHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven linen sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  // Soft diagonal champagne-gold polka motif for crisp 3D read
  ctx.fillStyle = dotHex;
  const step = 32;
  for (let y = 0; y < size + step; y += step) {
    const rowShift = ((y / step) % 2) * (step / 2);
    for (let x = -step; x < size + step; x += step) {
      ctx.beginPath();
      ctx.arc(x + rowShift, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Crisp 4-point star sparkle sprite texture. */
function createSparkleTexture(colorHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 2, c, c, c * 0.85);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.28, colorHex);
  grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Sharp star rays
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.moveTo(c, c - 46);
  ctx.quadraticCurveTo(c + 5, c - 5, c + 46, c);
  ctx.quadraticCurveTo(c + 5, c + 5, c, c + 46);
  ctx.quadraticCurveTo(c - 5, c + 5, c - 46, c);
  ctx.quadraticCurveTo(c - 5, c - 5, c, c - 46);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Extruded beveled heart shape for the levitating surprise jewel. */
function createHeartGeometry(scale = 0.28, depth = 0.08): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.92 * scale);
  shape.bezierCurveTo(1.25 * scale, -0.15 * scale, 1.38 * scale, 0.96 * scale, 0.56 * scale, 1.08 * scale);
  shape.bezierCurveTo(0.2 * scale, 1.12 * scale, 0.04 * scale, 0.78 * scale, 0, 0.6 * scale);
  shape.bezierCurveTo(-0.04 * scale, 0.78 * scale, -0.2 * scale, 1.12 * scale, -0.56 * scale, 1.08 * scale);
  shape.bezierCurveTo(-1.38 * scale, 0.96 * scale, -1.25 * scale, -0.15 * scale, 0, -0.92 * scale);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.032,
    bevelSegments: 4,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

/** Sculpted satin ribbon loop curve for the bow on top of the gift lid. */
function createBowLoopGeometry(mirrorX: number, scale = 1): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0),
    new THREE.Vector3(0.24 * mirrorX * scale, 0.24 * scale, 0.08 * scale),
    new THREE.Vector3(0.56 * mirrorX * scale, 0.28 * scale, 0.02 * scale),
    new THREE.Vector3(0.58 * mirrorX * scale, 0.08 * scale, -0.04 * scale),
    new THREE.Vector3(0.26 * mirrorX * scale, 0.02, -0.05 * scale),
    new THREE.Vector3(0, 0.03, 0),
  ]);
  return new THREE.TubeGeometry(curve, 28, 0.046 * scale, 10, false);
}

/** Sculpted hanging ribbon tail curve draping across the lid front edge. */
function createRibbonTailGeometry(mirrorX: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03 * mirrorX, 0.04, 0.04),
    new THREE.Vector3(0.16 * mirrorX, 0.03, 0.28),
    new THREE.Vector3(0.32 * mirrorX, -0.01, 0.56),
    new THREE.Vector3(0.38 * mirrorX, -0.08, 0.72),
  ]);
  return new THREE.TubeGeometry(curve, 20, 0.032, 8, false);
}

/** Rounded-edge gift box profile extruded cleanly for plush tactile silhouettes. */
function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.4, hd * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 10,
  });
  // Orient vertically with bottom seated flush at y = 0
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

const _tmpVec = new THREE.Vector3();

export function GiftBox3D({
  isOpen,
  onToggleOpen,
  ariaLabel = 'Kotak kado 3D interaktif',
}: GiftBox3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isOpenRef = useRef(isOpen);
  const onToggleRef = useRef(onToggleOpen);
  const burstRef = useRef<() => void>(() => {});
  const prevOpenPropRef = useRef(isOpen);

  onToggleRef.current = onToggleOpen;

  useEffect(() => {
    const justOpened = isOpen && !prevOpenPropRef.current;
    prevOpenPropRef.current = isOpen;
    isOpenRef.current = isOpen;
    if (justOpened) {
      burstRef.current();
    }
  }, [isOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let initialized = false;
    let isVisible = false;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (initialized || disposed) return;
      initialized = true;

      const isSoftwareGl = detectSoftwareWebGL();
      const width = Math.max(container.clientWidth, 240);
      const height = Math.max(container.clientHeight, 240);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(getOptimalPixelRatio(isSoftwareGl));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.shadowMap.enabled = !isSoftwareGl && window.innerWidth >= 768;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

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

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const scene = new THREE.Scene();
      const envTex = applyStudioEnvironment(renderer, scene);

      const fov = 34;
      const aspect = width / height;
      const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 35);

      const targetY = 1.02;
      const computeFitDistance = (a: number) => {
        const halfTanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
        // Envelope covers full open lid + bow + floating heart jewel + sparkles + box feet
        const distV = 1.72 / halfTanV;
        const distH = 1.65 / (halfTanV * Math.max(0.55, a));
        return Math.max(5.85, distV, distH);
      };

      const viewDir = new THREE.Vector3(2.4, 2.05, 4.9).normalize();
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, targetY, -0.04);
      camera.position.copy(controls.target).addScaledVector(viewDir, computeFitDistance(aspect));

      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.minPolarAngle = Math.PI * 0.18;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.rotateSpeed = 0.7;
      controls.update();

      // Balanced warm studio rig for crisp gift box & ribbon highlights
      const hemi = new THREE.HemisphereLight('#FFF8F6', '#D5A7B5', 0.95);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFF3E2', 1.9);
      keyLight.position.set(4, 6.5, 4.5);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 14;
        const d = 2.4;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#FFCCDC', 0.95);
      rimLight.position.set(-4.2, 3.4, -3.5);
      scene.add(rimLight);

      const innerLight = new THREE.PointLight('#FFD27A', 0, 4.2, 1.8);
      innerLight.position.set(0, 1.05, 0);
      scene.add(innerLight);

      // Disposal registries
      const geometries: THREE.BufferGeometry[] = [];
      const materials: THREE.Material[] = [];
      const textures: THREE.Texture[] = [];
      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        geometries.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        materials.push(m);
        return m;
      };
      const trackTex = <T extends THREE.Texture>(t: T): T => {
        textures.push(t);
        return t;
      };

      const root = new THREE.Group();
      scene.add(root);

      // Ground contact shadow
      const shadowTex = trackTex(createContactShadowTexture());
      const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.72,
        }),
      );
      const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 3.2)), shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.006;
      scene.add(shadowPlane);

      if (!isSoftwareGl) {
        const catcherMat = trackMat(new THREE.ShadowMaterial({ opacity: 0.16, color: '#642C3B' }));
        const catcher = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8, 8)), catcherMat);
        catcher.rotation.x = -Math.PI / 2;
        catcher.receiveShadow = true;
        scene.add(catcher);
      }

      // Rich high-contrast materials
      const boxTex = trackTex(createGiftWrapTexture('#CC4E77', 'rgba(255, 224, 152, 0.5)', maxAniso));
      const lidTex = trackTex(createGiftWrapTexture('#DC628A', 'rgba(255, 232, 174, 0.56)', maxAniso));

      const boxMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          map: boxTex,
          roughness: 0.68,
          metalness: 0.04,
          sheen: 0.35,
          sheenColor: new THREE.Color('#FFD2E1'),
          sheenRoughness: 0.72,
        }),
      );

      const lidMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          map: lidTex,
          roughness: 0.62,
          metalness: 0.05,
          sheen: 0.42,
          sheenColor: new THREE.Color('#FFE0EC'),
          sheenRoughness: 0.68,
        }),
      );

      const innerVelvetMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#6C1A35',
          roughness: 0.9,
          metalness: 0.02,
          side: THREE.DoubleSide,
        }),
      );

      const goldRibbonMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#E0A53C',
          roughness: 0.24,
          metalness: 0.88,
          clearcoat: 0.65,
          clearcoatRoughness: 0.18,
          emissive: '#3D2604',
          emissiveIntensity: 0.16,
        }),
      );

      const heartMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#E02863',
          emissive: '#8A0F38',
          emissiveIntensity: 0.48,
          roughness: 0.16,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        }),
      );

      const parchmentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFF6E8',
          roughness: 0.78,
          metalness: 0.0,
        }),
      );

      // 1. Gift Box Base Body
      const baseGroup = new THREE.Group();
      root.add(baseGroup);

      const bodyW = 1.44;
      const bodyH = 1.04;
      const bodyD = 1.44;
      const bodyMesh = new THREE.Mesh(
        trackGeo(createRoundedBoxGeometry(bodyW, bodyH, bodyD, 0.09)),
        boxMat,
      );
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      baseGroup.add(bodyMesh);

      // Recessed dark velvet interior plate so opening the box looks plush & hollow
      const innerPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bodyW - 0.12, 0.06, bodyD - 0.12)),
        innerVelvetMat,
      );
      innerPlate.position.y = bodyH - 0.015;
      baseGroup.add(innerPlate);

      // Raised inner velvet collar rim
      const rimThickness = 0.07;
      const innerWallGeoX = trackGeo(new THREE.BoxGeometry(bodyW - 0.08, 0.12, rimThickness));
      const innerWallGeoZ = trackGeo(new THREE.BoxGeometry(rimThickness, 0.12, bodyD - 0.08));
      [-1, 1].forEach((dir) => {
        const wz = new THREE.Mesh(innerWallGeoX, innerVelvetMat);
        wz.position.set(0, bodyH + 0.04, dir * (bodyD / 2 - rimThickness / 2 - 0.02));
        baseGroup.add(wz);

        const wx = new THREE.Mesh(innerWallGeoZ, innerVelvetMat);
        wx.position.set(dir * (bodyW / 2 - rimThickness / 2 - 0.02), bodyH + 0.04, 0);
        baseGroup.add(wx);
      });

      // Gold satin cross ribbon bands hugging the base body (offset slightly to prevent z-fighting)
      const ribbonW = 0.25;
      const bandZ = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(ribbonW, bodyH + 0.03, bodyD + 0.068)),
        goldRibbonMat,
      );
      bandZ.position.y = (bodyH + 0.03) / 2 + 0.008;
      bandZ.castShadow = true;
      baseGroup.add(bandZ);

      const bandX = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bodyW + 0.068, bodyH + 0.03, ribbonW)),
        goldRibbonMat,
      );
      bandX.position.y = (bodyH + 0.03) / 2 + 0.008;
      bandX.castShadow = true;
      baseGroup.add(bandX);

      // Small gold corner feet so the bottom gleams slightly off the shadow plane
      const footGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
      [-0.58, 0.58].forEach((fx) => {
        [-0.58, 0.58].forEach((fz) => {
          const foot = new THREE.Mesh(footGeo, goldRibbonMat);
          foot.scale.set(1.2, 0.45, 1.2);
          foot.position.set(fx, 0.02, fz);
          baseGroup.add(foot);
        });
      });

      // 2. Surprise Contents Inside the Box (Heart Jewel + Tied Wish Scroll)
      const surpriseGroup = new THREE.Group();
      surpriseGroup.position.set(0, 0.72, 0);
      root.add(surpriseGroup);

      const heartMesh = new THREE.Mesh(trackGeo(createHeartGeometry(0.32, 0.095)), heartMat);
      heartMesh.castShadow = true;
      heartMesh.position.set(0, 0.24, 0.04);
      surpriseGroup.add(heartMesh);

      const glowTex = trackTex(createGlowTexture('255, 198, 128'));
      const heartGlowMat = trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      );
      const heartGlow = new THREE.Sprite(heartGlowMat);
      heartGlow.scale.set(1.45, 1.45, 1);
      heartGlow.position.set(0, 0.24, 0.02);
      surpriseGroup.add(heartGlow);

      // Rolled parchment wish scroll tied with champagne-gold band
      const scrollGroup = new THREE.Group();
      scrollGroup.position.set(0.28, -0.02, -0.14);
      scrollGroup.rotation.set(0.28, -0.35, -0.32);
      const scrollMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.56, 20)),
        parchmentMat,
      );
      scrollMesh.rotation.z = Math.PI / 2;
      scrollMesh.castShadow = true;
      scrollGroup.add(scrollMesh);

      const scrollBand = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.089, 0.018, 10, 24)),
        goldRibbonMat,
      );
      scrollBand.rotation.y = Math.PI / 2;
      scrollGroup.add(scrollBand);
      surpriseGroup.add(scrollGroup);

      // Tiny accent pearl spheres inside cushion
      const pearlGeo = trackGeo(new THREE.SphereGeometry(0.042, 10, 8));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const p = new THREE.Mesh(pearlGeo, goldRibbonMat);
        p.position.set(Math.cos(a) * 0.4, 0.0, Math.sin(a) * 0.4);
        surpriseGroup.add(p);
      }

      // 3. Hinged/Lift-off 3D Lid + Sculpted Double Satin Bow
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, bodyH - 0.02, -bodyD / 2);
      root.add(lidPivot);

      const lidGroup = new THREE.Group();
      lidGroup.position.set(0, 0, bodyD / 2);
      lidPivot.add(lidGroup);

      const lidW = bodyW + 0.14;
      const lidH = 0.28;
      const lidD = bodyD + 0.14;
      const lidMesh = new THREE.Mesh(
        trackGeo(createRoundedBoxGeometry(lidW, lidH, lidD, 0.1)),
        lidMat,
      );
      lidMesh.position.y = -0.04;
      lidMesh.castShadow = true;
      lidMesh.receiveShadow = true;
      lidGroup.add(lidMesh);

      // Lid cross satin ribbons
      const lidBandZ = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(ribbonW + 0.015, lidH + 0.058, lidD + 0.068)),
        goldRibbonMat,
      );
      lidBandZ.position.y = lidH / 2 - 0.012;
      lidBandZ.castShadow = true;
      lidGroup.add(lidBandZ);

      const lidBandX = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(lidW + 0.068, lidH + 0.058, ribbonW + 0.015)),
        goldRibbonMat,
      );
      lidBandX.position.y = lidH / 2 - 0.012;
      lidBandX.castShadow = true;
      lidGroup.add(lidBandX);

      // Satin bow centerpiece seated on lid top
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, lidH + 0.02, 0);
      lidGroup.add(bowGroup);

      // 4 sculpted ribbon loops (primary pair + slightly angled secondary pair)
      const loopGeoL = trackGeo(createBowLoopGeometry(-1, 1.0));
      const loopGeoR = trackGeo(createBowLoopGeometry(1, 1.0));
      const loopL1 = new THREE.Mesh(loopGeoL, goldRibbonMat);
      loopL1.rotation.y = 0.18;
      loopL1.castShadow = true;
      bowGroup.add(loopL1);

      const loopR1 = new THREE.Mesh(loopGeoR, goldRibbonMat);
      loopR1.rotation.y = -0.18;
      loopR1.castShadow = true;
      bowGroup.add(loopR1);

      const loopL2 = new THREE.Mesh(loopGeoL, goldRibbonMat);
      loopL2.scale.setScalar(0.76);
      loopL2.rotation.y = -0.58;
      loopL2.rotation.z = -0.14;
      loopL2.castShadow = true;
      bowGroup.add(loopL2);

      const loopR2 = new THREE.Mesh(loopGeoR, goldRibbonMat);
      loopR2.scale.setScalar(0.76);
      loopR2.rotation.y = 0.58;
      loopR2.rotation.z = 0.14;
      loopR2.castShadow = true;
      bowGroup.add(loopR2);

      // Center satin knot cushion
      const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 18, 14)), goldRibbonMat);
      knot.scale.set(1.15, 0.78, 0.95);
      knot.position.y = 0.075;
      knot.castShadow = true;
      bowGroup.add(knot);

      // 2 draped ribbon tails
      const tailL = new THREE.Mesh(trackGeo(createRibbonTailGeometry(-1)), goldRibbonMat);
      tailL.castShadow = true;
      bowGroup.add(tailL);
      const tailR = new THREE.Mesh(trackGeo(createRibbonTailGeometry(1)), goldRibbonMat);
      tailR.castShadow = true;
      bowGroup.add(tailR);

      // Golden sparkle particle pool bursting out when opened
      const goldSparkleTex = trackTex(createSparkleTexture('#FFD87A'));
      const pinkSparkleTex = trackTex(createSparkleTexture('#FF95BA'));
      const sparkles: SparkleParticle[] = [];

      const spawnSparkleBurst = (count = 20) => {
        for (let i = 0; i < count; i++) {
          const mat = new THREE.SpriteMaterial({
            map: i % 3 === 0 ? pinkSparkleTex : goldSparkleTex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const sprite = new THREE.Sprite(mat);
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.28 + Math.random() * 0.58;
          sprite.position.set(
            Math.cos(angle) * 0.14,
            bodyH + 0.04,
            Math.sin(angle) * 0.14,
          );
          const baseScale = 0.14 + Math.random() * 0.14;
          sprite.scale.setScalar(baseScale);
          scene.add(sprite);
          sparkles.push({
            mesh: sprite,
            mat,
            vx: Math.cos(angle) * speed,
            vy: 0.75 + Math.random() * 0.85,
            vz: Math.sin(angle) * speed,
            age: -i * 0.03,
            life: 1.45 + Math.random() * 0.65,
            baseScale,
            swayOffset: Math.random() * Math.PI * 2,
          });
        }
      };

      burstRef.current = () => {
        spawnSparkleBurst(22);
      };

      // Invisible unified click hitbox so tapping anywhere on the gift toggles it easily
      const hitMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.72, 1.75, 1.72)),
        trackMat(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hitMesh.position.y = 0.85;
      root.add(hitMesh);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      let hovered = false;

      const isHittingGift = (clientX: number, clientY: number): boolean => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        return raycaster.intersectObject(hitMesh, false).length > 0;
      };

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        hovered = isHittingGift(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
      };

      const onPointerLeave = () => {
        hovered = false;
      };

      const onPointerUp = (e: PointerEvent) => {
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (moved < 6 && isHittingGift(e.clientX, e.clientY)) {
          const nextOpen = !isOpenRef.current;
          isOpenRef.current = nextOpen;
          prevOpenPropRef.current = nextOpen;
          onToggleRef.current(nextOpen);
          if (nextOpen) {
            spawnSparkleBurst(20);
            launchConfetti(1800, 70);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width < 10 || rect.height < 10) return;
        const nextAspect = rect.width / rect.height;
        camera.aspect = nextAspect;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
        const dir = _tmpVec.subVectors(camera.position, controls.target).normalize();
        const nextDist = computeFitDistance(nextAspect);
        camera.position.copy(controls.target).addScaledVector(dir, nextDist);
        controls.update();
      });
      ro.observe(container);

      const scheduler = createFrameScheduler(renderer, isSoftwareGl);
      let lastTime = performance.now();
      let elapsed = 0;
      let openProgress = isOpenRef.current ? 1 : 0;
      let hoverScale = 1;
      let ribbonWobble = 0;
      let ambientSparkleTimer = 0;

      const animate = () => {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        const targetOpen = isOpenRef.current ? 1 : 0;
        const prevOpen = openProgress;
        openProgress = THREE.MathUtils.damp(openProgress, targetOpen, 6.2, dt);

        // Give the satin bow a playful elastic tilt when opening/closing
        const openVel = (openProgress - prevOpen) / Math.max(dt, 0.008);
        ribbonWobble = THREE.MathUtils.damp(ribbonWobble, THREE.MathUtils.clamp(openVel * 0.06, -0.25, 0.25), 9, dt);
        bowGroup.rotation.x = ribbonWobble + Math.sin(elapsed * 2.2) * 0.025;

        // Smooth lid flip backward & gentle lift kept comfortably inside camera framing
        lidPivot.rotation.x = -openProgress * (Math.PI * 0.44);
        lidPivot.position.y = bodyH - 0.02 + openProgress * 0.08;
        lidPivot.position.z = -bodyD / 2 - openProgress * 0.04;

        // Subtle hover breathe & gentle idle sway
        const targetHover = hovered ? 1.035 : 1.0;
        hoverScale = THREE.MathUtils.damp(hoverScale, targetHover, 8.5, dt);
        root.scale.setScalar(hoverScale);
        root.rotation.y = Math.sin(elapsed * 0.65) * 0.1;
        root.position.y = Math.sin(elapsed * 1.45) * 0.02;

        // Levitating heart jewel & wish scroll rise warmly out of the open box
        surpriseGroup.visible = openProgress > 0.04;
        surpriseGroup.position.y = 0.66 + openProgress * 0.72 + Math.sin(elapsed * 2.2) * 0.04 * openProgress;
        const heartScale = THREE.MathUtils.clamp(openProgress * 1.08, 0.001, 1);
        heartMesh.scale.setScalar(heartScale);
        heartMesh.rotation.y = elapsed * 0.95;
        heartGlowMat.opacity = openProgress * (0.56 + Math.sin(elapsed * 3.1) * 0.12);
        innerLight.intensity = openProgress * 2.4;

        scrollGroup.rotation.y = -0.35 + Math.sin(elapsed * 1.1) * 0.14;

        // Continuous soft sparkle drift while open
        if (isOpenRef.current) {
          ambientSparkleTimer += dt;
          if (ambientSparkleTimer > 0.34 && sparkles.length < 28) {
            ambientSparkleTimer = 0;
            spawnSparkleBurst(2);
          }
        }

        // Update sparkle burst particles
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.age += dt;
          if (sp.age < 0) continue;
          if (sp.age >= sp.life) {
            scene.remove(sp.mesh);
            sp.mat.dispose();
            sparkles.splice(i, 1);
            continue;
          }
          const t = sp.age / sp.life;
          _tmpVec.set(
            sp.vx * dt + Math.sin(elapsed * 3 + sp.swayOffset) * 0.004,
            sp.vy * dt * (1 - t * 0.55),
            sp.vz * dt,
          );
          sp.mesh.position.add(_tmpVec);
          const s = sp.baseScale * (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) * 0.65);
          sp.mesh.scale.setScalar(Math.max(0.01, s));
          sp.mat.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
        }

        if (isVisible && !contextLost && !renderer.getContext().isContextLost()) {
          controls.update();
          renderer.render(scene, camera);
        }
        scheduler.scheduleNext(animate);
      };

      animate();

      cleanupScene = () => {
        scheduler.stop();
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        controls.dispose();
        sparkles.forEach((sp) => {
          scene.remove(sp.mesh);
          sp.mat.dispose();
        });
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
        envTex?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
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
    io.observe(container);

    return () => {
      disposed = true;
      io.disconnect();
      cleanupScene?.();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={ariaLabel}
      className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
    />
  );
}
