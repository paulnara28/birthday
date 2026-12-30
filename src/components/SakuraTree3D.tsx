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

export interface SakuraNodeInfo {
  id: string;
  label: string;
  href: string;
  pos: [number, number, number];
}

export const SAKURA_NODES: SakuraNodeInfo[] = [
  { id: 'surat', label: 'Surat Digital', href: '#surat', pos: [-0.95, 2.05, 0.72] },
  { id: 'galeri', label: 'Galeri Kenangan', href: '#galeri', pos: [1.05, 2.15, 0.58] },
  { id: 'perjalanan', label: 'Perjalanan Waktu', href: '#perjalanan', pos: [0.0, 2.82, 0.65] },
  { id: 'kuis', label: 'Kuis Kenangan', href: '#kuis', pos: [-1.18, 1.72, -0.35] },
  { id: 'harapan', label: 'Kue & Harapan', href: '#harapan', pos: [1.18, 1.68, -0.28] },
];

interface SakuraTree3DProps {
  onHoverNode: (label: string) => void;
  onSelectNode: (node: SakuraNodeInfo) => void;
}

interface FallingPetal {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  scale: number;
  ambient: boolean;
  life: number;
  maxLife: number;
}

/** Build a sculpted slightly cupped sakura petal geometry. */
function createSakuraPetalGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.065, 0.04, 0.085, 0.14, 0.028, 0.21);
  s.quadraticCurveTo(0, 0.185, -0.028, 0.21);
  s.bezierCurveTo(-0.085, 0.14, -0.065, 0.04, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin(y * 10) * 0.015 - x * x * 1.4);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a single 5-petal sakura blossom cluster geometry by merging positions into one crisp shape. */
function createBlossomFloretGeo(): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const aMid = a0 + Math.PI / petals;
    const aNext = ((i + 1) / petals) * Math.PI * 2;
    const rInner = 0.052;
    const rTip = 0.175;
    const x0 = Math.cos(a0) * rInner;
    const y0 = Math.sin(a0) * rInner;
    const xMidL = Math.cos(aMid - 0.24) * rTip;
    const yMidL = Math.sin(aMid - 0.24) * rTip;
    const xNotch = Math.cos(aMid) * (rTip * 0.78);
    const yNotch = Math.sin(aMid) * (rTip * 0.78);
    const xMidR = Math.cos(aMid + 0.24) * rTip;
    const yMidR = Math.sin(aMid + 0.24) * rTip;
    const x1 = Math.cos(aNext) * rInner;
    const y1 = Math.sin(aNext) * rInner;

    if (i === 0) s.moveTo(x0, y0);
    s.quadraticCurveTo(xMidL, yMidL, xNotch, yNotch);
    s.quadraticCurveTo(xMidR, yMidR, x1, y1);
  }
  s.closePath();
  const geo = new THREE.ShapeGeometry(s, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -(x * x + y * y) * 1.1);
  }
  geo.computeVertexNormals();
  return geo;
}

export function SakuraTree3D({ onHoverNode, onSelectNode }: SakuraTree3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hoverCbRef = useRef(onHoverNode);
  const selectCbRef = useRef(onSelectNode);
  hoverCbRef.current = onHoverNode;
  selectCbRef.current = onSelectNode;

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
      const width = Math.max(container.clientWidth, 260);
      const height = Math.max(container.clientHeight, 260);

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
      renderer.toneMappingExposure = 1.02;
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

      const scene = new THREE.Scene();
      const envTex = applyStudioEnvironment(renderer, scene);

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
      camera.position.set(0.35, 2.35, 6.25);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.55, 0);
      controls.enableZoom = true;
      controls.minDistance = 3.9;
      controls.maxDistance = 8.6;
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minPolarAngle = Math.PI * 0.2;
      controls.maxPolarAngle = Math.PI * 0.54;
      controls.autoRotate = !isSoftwareGl;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      // Balanced warm spring studio rig
      scene.add(new THREE.HemisphereLight('#FFF5F8', '#8FA476', 1.0));
      const keyLight = new THREE.DirectionalLight('#FFF1DC', 2.1);
      keyLight.position.set(4.5, 7.5, 5.2);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 2;
        keyLight.shadow.camera.far = 16;
        const d = 3.2;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#F2A8C2', 0.9);
      rimLight.position.set(-4.5, 3.0, -3.8);
      scene.add(rimLight);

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

      const treeGroup = new THREE.Group();
      scene.add(treeGroup);

      // Grounding mossy meadow hill & contact shadow
      const grassMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#739457',
          roughness: 0.88,
          sheen: 0.2,
          sheenColor: new THREE.Color('#B5D194'),
        }),
      );
      const meadowGeo = tGeo(new THREE.SphereGeometry(2.15, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5));
      const meadow = new THREE.Mesh(meadowGeo, grassMat);
      meadow.scale.set(1.08, 0.26, 0.96);
      meadow.position.y = -0.04;
      meadow.receiveShadow = !isSoftwareGl;
      treeGroup.add(meadow);

      const shadowTex = tTex(createContactShadowTexture());
      const shadowPlane = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(3.2, 3.2)),
        tMat(
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.58,
          }),
        ),
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.48;
      treeGroup.add(shadowPlane);

      // Sculpted dark cherry-bark trunk & graceful arching branches
      const barkMat = tMat(
        new THREE.MeshStandardMaterial({
          color: '#4F2A1F',
          roughness: 0.88,
          metalness: 0.02,
        }),
      );
      const addBranch = (pts: THREE.Vector3[], rStart: number, rEnd: number) => {
        const curve = new THREE.CatmullRomCurve3(pts);
        const segs = 20;
        const radial = 9;
        const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
        const pos = geo.attributes.position;
        const center = new THREE.Vector3();
        const v = new THREE.Vector3();
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          curve.getPointAt(t, center);
          const radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.82));
          for (let j = 0; j <= radial; j++) {
            const idx = i * (radial + 1) + j;
            v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(radius).add(center);
            pos.setXYZ(idx, v.x, v.y, v.z);
          }
        }
        geo.computeVertexNormals();
        tGeo(geo);
        const mesh = new THREE.Mesh(geo, barkMat);
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        treeGroup.add(mesh);
      };

      // Main curving trunk
      addBranch(
        [
          new THREE.Vector3(0.0, 0.25, 0.0),
          new THREE.Vector3(-0.08, 0.9, 0.06),
          new THREE.Vector3(0.06, 1.55, -0.04),
          new THREE.Vector3(-0.04, 2.28, 0.04),
        ],
        0.26,
        0.11,
      );
      // Roots flaring onto meadow
      addBranch(
        [new THREE.Vector3(-0.1, 0.56, 0.08), new THREE.Vector3(-0.46, 0.36, 0.32)],
        0.12,
        0.04,
      );
      addBranch(
        [new THREE.Vector3(0.1, 0.56, -0.06), new THREE.Vector3(0.44, 0.36, -0.26)],
        0.12,
        0.04,
      );
      // Primary sweeping cherry branches
      addBranch(
        [
          new THREE.Vector3(-0.02, 1.48, 0.0),
          new THREE.Vector3(-0.56, 1.78, 0.38),
          new THREE.Vector3(-1.05, 2.02, 0.62),
        ],
        0.11,
        0.032,
      );
      addBranch(
        [
          new THREE.Vector3(0.04, 1.58, -0.02),
          new THREE.Vector3(0.58, 1.88, 0.28),
          new THREE.Vector3(1.12, 2.12, 0.5),
        ],
        0.11,
        0.03,
      );
      addBranch(
        [
          new THREE.Vector3(-0.02, 1.72, -0.05),
          new THREE.Vector3(-0.62, 1.86, -0.28),
          new THREE.Vector3(-1.18, 1.74, -0.35),
        ],
        0.095,
        0.028,
      );
      addBranch(
        [
          new THREE.Vector3(0.04, 1.66, -0.04),
          new THREE.Vector3(0.62, 1.78, -0.24),
          new THREE.Vector3(1.18, 1.7, -0.28),
        ],
        0.095,
        0.028,
      );
      addBranch(
        [
          new THREE.Vector3(-0.02, 2.15, 0.04),
          new THREE.Vector3(0.1, 2.58, 0.3),
          new THREE.Vector3(0.0, 2.86, 0.54),
        ],
        0.088,
        0.026,
      );
      addBranch(
        [
          new THREE.Vector3(-0.04, 2.12, -0.02),
          new THREE.Vector3(-0.42, 2.55, -0.45),
          new THREE.Vector3(-0.68, 2.66, -0.62),
        ],
        0.082,
        0.026,
      );

      // Rich layered sakura blossom canopy using InstancedMesh
      const canopyGroup = new THREE.Group();
      treeGroup.add(canopyGroup);

      const clusterCenters: Array<[number, number, number, number]> = [
        [0.0, 2.75, 0.05, 0.92],
        [-0.78, 2.28, 0.35, 0.78],
        [0.82, 2.34, 0.32, 0.78],
        [-0.95, 1.98, -0.32, 0.74],
        [0.98, 1.96, -0.28, 0.74],
        [-0.36, 2.58, -0.52, 0.72],
        [0.42, 2.6, -0.48, 0.7],
        [0.02, 2.28, 0.68, 0.68],
      ];

      // Subtle soft matte volume puffs hidden inside blossom layers for lush silhouette depth
      const puffGeo = tGeo(new THREE.IcosahedronGeometry(1, 2));
      const puffPalette = ['#D14D78', '#E06B92', '#C23D68'];
      clusterCenters.forEach(([cx, cy, cz, rad], idx) => {
        const puffMat = tMat(
          new THREE.MeshStandardMaterial({
            color: puffPalette[idx % puffPalette.length],
            roughness: 0.92,
          }),
        );
        const puff = new THREE.Mesh(puffGeo, puffMat);
        puff.position.set(cx, cy, cz);
        puff.scale.set(rad * 0.72, rad * 0.56, rad * 0.72);
        puff.castShadow = !isSoftwareGl;
        canopyGroup.add(puff);
      });

      const floretGeo = tGeo(createBlossomFloretGeo());
      const floretMat = tMat(
        new THREE.MeshPhysicalMaterial({
          color: '#FFFFFF',
          roughness: 0.62,
          sheen: 0.4,
          sheenColor: new THREE.Color('#FFD2E0'),
          side: THREE.DoubleSide,
        }),
      );
      const totalFlorets = 300;
      const florets = new THREE.InstancedMesh(floretGeo, floretMat, totalFlorets);
      const palette = [
        new THREE.Color('#B82E5B'),
        new THREE.Color('#D64B78'),
        new THREE.Color('#EC7299'),
        new THREE.Color('#F79FB9'),
        new THREE.Color('#FCD2DF'),
      ];
      const dummy = new THREE.Object3D();
      for (let i = 0; i < totalFlorets; i++) {
        const c = clusterCenters[i % clusterCenters.length];
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const r = c[3] * (0.58 + Math.random() * 0.36);
        dummy.position.set(
          c[0] + r * Math.sin(phi) * Math.cos(theta),
          c[1] + r * Math.cos(phi) * 0.74,
          c[2] + r * Math.sin(phi) * Math.sin(theta),
        );
        dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        dummy.scale.setScalar(0.68 + Math.random() * 0.72);
        dummy.updateMatrix();
        florets.setMatrixAt(i, dummy.matrix);
        florets.setColorAt(i, palette[i % palette.length]);
      }
      florets.instanceMatrix.needsUpdate = true;
      if (florets.instanceColor) florets.instanceColor.needsUpdate = true;
      florets.computeBoundingSphere();
      canopyGroup.add(florets);

      // Wildflowers & fallen sakura petals resting flush on meadow
      const fallenGeo = tGeo(createSakuraPetalGeo());
      const fallenMat = tMat(
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.7, side: THREE.DoubleSide }),
      );
      const fallenCount = 60;
      const fallen = new THREE.InstancedMesh(fallenGeo, fallenMat, fallenCount);
      for (let i = 0; i < fallenCount; i++) {
        const ang = (i / fallenCount) * Math.PI * 2 + Math.random() * 0.4;
        const rad = 0.45 + Math.random() * 1.48;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad * 0.88;
        const hillY = 0.51 - rad * rad * 0.055;
        dummy.position.set(px, Math.max(0.28, hillY), pz);
        dummy.rotation.set(-Math.PI / 2 + 0.14, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.3);
        dummy.scale.setScalar(0.65 + Math.random() * 0.5);
        dummy.updateMatrix();
        fallen.setMatrixAt(i, dummy.matrix);
        fallen.setColorAt(i, palette[1 + (i % 4)]);
      }
      fallen.instanceMatrix.needsUpdate = true;
      if (fallen.instanceColor) fallen.instanceColor.needsUpdate = true;
      fallen.computeBoundingSphere();
      treeGroup.add(fallen);

      // 5 Interactive Glowing Sakura Navigation Blossoms (click to shake tree, rain petals & scroll!)
      const nodeMeshes: THREE.Mesh[] = [];
      const goldCenterMat = tMat(
        new THREE.MeshStandardMaterial({ color: '#D49A2A', metalness: 0.85, roughness: 0.25 }),
      );
      const nodePetalGeo = tGeo(createBlossomFloretGeo());
      const hitGeo = tGeo(new THREE.SphereGeometry(0.38, 10, 8));
      const hitMat = tMat(new THREE.MeshBasicMaterial({ visible: false }));
      const nodeVisuals: THREE.Group[] = [];

      SAKURA_NODES.forEach((node, idx) => {
        const g = new THREE.Group();
        g.position.set(node.pos[0], node.pos[1], node.pos[2]);
        const flowerMat = tMat(
          new THREE.MeshPhysicalMaterial({
            color: idx % 2 === 0 ? '#A81E4C' : '#C93263',
            emissive: '#D84A78',
            emissiveIntensity: 0.34,
            roughness: 0.4,
            side: THREE.DoubleSide,
          }),
        );
        const fMesh = new THREE.Mesh(nodePetalGeo, flowerMat);
        fMesh.scale.setScalar(1.42);
        g.add(fMesh);

        const core = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 10, 8)), goldCenterMat);
        core.position.z = 0.025;
        g.add(core);

        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.userData.nodeIndex = idx;
        g.add(hit);
        nodeMeshes.push(hit);
        nodeVisuals.push(g);
        canopyGroup.add(g);
      });

      // Pooled Falling & Ambient Sakura Petals (InstancedMesh for buttery speed)
      const MAX_PETALS = 95;
      const petalPoolGeo = tGeo(createSakuraPetalGeo());
      const petalPoolMat = tMat(
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.65, side: THREE.DoubleSide }),
      );
      const petalPool = new THREE.InstancedMesh(petalPoolGeo, petalPoolMat, MAX_PETALS);
      petalPool.frustumCulled = false;
      const petalStates: FallingPetal[] = Array.from({ length: MAX_PETALS }, (_, i) => {
        const ambient = i < 24;
        return {
          x: (Math.random() - 0.5) * 3.4,
          y: ambient ? 0.5 + Math.random() * 2.8 : -10,
          z: (Math.random() - 0.5) * 2.4,
          vx: (Math.random() - 0.5) * 0.25,
          vy: ambient ? -(0.28 + Math.random() * 0.24) : 0,
          vz: (Math.random() - 0.5) * 0.2,
          rx: Math.random() * Math.PI,
          ry: Math.random() * Math.PI,
          rz: Math.random() * Math.PI,
          vrx: (Math.random() - 0.5) * 2.8,
          vry: (Math.random() - 0.5) * 3.2,
          scale: ambient ? 0.65 + Math.random() * 0.45 : 0,
          ambient,
          life: 0,
          maxLife: 2.5,
        };
      });
      for (let i = 0; i < MAX_PETALS; i++) {
        petalPool.setColorAt(i, palette[1 + (i % 4)]);
      }
      if (petalPool.instanceColor) petalPool.instanceColor.needsUpdate = true;
      scene.add(petalPool);

      let burstCursor = 24;
      let shakeVel = 0;
      let shakeAngle = 0;
      let hoveredIdx = -1;

      const releasePetalShower = (origin: THREE.Vector3, count = 28) => {
        shakeVel = 2.8;
        for (let k = 0; k < count; k++) {
          const slot = 24 + ((burstCursor - 24 + k) % (MAX_PETALS - 24));
          const p = petalStates[slot];
          p.x = origin.x + (Math.random() - 0.5) * 0.9;
          p.y = origin.y + (Math.random() - 0.5) * 0.45;
          p.z = origin.z + (Math.random() - 0.5) * 0.7;
          p.vx = (Math.random() - 0.5) * 1.45;
          p.vy = 0.25 + Math.random() * 0.6;
          p.vz = (Math.random() - 0.5) * 1.25;
          p.scale = 0.8 + Math.random() * 0.55;
          p.life = 0;
          p.maxLife = 2.2 + Math.random() * 1.2;
        }
        burstCursor = 24 + ((burstCursor - 24 + count) % (MAX_PETALS - 24));
      };

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownAt = { x: 0, y: 0 };

      const getHitNode = (clientX: number, clientY: number): number => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return -1;
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(nodeMeshes, false);
        return hits.length > 0 ? (hits[0].object.userData.nodeIndex as number) : -1;
      };

      const onPointerMove = (e: PointerEvent) => {
        const idx = getHitNode(e.clientX, e.clientY);
        if (idx !== hoveredIdx) {
          hoveredIdx = idx;
          renderer.domElement.style.cursor = idx >= 0 ? 'pointer' : 'grab';
          hoverCbRef.current(idx >= 0 ? SAKURA_NODES[idx].label : '');
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownAt = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - pointerDownAt.x, e.clientY - pointerDownAt.y);
        if (dist > 6) return;
        const idx = getHitNode(e.clientX, e.clientY);
        if (idx >= 0) {
          const node = SAKURA_NODES[idx];
          releasePetalShower(new THREE.Vector3(...node.pos), 30);
          selectCbRef.current(node);
        } else {
          // Clicking anywhere on the tree shakes sakura petals down!
          releasePetalShower(new THREE.Vector3(0, 2.35, 0), 22);
        }
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width < 10 || rect.height < 10) return;
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
      });
      ro.observe(container);

      const scheduler = createFrameScheduler(renderer, isSoftwareGl);
      let lastTime = performance.now();
      let elapsed = 0;

      const animate = () => {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        // Gentle spring shake when tapped
        const springF = -shakeAngle * 34;
        shakeVel = (shakeVel + springF * dt) * Math.exp(-5 * dt);
        shakeAngle += shakeVel * dt;
        canopyGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.018 + shakeAngle * 0.035;

        // Keep interactive sakura nodes facing camera & pulse softly when hovered
        nodeVisuals.forEach((g, idx) => {
          g.lookAt(camera.position);
          const targetS = idx === hoveredIdx ? 1.32 : 1 + Math.sin(elapsed * 2.2 + idx) * 0.06;
          g.scale.x += (targetS - g.scale.x) * Math.min(1, dt * 10);
          g.scale.y = g.scale.x;
          g.scale.z = g.scale.x;
        });

        // Update falling & ambient sakura petals
        for (let i = 0; i < MAX_PETALS; i++) {
          const p = petalStates[i];
          if (p.ambient) {
            p.y += p.vy * dt;
            p.x += (p.vx + Math.sin(elapsed * 1.4 + i) * 0.18) * dt;
            p.z += (p.vz + Math.cos(elapsed * 1.1 + i) * 0.12) * dt;
            p.rx += p.vrx * dt;
            p.ry += p.vry * dt;
            if (p.y < 0.25) {
              p.y = 3.0 + Math.random() * 0.6;
              p.x = (Math.random() - 0.5) * 2.6;
              p.z = (Math.random() - 0.5) * 2.0;
            }
            dummy.scale.setScalar(p.scale);
          } else if (p.scale > 0.01) {
            p.life += dt;
            p.vy -= 1.15 * dt;
            p.x += (p.vx + Math.sin(elapsed * 2.5 + i) * 0.25) * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.rx += p.vrx * dt;
            p.ry += p.vry * dt;
            const fade = Math.max(0, 1 - p.life / p.maxLife);
            dummy.scale.setScalar(p.scale * fade);
            if (p.life >= p.maxLife || p.y < 0.15) {
              p.scale = 0;
              dummy.scale.setScalar(0);
            }
          } else {
            dummy.scale.setScalar(0);
          }
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(p.rx, p.ry, p.rz);
          dummy.updateMatrix();
          petalPool.setMatrixAt(i, dummy.matrix);
        }
        petalPool.instanceMatrix.needsUpdate = true;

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
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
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
      className="relative mx-auto aspect-[4/3] w-full cursor-grab touch-none select-none overflow-hidden rounded-2xl active:cursor-grabbing sm:aspect-[10/9]"
      aria-label="Pohon sakura 3D interaktif geser untuk memutar dan ketuk pohon atau bunga untuk menggugurkan kelopak"
    />
  );
}
