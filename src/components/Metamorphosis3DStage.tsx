import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  applyStudioEnvironment,
  createContactShadowTexture,
  createFrameScheduler,
  createGlowTexture,
  detectSoftwareWebGL,
  getOptimalPixelRatio,
} from '../lib/threeUtils';
import { getButterflySprite } from '../lib/butterflySprites';

interface Metamorphosis3DStageProps {
  activeStage: number; // 0: Egg, 1: Caterpillar, 2: Chrysalis, 3: Butterfly
}

function createLeafGeo(): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.45, 0.25, 0.62, 1.05, 0, 1.65);
  s.bezierCurveTo(-0.62, 1.05, -0.45, 0.25, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin((y / 1.65) * Math.PI) * 0.14 - x * x * 0.36);
  }
  geo.computeVertexNormals();
  return geo;
}

function createEggGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const y = t * 0.56;
    const r = Math.max(0.002, Math.sin(t * Math.PI) * (0.21 - t * 0.04));
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 28);
}

function createChrysalisGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const y = -t * 1.12;
    const base = Math.sin(Math.pow(t, 0.8) * Math.PI);
    const rib = 1 + Math.sin(t * Math.PI * 10) * 0.035;
    const r = Math.max(0.004, base * 0.3 * rib);
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 32);
}

function createCurvedWingPlane(
  spriteW: number,
  spriteH: number,
  anchorX: number,
  anchorY: number,
  worldScale: number,
  camber: number,
  isHind: boolean,
): THREE.BufferGeometry {
  const w = spriteW * worldScale;
  const h = spriteH * worldScale;
  const geo = new THREE.PlaneGeometry(w, h, 14, 16);
  // Shift plane so the thorax wing root (anchorX, anchorY) sits directly at local (0, 0, 0)
  const shiftX = w * 0.5 - anchorX * worldScale;
  const shiftY = anchorY * worldScale - h * 0.5;
  geo.translate(shiftX, shiftY, 0);

  // Subtle sculpted 3D aerodynamic wing camber so studio light shimmers across the scales
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = Math.max(0, x / Math.max(0.01, w * 0.85));
    const arch = Math.sin(nx * Math.PI) * camber;
    const sweep = isHind ? -nx * nx * 0.04 : nx * 0.04 - y * y * 0.025;
    pos.setZ(i, arch + sweep);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSegmentedAbdomenGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = (t - 0.5) * 0.88;
    const base = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.088;
    const segment = 1 + Math.sin(t * Math.PI * 10) * 0.05;
    const r = Math.max(0.004, base * segment);
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function Metamorphosis3DStage({ activeStage }: Metamorphosis3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef(activeStage);
  stageRef.current = activeStage;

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
      const width = Math.max(container.clientWidth, 280);
      const height = Math.max(container.clientHeight, 220);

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
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(getOptimalPixelRatio(isSoftwareGl));
      renderer.setSize(width, height, false);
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

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
      camera.position.set(0.38, 1.72, 5.45);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.25, 0);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minPolarAngle = Math.PI * 0.22;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.autoRotate = !isSoftwareGl;
      controls.autoRotateSpeed = 0.65;
      controls.update();

      // Studio lighting balanced for rich figure-ground separation
      scene.add(new THREE.HemisphereLight('#FFF5F7', '#B88D9A', 0.96));
      const keyLight = new THREE.DirectionalLight('#FFF1DF', 2.0);
      keyLight.position.set(4.5, 6.5, 5.5);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#F2A8C2', 0.92);
      rimLight.position.set(-4, 2.5, -3.5);
      scene.add(rimLight);

      const warmPulse = new THREE.PointLight('#F5B84B', 0.95, 4.5, 1.6);
      warmPulse.position.set(0, 0.5, 0.4);
      scene.add(warmPulse);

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

      // Shared soft contact shadow
      const shadowTex = tTex(createContactShadowTexture());
      const shadowPlane = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(3.4, 3.4)),
        tMat(
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.5,
          }),
        ),
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.92;
      scene.add(shadowPlane);

      // Shared organic palette with strong contrast
      const twigMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A3428', roughness: 0.85 }));
      const leafMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#527E54',
          roughness: 0.65,
          sheen: 0.25,
          sheenColor: new THREE.Color('#BBD9BA'),
          side: THREE.DoubleSide,
        }),
      );
      const blossomMat = tMat(
        new THREE.MeshStandardMaterial({ color: '#DE628B', roughness: 0.52 }),
      );
      const goldMat = tMat(
        new THREE.MeshStandardMaterial({
          color: '#C28624',
          metalness: 0.88,
          roughness: 0.22,
        }),
      );
      const glowTex = tTex(createGlowTexture('245, 186, 88'));

      // Shared floating golden shimmer dust motes around active stage
      const moteGeo = tGeo(new THREE.OctahedronGeometry(0.044, 0));
      const moteMat = tMat(
        new THREE.MeshBasicMaterial({
          color: '#C68920',
          transparent: true,
          opacity: 0.88,
        }),
      );
      const moteCount = 22;
      const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
      const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
        ang: (i / moteCount) * Math.PI * 2,
        rad: 0.65 + (i % 4) * 0.26,
        y: -0.4 + (i % 5) * 0.32,
        speed: 0.35 + (i % 3) * 0.16,
      }));
      scene.add(motes);

      const leafGeo = tGeo(createLeafGeo());

      // ===== STAGE 0: EGG ON LEAF =====
      const stage0 = new THREE.Group();
      scene.add(stage0);

      const s0Leaf = new THREE.Mesh(leafGeo, leafMat);
      s0Leaf.rotation.x = -Math.PI / 2 + 0.16;
      s0Leaf.position.set(0, -0.35, -0.82);
      s0Leaf.scale.set(1.22, 1.15, 1.1);
      s0Leaf.receiveShadow = true;
      stage0.add(s0Leaf);

      const eggMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#F6DFB6',
          roughness: 0.2,
          metalness: 0.06,
          clearcoat: 0.92,
          iridescence: 0.68,
          iridescenceIOR: 1.38,
          emissive: '#DCA042',
          emissiveIntensity: 0.24,
        }),
      );
      const eggMesh = new THREE.Mesh(tGeo(createEggGeo()), eggMat);
      eggMesh.position.set(0, -0.26, 0.04);
      eggMesh.castShadow = true;
      stage0.add(eggMesh);

      // Subtle dew pearls on the leaf
      const dewGeo = tGeo(new THREE.SphereGeometry(0.055, 14, 12));
      const dewMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#FFFFFF',
          roughness: 0.06,
          metalness: 0.08,
          transparent: true,
          opacity: 0.78,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
        }),
      );
      [
        [-0.36, -0.2, 0.26, 0.9],
        [0.32, -0.22, -0.18, 0.72],
        [-0.22, -0.26, -0.44, 0.65],
      ].forEach(([dx, dy, dz, sc]) => {
        const d = new THREE.Mesh(dewGeo, dewMat);
        d.position.set(dx, dy, dz);
        d.scale.setScalar(sc);
        stage0.add(d);
      });

      const eggHalo = new THREE.Sprite(
        tMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        ),
      );
      eggHalo.scale.set(1.5, 1.5, 1);
      eggHalo.position.set(0, 0.02, 0.04);
      stage0.add(eggHalo);

      // ===== STAGE 1: CATERPILLAR ON LEAF =====
      const stage1 = new THREE.Group();
      scene.add(stage1);

      const s1TwigCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.35, -0.42, 0.15),
        new THREE.Vector3(-0.35, -0.26, 0.0),
        new THREE.Vector3(0.6, -0.18, -0.06),
        new THREE.Vector3(1.38, -0.04, 0.12),
      ]);
      const s1Twig = new THREE.Mesh(tGeo(new THREE.TubeGeometry(s1TwigCurve, 24, 0.048, 8, false)), twigMat);
      stage1.add(s1Twig);

      const s1LeafA = new THREE.Mesh(leafGeo, leafMat);
      s1LeafA.position.set(-0.92, -0.34, 0.06);
      s1LeafA.rotation.set(-Math.PI / 2 + 0.2, 0.35, 0.4);
      s1LeafA.scale.setScalar(0.68);
      stage1.add(s1LeafA);

      const s1LeafB = new THREE.Mesh(leafGeo, leafMat);
      s1LeafB.position.set(0.86, -0.14, 0.0);
      s1LeafB.rotation.set(-Math.PI / 2 + 0.22, -0.4, -0.35);
      s1LeafB.scale.setScalar(0.62);
      stage1.add(s1LeafB);

      const catSegs: THREE.Mesh[] = [];
      const segGeo = tGeo(new THREE.SphereGeometry(0.165, 18, 14));
      const catColors = ['#8A2F4F', '#A63E62', '#C25077', '#D6658B', '#D6658B', '#C25077', '#A63E62', '#8A2F4F'];
      catColors.forEach((hex, i) => {
        const sMat = tMat(
          new THREE.MeshPhysicalMaterial({
            color: hex,
            roughness: 0.42,
            sheen: 0.35,
            sheenColor: new THREE.Color('#F7B5CC'),
          }),
        );
        const seg = new THREE.Mesh(segGeo, sMat);
        const t = i / (catColors.length - 1);
        const sc = i === catColors.length - 1 ? 1.12 : 0.78 + Math.sin(t * Math.PI) * 0.32;
        seg.scale.set(sc, sc * 0.94, sc * 0.94);
        seg.position.set(-0.74 + i * 0.21, -0.05, 0.02);
        seg.castShadow = true;
        stage1.add(seg);
        catSegs.push(seg);

        // Little gold dorsal pearl
        if (i > 0 && i < catColors.length - 1) {
          const pearl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 8, 8)), goldMat);
          pearl.position.set(0, 0.14, 0);
          seg.add(pearl);
        }
      });

      // Caterpillar glossy eyes & tiny golden antennae on head segment
      const headSeg = catSegs[catSegs.length - 1];
      const eyeGeo = tGeo(new THREE.SphereGeometry(0.028, 10, 8));
      const eyeMat = tMat(new THREE.MeshStandardMaterial({ color: '#2D1F1D', roughness: 0.1 }));
      [-0.06, 0.06].forEach((oz) => {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(0.14, 0.04, oz);
        headSeg.add(eye);
      });
      const tinyAntGeo = tGeo(new THREE.CylinderGeometry(0.01, 0.008, 0.16, 6));
      [-0.05, 0.05].forEach((oz) => {
        const ant = new THREE.Mesh(tinyAntGeo, goldMat);
        ant.position.set(0.08, 0.16, oz);
        ant.rotation.z = -0.35;
        ant.rotation.x = oz > 0 ? 0.25 : -0.25;
        headSeg.add(ant);
      });

      // ===== STAGE 2: CHRYSALIS ON SAKURA BRANCH =====
      const stage2 = new THREE.Group();
      scene.add(stage2);

      const branchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.3, 0.72, -0.15),
        new THREE.Vector3(-0.35, 0.92, 0.02),
        new THREE.Vector3(0.45, 0.86, 0.04),
        new THREE.Vector3(1.28, 0.62, -0.08),
      ]);
      const branchMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(branchCurve, 26, 0.055, 8, false)), twigMat);
      stage2.add(branchMesh);

      // Sakura florets along the branch
      const floretGeo = tGeo(new THREE.SphereGeometry(0.068, 10, 8));
      [
        [-0.78, 0.86, 0.02],
        [-0.64, 0.92, -0.08],
        [0.65, 0.84, 0.08],
        [0.78, 0.78, -0.06],
      ].forEach(([bx, by, bz]) => {
        const fl = new THREE.Mesh(floretGeo, blossomMat);
        fl.position.set(bx, by, bz);
        fl.scale.set(1.2, 0.7, 1.2);
        stage2.add(fl);
      });

      const chrysalisPivot = new THREE.Group();
      chrysalisPivot.position.set(0, 0.88, 0.03);
      stage2.add(chrysalisPivot);

      const silk = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 8)), goldMat);
      silk.position.y = -0.1;
      chrysalisPivot.add(silk);

      const chrysalisMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#B55B7E',
          roughness: 0.26,
          metalness: 0.18,
          clearcoat: 0.85,
          iridescence: 0.76,
          iridescenceIOR: 1.38,
          emissive: '#C9832C',
          emissiveIntensity: 0.18,
        }),
      );
      const chrysalis = new THREE.Mesh(tGeo(createChrysalisGeo()), chrysalisMat);
      chrysalis.position.y = -0.18;
      chrysalis.castShadow = true;
      chrysalisPivot.add(chrysalis);

      // Delicate metallic gold bands encircling the chrysalis
      [-0.42, -0.68, -0.94].forEach((gy, i) => {
        const band = new THREE.Mesh(
          tGeo(new THREE.TorusGeometry(i === 1 ? 0.295 : 0.22, 0.014, 8, 28)),
          goldMat,
        );
        band.rotation.x = Math.PI / 2;
        band.position.y = gy;
        chrysalisPivot.add(band);
      });

      const chrysalisGlow = new THREE.Sprite(
        tMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          }),
        ),
      );
      chrysalisGlow.scale.set(1.65, 1.85, 1);
      chrysalisGlow.position.y = -0.7;
      chrysalisPivot.add(chrysalisGlow);

      // ===== STAGE 3: MAJESTIC REALISTIC 3D BUTTERFLY =====
      const stage3 = new THREE.Group();
      scene.add(stage3);

      const bfSprite = getButterflySprite('sakura');
      const foreTex = tTex(new THREE.CanvasTexture(bfSprite.foreWingRight));
      foreTex.colorSpace = THREE.SRGBColorSpace;
      foreTex.anisotropy = maxAniso;
      const hindTex = tTex(new THREE.CanvasTexture(bfSprite.hindWingRight));
      hindTex.colorSpace = THREE.SRGBColorSpace;
      hindTex.anisotropy = maxAniso;

      const wingForeMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: foreTex,
          alphaTest: 0.42,
          roughness: 0.34,
          metalness: 0.1,
          sheen: 0.45,
          sheenColor: new THREE.Color('#FFD9E7'),
          iridescence: 0.56,
          iridescenceIOR: 1.36,
          side: THREE.DoubleSide,
          transparent: true,
        }),
      );
      const wingHindMat = tMat(
        new THREE.MeshPhysicalMaterial({
          map: hindTex,
          alphaTest: 0.42,
          roughness: 0.36,
          metalness: 0.12,
          sheen: 0.4,
          sheenColor: new THREE.Color('#F9C2D6'),
          iridescence: 0.48,
          iridescenceIOR: 1.34,
          side: THREE.DoubleSide,
          transparent: true,
        }),
      );

      const butterflyGroup = new THREE.Group();
      butterflyGroup.position.set(0, 0.34, 0.04);
      butterflyGroup.rotation.set(0.38, -0.22, 0);
      butterflyGroup.scale.setScalar(1.18);
      stage3.add(butterflyGroup);

      // Sculpted velvety anatomical body
      const bBodyMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#2A131C',
          roughness: 0.62,
          sheen: 0.42,
          sheenColor: new THREE.Color('#A86F84'),
        }),
      );
      const bEyeMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#0D070A',
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        }),
      );

      const abdomen = new THREE.Mesh(tGeo(createSegmentedAbdomenGeo()), bBodyMat);
      abdomen.position.set(0, -0.02, -0.34);
      abdomen.castShadow = true;
      butterflyGroup.add(abdomen);

      // Delicate champagne-gold abdominal segment bands
      [-0.14, -0.28, -0.42, -0.55].forEach((bz, idx) => {
        const ringR = [0.08, 0.084, 0.072, 0.054][idx];
        const ring = new THREE.Mesh(
          tGeo(new THREE.TorusGeometry(ringR, 0.0055, 6, 18)),
          goldMat,
        );
        ring.position.set(0, -0.02, bz);
        butterflyGroup.add(ring);
      });

      const thorax = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.115, 16, 14)), bBodyMat);
      thorax.scale.set(0.95, 0.92, 1.55);
      thorax.position.set(0, 0.01, 0.14);
      thorax.castShadow = true;
      butterflyGroup.add(thorax);

      // Subtle ivory-gold dorsal thorax spots
      const spotGeo = tGeo(new THREE.SphereGeometry(0.018, 8, 8));
      [
        [-0.046, 0.092, 0.18],
        [0.046, 0.092, 0.18],
        [-0.038, 0.088, 0.08],
        [0.038, 0.088, 0.08],
      ].forEach(([sx, sy, sz]) => {
        const spMesh = new THREE.Mesh(spotGeo, goldMat);
        spMesh.position.set(sx, sy, sz);
        butterflyGroup.add(spMesh);
      });

      const bHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.092, 14, 12)), bBodyMat);
      bHead.position.set(0, 0.02, 0.35);
      butterflyGroup.add(bHead);

      // Glossy compound eyes
      const compEyeGeo = tGeo(new THREE.SphereGeometry(0.048, 12, 10));
      [-0.068, 0.068].forEach((ex) => {
        const eye = new THREE.Mesh(compEyeGeo, bEyeMat);
        eye.position.set(ex, 0.034, 0.375);
        eye.scale.set(0.86, 1.08, 1.02);
        butterflyGroup.add(eye);
      });

      // Graceful curved clubbed antennae
      const bAntCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.09, 0.14, 0.22),
        new THREE.Vector3(0.24, 0.24, 0.44),
        new THREE.Vector3(0.32, 0.23, 0.56),
      ]);
      const bAntGeo = tGeo(new THREE.TubeGeometry(bAntCurve, 18, 0.0095, 6, false));
      const bClubGeo = tGeo(new THREE.SphereGeometry(0.026, 10, 8));
      const bAntR = new THREE.Mesh(bAntGeo, bBodyMat);
      bAntR.position.set(0.032, 0.065, 0.37);
      const bClubR = new THREE.Mesh(bClubGeo, goldMat);
      bClubR.position.set(0.32, 0.23, 0.56);
      bClubR.scale.set(0.95, 0.72, 1.75);
      bClubR.rotation.set(0.2, 0.55, 0);
      bAntR.add(bClubR);
      butterflyGroup.add(bAntR);

      const bAntL = bAntR.clone();
      bAntL.scale.x = -1;
      bAntL.position.x = -0.032;
      butterflyGroup.add(bAntL);

      // Delicate tucked legs beneath thorax
      const legGeo = tGeo(new THREE.CylinderGeometry(0.007, 0.005, 0.24, 6));
      [
        [-0.06, -0.09, 0.2, 0.5],
        [0.06, -0.09, 0.2, -0.5],
        [-0.07, -0.1, 0.06, 0.6],
        [0.07, -0.1, 0.06, -0.6],
      ].forEach(([lx, ly, lz, rz]) => {
        const leg = new THREE.Mesh(legGeo, bBodyMat);
        leg.position.set(lx, ly, lz);
        leg.rotation.set(0.42, 0, rz);
        butterflyGroup.add(leg);
      });

      // Exact pixel-aligned curved swallowtail wings with razor-sharp alpha cutouts
      const wingWorldScale = 0.0112;
      const fWingGeo = tGeo(
        createCurvedWingPlane(
          bfSprite.wingW,
          bfSprite.wingH,
          bfSprite.wingAnchorX,
          bfSprite.wingAnchorY,
          wingWorldScale,
          -0.11,
          false,
        ),
      );
      const hWingGeo = tGeo(
        createCurvedWingPlane(
          bfSprite.wingW,
          bfSprite.wingH,
          bfSprite.wingAnchorX,
          bfSprite.wingAnchorY,
          wingWorldScale * 0.96,
          -0.085,
          true,
        ),
      );

      const rFore = new THREE.Group();
      rFore.position.set(0.045, 0.045, 0.14);
      const rfMesh = new THREE.Mesh(fWingGeo, wingForeMat);
      rfMesh.rotation.x = Math.PI / 2;
      rfMesh.castShadow = true;
      rFore.add(rfMesh);
      butterflyGroup.add(rFore);

      const lFore = new THREE.Group();
      lFore.position.set(-0.045, 0.045, 0.14);
      const lfMesh = new THREE.Mesh(fWingGeo, wingForeMat);
      lfMesh.rotation.x = Math.PI / 2;
      lfMesh.scale.x = -1;
      lfMesh.castShadow = true;
      lFore.add(lfMesh);
      butterflyGroup.add(lFore);

      const rHind = new THREE.Group();
      rHind.position.set(0.04, 0.015, 0.05);
      const rhMesh = new THREE.Mesh(hWingGeo, wingHindMat);
      rhMesh.rotation.x = Math.PI / 2;
      rhMesh.castShadow = true;
      rHind.add(rhMesh);
      butterflyGroup.add(rHind);

      const lHind = new THREE.Group();
      lHind.position.set(-0.04, 0.015, 0.05);
      const lhMesh = new THREE.Mesh(hWingGeo, wingHindMat);
      lhMesh.rotation.x = Math.PI / 2;
      lhMesh.scale.x = -1;
      lhMesh.castShadow = true;
      lHind.add(lhMesh);
      butterflyGroup.add(lHind);

      const bfHalo = new THREE.Sprite(
        tMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          }),
        ),
      );
      bfHalo.scale.set(3.2, 2.5, 1);
      bfHalo.position.set(0, 0.36, -0.15);
      stage3.add(bfHalo);

      const stageGroups = [stage0, stage1, stage2, stage3];
      const stageScales = [1, 0, 0, 0];
      stageGroups.forEach((g, idx) => {
        const active = idx === stageRef.current;
        stageScales[idx] = active ? 1 : 0;
        g.visible = active;
        g.scale.setScalar(active ? 1 : 0.001);
      });

      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width < 10 || rect.height < 10) return;
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
      });
      ro.observe(container);

      const scheduler = createFrameScheduler(renderer, isSoftwareGl);
      const dummy = new THREE.Object3D();
      let lastTime = performance.now();
      let elapsed = 0;

      const animate = () => {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        // Smooth stage scale transition
        stageGroups.forEach((g, idx) => {
          const target = idx === stageRef.current ? 1 : 0;
          stageScales[idx] += (target - stageScales[idx]) * Math.min(1, dt * 8.5);
          const s = stageScales[idx];
          g.visible = s > 0.015;
          if (g.visible) {
            g.scale.setScalar(Math.max(0.01, s));
          }
        });

        // Subtle life animation per stage
        eggMesh.rotation.z = Math.sin(elapsed * 1.4) * 0.035;
        eggMat.emissiveIntensity = 0.24 + Math.sin(elapsed * 2.2) * 0.1;

        catSegs.forEach((seg, i) => {
          const wave = Math.sin(elapsed * 3.1 - i * 0.72);
          seg.position.y = -0.04 + wave * 0.055;
        });

        chrysalisPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.07;
        chrysalisMat.emissiveIntensity = 0.14 + Math.sin(elapsed * 2.8) * 0.12;

        // Natural butterfly flutter-and-glide cadence with gentle lift bob
        const beatCycle = Math.sin(elapsed * 1.15);
        const glideBlend = beatCycle > 0.62 ? 0.18 : 1.0;
        const flap = Math.sin(elapsed * 6.4) * 0.62 * glideBlend + 0.14;
        rFore.rotation.z = flap;
        lFore.rotation.z = -flap;
        const hindFlap = Math.sin(elapsed * 6.4 - 0.34) * 0.52 * glideBlend + 0.08;
        rHind.rotation.z = hindFlap;
        lHind.rotation.z = -hindFlap;
        butterflyGroup.position.y = 0.32 + Math.sin(elapsed * 2.2) * 0.11 - Math.cos(elapsed * 6.4) * 0.03 * glideBlend;
        butterflyGroup.rotation.x = 0.38 + Math.sin(elapsed * 1.6) * 0.06;
        butterflyGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.08;

        warmPulse.intensity = 0.75 + Math.sin(elapsed * 2.4) * 0.2;

        // Orbiting golden pollen motes
        moteSeeds.forEach((m, i) => {
          const a = m.ang + elapsed * m.speed;
          dummy.position.set(
            Math.cos(a) * m.rad,
            m.y + Math.sin(elapsed * 1.2 + i) * 0.18,
            Math.sin(a) * m.rad,
          );
          const sc = 0.65 + Math.sin(elapsed * 2.5 + i) * 0.35;
          dummy.scale.setScalar(sc);
          dummy.rotation.set(elapsed + i, elapsed * 0.7, 0);
          dummy.updateMatrix();
          motes.setMatrixAt(i, dummy.matrix);
        });
        motes.instanceMatrix.needsUpdate = true;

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
        controls.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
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
      { rootMargin: '360px 0px' },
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
      className="relative mx-auto aspect-[16/10] w-full cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_38%,#F8EAEE_0%,#ECD0D9_60%,#D9B6C2_100%)] active:cursor-grabbing sm:aspect-[16/9]"
      aria-label="Visualisasi 3D metamorfosis kupu-kupu geser untuk memutar"
    />
  );
}
