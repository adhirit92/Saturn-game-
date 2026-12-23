import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Biome } from '../game/types';
import {
  buildAureliaProbe,
  buildColumnHazardMesh,
  buildGateMesh,
  buildIceShardMesh,
  buildSaturnMonument,
  type ProbeRig,
} from './models';
import { buildHudSnapshot, stepFlightSim } from './sim';
import {
  createBrushedMetalTexture,
  createRadialGlowTexture,
  createSaturnGlobeTexture,
  createSaturnRingTexture,
  createSurfaceTexture,
} from './textures';
import { DEFAULT_SETTINGS, type GameSettings } from './settings';
import type { FlightEntity, FlightInput, FlightSimState, SimHudSnapshot } from './types';

interface BiomePalette {
  bg: number;
  skyTop: number;
  skyHorizon: number;
  skyGlow: number;
  fog: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiInt: number;
  keyColor: number;
  keyInt: number;
  rimColor: number;
  rimInt: number;
  floorColor: number;
  floorEmissive: number;
  floorEmissiveInt: number;
  floorMetal: number;
  floorRough: number;
  ridgeColor: number;
  ridgeEmissive: number;
  particleColor: number;
  showSaturn: boolean;
  showStars: boolean;
  showAurora: boolean;
  gateColor: number;
}

const BIOME_PALETTES: Record<Biome, BiomePalette> = {
  upper_clouds: {
    bg: 0x090f1d,
    skyTop: 0x060b18,
    skyHorizon: 0x705130,
    skyGlow: 0xf0be6c,
    fog: 0x2c2219,
    fogDensity: 0.0058,
    hemiSky: 0xffe4b8,
    hemiGround: 0x452d18,
    hemiInt: 1.05,
    keyColor: 0xffd18a,
    keyInt: 2.25,
    rimColor: 0x86b8eb,
    rimInt: 1.15,
    floorColor: 0xa47a4b,
    floorEmissive: 0x3b2410,
    floorEmissiveInt: 0.28,
    floorMetal: 0.04,
    floorRough: 0.88,
    ridgeColor: 0xb08a5c,
    ridgeEmissive: 0x2a1b0e,
    particleColor: 0xffe7b8,
    showSaturn: true,
    showStars: true,
    showAurora: false,
    gateColor: 0xf7c254,
  },
  storm_deck: {
    bg: 0x160d0b,
    skyTop: 0x100a0e,
    skyHorizon: 0x6b2f16,
    skyGlow: 0xff9a4d,
    fog: 0x2d170e,
    fogDensity: 0.0095,
    hemiSky: 0xb87646,
    hemiGround: 0x30140a,
    hemiInt: 0.88,
    keyColor: 0xffa657,
    keyInt: 2.0,
    rimColor: 0xffe8c6,
    rimInt: 1.4,
    floorColor: 0x63331e,
    floorEmissive: 0x4d1c0a,
    floorEmissiveInt: 0.48,
    floorMetal: 0.1,
    floorRough: 0.78,
    ridgeColor: 0x4a2617,
    ridgeEmissive: 0x220d06,
    particleColor: 0xffcf94,
    showSaturn: false,
    showStars: false,
    showAurora: false,
    gateColor: 0xffce6b,
  },
  metallic_deep: {
    bg: 0x07111e,
    skyTop: 0x040914,
    skyHorizon: 0x1a4766,
    skyGlow: 0x5cc5f0,
    fog: 0x0e1d30,
    fogDensity: 0.0085,
    hemiSky: 0x6eb3e6,
    hemiGround: 0x804618,
    hemiInt: 1.0,
    keyColor: 0x99d4ff,
    keyInt: 1.85,
    rimColor: 0xf5a642,
    rimInt: 1.55,
    floorColor: 0x6c9bc2,
    floorEmissive: 0x223d54,
    floorEmissiveInt: 0.65,
    floorMetal: 0.9,
    floorRough: 0.18,
    ridgeColor: 0x243b57,
    ridgeEmissive: 0x0e2236,
    particleColor: 0xffc670,
    showSaturn: false,
    showStars: false,
    showAurora: true,
    gateColor: 0x7ae0ff,
  },
  enceladus: {
    bg: 0x030710,
    skyTop: 0x02040a,
    skyHorizon: 0x13354a,
    skyGlow: 0x8ce2ff,
    fog: 0x0a1622,
    fogDensity: 0.006,
    hemiSky: 0xcbeeff,
    hemiGround: 0x2c4e61,
    hemiInt: 1.2,
    keyColor: 0xfff2d8,
    keyInt: 2.35,
    rimColor: 0x7ed4f5,
    rimInt: 1.25,
    floorColor: 0xd0ebf7,
    floorEmissive: 0x1b465c,
    floorEmissiveInt: 0.22,
    floorMetal: 0.18,
    floorRough: 0.36,
    ridgeColor: 0x9ac6da,
    ridgeEmissive: 0x122b38,
    particleColor: 0xd4f4ff,
    showSaturn: true,
    showStars: true,
    showAurora: false,
    gateColor: 0x8ce8ff,
  },
  titan: {
    bg: 0x3b1f0c,
    skyTop: 0x2e170a,
    skyHorizon: 0x9e5820,
    skyGlow: 0xffbf70,
    fog: 0x5c3314,
    fogDensity: 0.009,
    hemiSky: 0xf0a65c,
    hemiGround: 0x26150b,
    hemiInt: 1.1,
    keyColor: 0xffbf70,
    keyInt: 2.0,
    rimColor: 0xffdca8,
    rimInt: 0.85,
    floorColor: 0x1e1814,
    floorEmissive: 0x331d0b,
    floorEmissiveInt: 0.24,
    floorMetal: 0.78,
    floorRough: 0.12,
    ridgeColor: 0x6b3d1e,
    ridgeEmissive: 0x241207,
    particleColor: 0xffbd73,
    showSaturn: true,
    showStars: false,
    showAurora: false,
    gateColor: 0xffc46b,
  },
};

function detectSoftwareWebGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface SaturnSceneCallbacks {
  onHudUpdate: (snapshot: SimHudSnapshot) => void;
  onStateEvent: (event: 'gate' | 'hit' | 'complete' | 'gameover', state: FlightSimState) => void;
  onContextLost?: () => void;
}

const TRAIL_COUNT = 54;

export class SaturnSceneController {
  private container: HTMLElement;
  private callbacks: SaturnSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private disposed = false;
  private frameId = 0;
  private lastTime = 0;
  private hudThrottle = 0;

  private simState: FlightSimState;
  private input: FlightInput = { left: false, right: false, up: false, down: false, boost: false };
  private activeBiome: Biome = 'upper_clouds';
  private settings: GameSettings = DEFAULT_SETTINGS;

  // Scene objects
  private skyMat: THREE.ShaderMaterial;
  private probeRig: ProbeRig;
  private saturnGroup: THREE.Group;
  private stars: THREE.Points;
  private auroraGroup: THREE.Group;
  private floorMesh: THREE.Mesh;
  private floorMat: THREE.MeshStandardMaterial;
  private floorMap: THREE.CanvasTexture;
  private floorBump: THREE.CanvasTexture;
  private floorRough: THREE.CanvasTexture;
  private ridgeGroup: THREE.Group;
  private ridgeMat: THREE.MeshStandardMaterial;
  private wispGroup: THREE.Group;
  private particlePoints: THREE.Points;
  private particleMat: THREE.PointsMaterial;
  private trailPoints: THREE.Points;
  private trailMat: THREE.PointsMaterial;
  private trailAges: Float32Array;
  private trailSpawnCursor = 0;
  private contactShadow: THREE.Mesh;
  private glowTex: THREE.CanvasTexture;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private stormFlashTimer = 2.4;
  private stormFlash = 0;

  // Dynamic entity meshes keyed by entity ID
  private entityMeshes = new Map<number, THREE.Object3D>();
  private entitiesGroup = new THREE.Group();
  private floorBaseY: Float32Array | null = null;
  private resizeObserver: ResizeObserver;
  private scratchVec = new THREE.Vector3();

  // Reusable textures for clean disposal
  private disposables: { dispose: () => void }[] = [];

  constructor(
    container: HTMLElement,
    initialState: FlightSimState,
    callbacks: SaturnSceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.simState = initialState;
    this.isSoftwareGl = detectSoftwareWebGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'saturn-3d-canvas';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BIOME_PALETTES.upper_clouds.bg);
    this.scene.fog = new THREE.FogExp2(
      BIOME_PALETTES.upper_clouds.fog,
      BIOME_PALETTES.upper_clouds.fogDensity,
    );

    // Mandatory studio environment map for crisp metallic titanium/gold reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Camera
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 540);
    this.camera.position.set(0, 9.8, 16.5);
    this.camera.lookAt(0, 6.2, -16);

    // Custom atmospheric gradient sky dome with soft horizon sun scattering
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(BIOME_PALETTES.upper_clouds.skyTop) },
        horizonColor: { value: new THREE.Color(BIOME_PALETTES.upper_clouds.skyHorizon) },
        glowColor: { value: new THREE.Color(BIOME_PALETTES.upper_clouds.skyGlow) },
        sunDir: { value: new THREE.Vector3(0.32, 0.26, -0.9).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 glowColor;
        uniform vec3 sunDir;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y * 1.45 + 0.08, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.58));
          float sunAmt = max(dot(normalize(vWorldDir), sunDir), 0.0);
          float halo = pow(sunAmt, 6.0) * 0.42 + pow(sunAmt, 36.0) * 0.45;
          col += glowColor * halo * (1.0 - smoothstep(0.55, 1.0, h) * 0.45);
          // Warm lower horizon bounce right above the cloud sea
          float band = exp(-abs(vWorldDir.y - 0.02) * 8.5);
          col += horizonColor * band * 0.25;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), this.skyMat);
    this.scene.add(skyDome);

    // Balanced warm/cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xffe5b8, 0x5c462e, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd394, 2.25);
    this.keyLight.position.set(22, 34, 18);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      const d = 28;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x88b8ea, 1.15);
    this.rimLight.position.set(-22, 16, -28);
    this.scene.add(this.rimLight);

    // High-res procedural PBR textures
    const globeTex = createSaturnGlobeTexture(maxAniso);
    const ringTex = createSaturnRingTexture(maxAniso);
    const surf = createSurfaceTexture(maxAniso);
    this.floorMap = surf.map;
    this.floorBump = surf.bumpMap;
    this.floorRough = surf.roughnessMap;
    const metal = createBrushedMetalTexture();
    this.glowTex = createRadialGlowTexture();
    this.disposables.push(
      globeTex,
      ringTex,
      this.floorMap,
      this.floorBump,
      this.floorRough,
      metal.map,
      metal.bumpMap,
      this.glowTex,
    );

    // Sky Saturn + Fresnel atmosphere limb glow + sweeping icy rings
    this.saturnGroup = buildSaturnMonument(globeTex, ringTex);
    this.saturnGroup.position.set(46, 34, -218);
    this.saturnGroup.scale.setScalar(0.84);
    this.scene.add(this.saturnGroup);

    // Crisp multi-brightness starfield
    const starCount = 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 190 + Math.random() * 115;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = -Math.abs(Math.sin(theta) * Math.sin(phi) * r) - 35;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xf7f1e3,
        map: this.glowTex,
        size: 2.3,
        transparent: true,
        opacity: 0.9,
        sizeAttenuation: true,
        depthWrite: false,
        fog: false,
      }),
    );
    this.scene.add(this.stars);

    // Softly fading aurora ribbons for Liquid Metallic Hydrogen biome
    this.auroraGroup = new THREE.Group();
    this.auroraGroup.visible = false;
    const auroraColors = [0x4cc4e6, 0x8d72eb, 0x4fd4a8];
    for (let i = 0; i < 3; i++) {
      const aMat = new THREE.ShaderMaterial({
        uniforms: {
          color: { value: new THREE.Color(auroraColors[i]) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 color;
          varying vec2 vUv;
          void main() {
            float endFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
            float edgeSoft = 1.0 - abs(vUv.y - 0.5) * 2.0;
            float alpha = endFade * pow(max(0.0, edgeSoft), 1.4) * 0.42;
            gl_FragColor = vec4(color * alpha * 1.4, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(66 + i * 16, 4.2, 6, 56, Math.PI * 0.92),
        aMat,
      );
      ribbon.position.set(-14 + i * 14, 14 + i * 7, -125 - i * 18);
      ribbon.rotation.set(0.32, 0.16 * i, 0.22);
      this.auroraGroup.add(ribbon);
    }
    this.scene.add(this.auroraGroup);

    // Endless sculpted lower swirling cloud deck / metallic sea / ice floor / methane lake
    const floorGeo = new THREE.PlaneGeometry(190, 270, 32, 34);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position as THREE.BufferAttribute;
    this.floorBaseY = new Float32Array(fPos.count);
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const z = fPos.getZ(i);
      const edgeRise = Math.max(0, (Math.abs(x) - 18) * 0.22);
      const ridge =
        Math.sin(x * 0.14) * Math.cos(z * 0.08) * 1.15 +
        Math.sin(x * 0.07 + z * 0.06) * 0.65;
      const y = ridge + edgeRise;
      fPos.setY(i, y);
      this.floorBaseY[i] = y;
    }
    floorGeo.computeVertexNormals();

    this.floorMat = new THREE.MeshStandardMaterial({
      color: BIOME_PALETTES.upper_clouds.floorColor,
      map: this.floorMap,
      bumpMap: this.floorBump,
      bumpScale: 0.85,
      roughnessMap: this.floorRough,
      emissive: BIOME_PALETTES.upper_clouds.floorEmissive,
      emissiveIntensity: BIOME_PALETTES.upper_clouds.floorEmissiveInt,
      metalness: BIOME_PALETTES.upper_clouds.floorMetal,
      roughness: BIOME_PALETTES.upper_clouds.floorRough,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    this.floorMesh.position.set(0, -2.4, -95);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Soft lofty atmospheric cloud banks framing outer corridor
    this.ridgeGroup = new THREE.Group();
    this.ridgeMat = new THREE.MeshStandardMaterial({
      color: BIOME_PALETTES.upper_clouds.ridgeColor,
      map: this.floorMap,
      bumpMap: this.floorBump,
      bumpScale: 0.12,
      emissive: BIOME_PALETTES.upper_clouds.ridgeEmissive,
      emissiveIntensity: 0.56,
      roughness: 0.98,
      metalness: 0.0,
    });
    const puffGeo = new THREE.SphereGeometry(7.2, 12, 9);
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bank = new THREE.Group();
      const z = -14 - i * 11;
      const baseX = side * (31 + (i % 3) * 8);
      const baseY = -0.9 + (i % 3) * 1.4;
      bank.position.set(baseX, baseY, z);

      const p1 = new THREE.Mesh(puffGeo, this.ridgeMat);
      p1.scale.set(1.6, 0.56, 2.25);
      bank.add(p1);

      const p2 = new THREE.Mesh(puffGeo, this.ridgeMat);
      p2.position.set(side * -5.0, 2.0, 2.2);
      p2.scale.set(1.12, 0.58, 1.5);
      bank.add(p2);

      const p3 = new THREE.Mesh(puffGeo, this.ridgeMat);
      p3.position.set(side * 4.5, 2.8, -3.5);
      p3.scale.set(1.3, 0.68, 1.7);
      bank.add(p3);

      this.ridgeGroup.add(bank);
    }
    this.scene.add(this.ridgeGroup);

    // Subtle upper atmospheric haze wisps scrolling overhead for crisp 3D depth & speed sensation
    this.wispGroup = new THREE.Group();
    const wispMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffdeb0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const s = new THREE.Sprite(wispMat);
      s.position.set(side * (20 + (i % 4) * 11), 16 + (i % 3) * 5.5, -24 - i * 15);
      s.scale.set(28 + (i % 3) * 10, 6.5, 1);
      this.wispGroup.add(s);
    }
    this.scene.add(this.wispGroup);

    // Upgraded composite Aurelia-7 probe with aerospace panel seams & additive thruster glow
    this.probeRig = buildAureliaProbe(metal.bumpMap, metal.map, this.glowTex);
    this.probeRig.root.position.set(0, 7.4, 0);
    this.scene.add(this.probeRig.root);

    // Soft grounded contact shadow projected below the probe
    this.contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 20),
      new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: 0x05060a,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, -2.05, 0);
    this.scene.add(this.contactShadow);

    // Dynamic engine exhaust trail particles streaming behind Aurelia-7
    const tPos = new Float32Array(TRAIL_COUNT * 3);
    this.trailAges = new Float32Array(TRAIL_COUNT);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      tPos[i * 3] = 0;
      tPos[i * 3 + 1] = -999;
      tPos[i * 3 + 2] = 0;
      this.trailAges[i] = Math.random();
    }
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    this.trailMat = new THREE.PointsMaterial({
      color: 0xffc86b,
      map: this.glowTex,
      size: 0.95,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(tGeo, this.trailMat);
    this.scene.add(this.trailPoints);

    // Atmospheric drifting speed dust / storm rain / helium rain / cryo plumes
    const pCount = 300;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 68;
      pPos[i * 3 + 1] = Math.random() * 24;
      pPos[i * 3 + 2] = -Math.random() * 145 + 18;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: BIOME_PALETTES.upper_clouds.particleColor,
      map: this.glowTex,
      size: 0.58,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(pGeo, this.particleMat);
    this.scene.add(this.particlePoints);

    this.scene.add(this.entitiesGroup);

    // Apply initial biome styling & pose first frame before synchronous initial draw
    this.applyBiome(this.getBiomeForChapter(this.simState.chapterId), true);
    if (this.simState.mode === 'title') {
      this.probeRig.root.position.set(3.6, 7.8, -1.5);
      this.probeRig.root.rotation.set(0, -0.35, 0.06);
      this.contactShadow.position.set(3.6, -2.05, -1.5);
      this.camera.position.set(-1.2, 9.6, 13.8);
      this.camera.lookAt(2.2, 7.6, -12);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.renderer.render(this.scene, this.camera);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public setInput(input: FlightInput): void {
    this.input = input;
  }

  public applySettings(next: GameSettings): void {
    this.settings = next;
    const isLow = next.graphicsQuality === 'low';
    const isMed = next.graphicsQuality === 'medium';

    const targetRatio = this.isSoftwareGl
      ? isLow
        ? 0.75
        : 1
      : isLow
        ? 0.75
        : isMed
          ? 1
          : Math.min(window.devicePixelRatio || 1, 2);

    this.renderer.setPixelRatio(targetRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.graphicsQuality === 'high';
    this.keyLight.castShadow = this.renderer.shadowMap.enabled;

    this.wispGroup.visible = !isLow;
    this.trailPoints.visible = !isLow;
    this.particleMat.opacity = isLow ? 0.35 : isMed ? 0.6 : 0.78;
    this.particleMat.size = isLow ? 0.45 : isMed ? 0.52 : 0.58;
  }

  public syncSimState(nextState: FlightSimState): void {
    const prevChapter = this.simState.chapterId;
    const prevMode = this.simState.mode;
    this.simState = nextState;

    if (nextState.chapterId !== prevChapter || (prevMode === 'title' && nextState.mode !== 'title')) {
      const biome = this.getBiomeForChapter(nextState.chapterId);
      this.applyBiome(biome, false);
      this.clearEntityMeshes();
    }
    this.callbacks.onHudUpdate(buildHudSnapshot(this.simState));
  }

  public getSimState(): FlightSimState {
    return this.simState;
  }

  private getBiomeForChapter(chapterId: FlightSimState['chapterId']): Biome {
    if (chapterId === 'storm_deck') return 'storm_deck';
    if (chapterId === 'metallic_deep') return 'metallic_deep';
    if (chapterId === 'enceladus') return 'enceladus';
    if (chapterId === 'titan') return 'titan';
    return 'upper_clouds';
  }

  private applyBiome(biome: Biome, instant: boolean): void {
    this.activeBiome = biome;
    const p = BIOME_PALETTES[biome];

    this.scene.background = new THREE.Color(p.bg);
    this.skyMat.uniforms.topColor.value.setHex(p.skyTop);
    this.skyMat.uniforms.horizonColor.value.setHex(p.skyHorizon);
    this.skyMat.uniforms.glowColor.value.setHex(p.skyGlow);

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(p.fog);
    fog.density = p.fogDensity;

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;
    this.keyLight.color.setHex(p.keyColor);
    this.keyLight.intensity = p.keyInt;
    this.rimLight.color.setHex(p.rimColor);
    this.rimLight.intensity = p.rimInt;

    this.floorMat.color.setHex(p.floorColor);
    this.floorMat.emissive.setHex(p.floorEmissive);
    this.floorMat.emissiveIntensity = p.floorEmissiveInt;
    this.floorMat.metalness = p.floorMetal;
    this.floorMat.roughness = p.floorRough;
    this.ridgeMat.color.setHex(p.ridgeColor);
    this.ridgeMat.emissive.setHex(p.ridgeEmissive);
    this.particleMat.color.setHex(p.particleColor);

    this.saturnGroup.visible = p.showSaturn;
    this.stars.visible = p.showStars;
    this.auroraGroup.visible = p.showAurora;

    if (biome === 'enceladus') {
      this.saturnGroup.position.set(42, 34, -212);
      this.saturnGroup.scale.setScalar(0.88);
    } else if (biome === 'titan') {
      this.saturnGroup.position.set(46, 36, -220);
      this.saturnGroup.scale.setScalar(0.8);
    } else {
      this.saturnGroup.position.set(46, 34, -218);
      this.saturnGroup.scale.setScalar(0.84);
    }

    if (instant) {
      this.camera.position.set(0, 9.8, 16.5);
    }
  }

  private clearEntityMeshes(): void {
    for (const obj of this.entityMeshes.values()) {
      this.entitiesGroup.remove(obj);
    }
    this.entityMeshes.clear();
  }

  private syncEntities(entities: FlightEntity[], dt: number): void {
    const aliveIds = new Set<number>();
    const p = BIOME_PALETTES[this.activeBiome];

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      aliveIds.add(e.id);

      let obj = this.entityMeshes.get(e.id);
      if (!obj) {
        if (e.kind === 'gate') {
          obj = buildGateMesh(p.gateColor, this.glowTex);
        } else if (e.kind === 'lightning_pillar') {
          obj = buildColumnHazardMesh(0xfff0c4, 0xf2a65a, this.glowTex);
        } else if (e.kind === 'cryo_geyser') {
          obj = buildColumnHazardMesh(0x88e0ff, 0x9fd9ec, this.glowTex);
        } else if (e.kind === 'helium_squall') {
          obj = buildIceShardMesh(0xf0a642, 0x5c2e0a);
        } else {
          obj = buildIceShardMesh(
            this.activeBiome === 'enceladus' ? 0xb4e4f7 : 0xc0aa8d,
            this.activeBiome === 'enceladus' ? 0x1e4c63 : 0x261a10,
          );
        }
        obj.scale.setScalar(e.scale);
        this.entitiesGroup.add(obj);
        this.entityMeshes.set(e.id, obj);
      }

      obj.position.set(e.x, e.y, e.z);
      if (e.kind === 'gate') {
        obj.rotation.z += dt * (1.05 + this.simState.threatLevel * 0.25);
      } else if (e.kind === 'ice_shard' || e.kind === 'helium_squall') {
        obj.rotation.x += dt * 0.85;
        obj.rotation.y += dt * 1.25;
      } else if (e.kind === 'lightning_pillar' || e.kind === 'cryo_geyser') {
        const ring = obj.getObjectByName('telegraph') as THREE.Mesh | undefined;
        if (ring) {
          const pulse = 1 + Math.sin(e.phase * 11) * 0.16;
          ring.scale.set(pulse, pulse, 1);
        }
        const beam = obj.getObjectByName('beam') as THREE.Mesh | undefined;
        if (beam) {
          beam.rotation.y += dt * 2.8;
        }
      }
    }

    for (const [id, obj] of this.entityMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.entitiesGroup.remove(obj);
        this.entityMeshes.delete(id);
      }
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const t = now * 0.001;

    if (this.simState.mode === 'flying') {
      const prevCollected = this.simState.collected;
      const prevHull = this.simState.stats.hull;
      const prevMode = this.simState.mode;

      this.simState = stepFlightSim(
        this.simState,
        this.input,
        dt,
        this.settings.sensitivity,
      );

      if (this.simState.collected > prevCollected) {
        this.callbacks.onStateEvent('gate', this.simState);
      }
      if (this.simState.stats.hull < prevHull - 5) {
        this.callbacks.onStateEvent('hit', this.simState);
      }
      if (this.simState.mode === 'story' && prevMode === 'flying') {
        this.callbacks.onStateEvent('complete', this.simState);
        this.callbacks.onHudUpdate(buildHudSnapshot(this.simState));
      } else if (this.simState.mode === 'gameover') {
        this.callbacks.onStateEvent('gameover', this.simState);
        this.callbacks.onHudUpdate(buildHudSnapshot(this.simState));
      }
    }

    const s = this.simState;
    const p = BIOME_PALETTES[this.activeBiome];
    const threatSpeedMult = 1 + (s.threatLevel - 1) * 0.3;

    // Animate scrolling swirling cloud/fluid PBR textures
    const scrollSpeed =
      s.mode === 'title'
        ? 0.14
        : s.mode === 'flying'
          ? (s.boosting ? 0.85 : 0.52) * threatSpeedMult
          : 0.16;
    this.floorMap.offset.y -= scrollSpeed * dt;
    this.floorMap.offset.x += Math.sin(t * 0.35) * 0.025 * dt;
    this.floorBump.offset.y -= scrollSpeed * dt;
    this.floorRough.offset.y -= scrollSpeed * dt;

    // Living rolling vertex swell across gas-giant cloud seas and liquid metallic ocean
    if (
      this.floorBaseY &&
      (this.activeBiome === 'metallic_deep' ||
        this.activeBiome === 'storm_deck' ||
        this.activeBiome === 'upper_clouds')
    ) {
      const amp = this.activeBiome === 'metallic_deep' ? 0.72 : this.activeBiome === 'storm_deck' ? 0.52 : 0.28;
      const pos = (this.floorMesh.geometry as THREE.PlaneGeometry).attributes
        .position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(
          i,
          this.floorBaseY[i] +
            Math.sin(x * 0.15 + t * 1.9) * amp +
            Math.cos(z * 0.12 + t * 1.45) * (amp * 0.7),
        );
      }
      pos.needsUpdate = true;
    }

    // Recycle cloud banks and upper atmospheric haze wisps for dramatic speed & depth
    if (s.mode === 'flying' || s.mode === 'title') {
      const rSpeed = s.mode === 'title' ? 8 : (s.boosting ? 46 : 31) * threatSpeedMult;
      for (let i = 0; i < this.ridgeGroup.children.length; i++) {
        const m = this.ridgeGroup.children[i];
        m.position.z += rSpeed * dt;
        if (m.position.z > 28) {
          m.position.z -= 220;
        }
      }
      for (let i = 0; i < this.wispGroup.children.length; i++) {
        const w = this.wispGroup.children[i];
        w.position.z += rSpeed * 0.65 * dt;
        if (w.position.z > 22) {
          w.position.z -= 210;
        }
      }
    }

    // Animate atmospheric speed dust / cryo plumes / helium rain
    const pAttr = this.particlePoints.geometry.attributes.position as THREE.BufferAttribute;
    const rise = this.activeBiome === 'enceladus';
    const rain = this.activeBiome === 'storm_deck' || this.activeBiome === 'metallic_deep';
    const windShift = s.mode === 'flying' ? s.crosswind * 2.2 * dt : 0;
    for (let i = 0; i < pAttr.count; i++) {
      let x = pAttr.getX(i) + windShift;
      let y = pAttr.getY(i);
      let z = pAttr.getZ(i) + (s.mode === 'flying' ? (s.boosting ? 62 : 40) * threatSpeedMult : 10) * dt;
      if (rise) y += 7.2 * dt;
      if (rain) y -= 15.5 * dt;
      if (z > 22) z = -140;
      if (x > 34) x = -34;
      if (x < -34) x = 34;
      if (y > 26) y = 0;
      if (y < 0) y = 24;
      pAttr.setXYZ(i, x, y, z);
    }
    pAttr.needsUpdate = true;

    // Periodic dramatic storm deck lightning illumination
    if (this.activeBiome === 'storm_deck' && s.mode !== 'paused') {
      this.stormFlashTimer -= dt;
      if (this.stormFlashTimer <= 0) {
        this.stormFlash = 3.2;
        this.stormFlashTimer = 2.2 + Math.random() * 4.0;
      }
      if (this.stormFlash > 0) {
        this.keyLight.intensity = p.keyInt + this.stormFlash;
        this.stormFlash = Math.max(0, this.stormFlash - dt * 6.8);
      } else {
        this.keyLight.intensity = p.keyInt;
      }
    }

    // Subtle rotation on Saturn sky monument & aurora shimmer
    if (this.saturnGroup.visible) {
      this.saturnGroup.rotation.y += dt * 0.015;
    }
    if (this.auroraGroup.visible) {
      this.auroraGroup.rotation.z = Math.sin(t * 0.45) * 0.06;
    }

    // Update hero probe transform, thrusters, exhaust trail, and damage blink
    if (s.mode === 'title') {
      this.probeRig.root.position.set(
        3.6 + Math.sin(t * 0.5) * 0.9,
        7.8 + Math.cos(t * 0.75) * 0.55,
        -1.5,
      );
      this.probeRig.root.rotation.set(Math.sin(t * 0.45) * 0.08, -0.35, Math.sin(t * 0.55) * 0.14);
      this.probeRig.mainFlame.scale.set(0.9, 0.9, 0.85 + Math.sin(t * 24) * 0.16);
      this.probeRig.coreFlame.scale.set(0.9, 0.9, 0.9 + Math.cos(t * 26) * 0.12);
      this.probeRig.engineGlow.scale.set(2.0, 2.0, 1);
      this.probeRig.leftFlame.scale.set(0.75, 0.75, 0.7);
      this.probeRig.rightFlame.scale.set(0.75, 0.75, 0.7);
      this.contactShadow.position.set(this.probeRig.root.position.x, -2.05, this.probeRig.root.position.z);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, Math.sin(t * 0.25) * 1.4 - 1.2, 2.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 9.6 + Math.cos(t * 0.35) * 0.45, 2.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 13.8, 2.5, dt);
      this.camera.lookAt(2.2, 7.6, -12);
    } else {
      this.probeRig.root.position.set(s.playerX, s.playerY, 0);
      this.probeRig.root.rotation.set(s.pitchAngle, 0, s.bankRoll);
      this.probeRig.dishGroup.rotation.y = Math.sin(t * 1.2) * 0.25;

      const flameBoost = s.boosting ? 2.05 : s.mode === 'flying' ? 1.15 : 0.76;
      this.probeRig.mainFlame.scale.set(1, 1, flameBoost + Math.sin(t * 28) * 0.2);
      this.probeRig.coreFlame.scale.set(1, 1, flameBoost * 0.85 + Math.cos(t * 32) * 0.15);
      const glowScale = s.boosting ? 3.2 : 2.1;
      this.probeRig.engineGlow.scale.set(glowScale, glowScale, 1);
      this.probeRig.leftFlame.scale.set(0.85, 0.85, (s.boosting ? 1.55 : 0.75) + Math.sin(t * 24) * 0.12);
      this.probeRig.rightFlame.scale.set(0.85, 0.85, (s.boosting ? 1.55 : 0.75) + Math.cos(t * 24) * 0.12);

      if (s.lastDamageFlash > 0.15) {
        this.probeRig.hullMaterial.emissive.setHex(0xe26d5a);
        this.probeRig.hullMaterial.emissiveIntensity = s.lastDamageFlash * 0.9;
      } else {
        this.probeRig.hullMaterial.emissive.setHex(0x000000);
        this.probeRig.hullMaterial.emissiveIntensity = 0;
      }

      this.contactShadow.position.set(s.playerX, -2.05, 0);
      const shadowScale = Math.max(0.45, 1.3 - s.playerY * 0.055);
      this.contactShadow.scale.setScalar(shadowScale);

      // Dynamic chase camera with boost + threat speed FOV kick & trauma shake
      const targetCamX = s.playerX * 0.52;
      const targetCamY = s.playerY + 2.85;
      const targetCamZ = s.boosting ? 15.0 : 13.4;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 4.2, dt);

      const targetFov = Math.min(72, 56 + (s.boosting ? 7 : 0) + (s.threatLevel - 1) * 3.5);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }

      const shake = this.settings.screenShake
        ? s.shakeTrauma * s.shakeTrauma * 0.6
        : 0;
      this.scratchVec.set(
        s.playerX * 0.72 + (Math.random() - 0.5) * shake,
        s.playerY - 0.3 + (Math.random() - 0.5) * shake,
        -24,
      );
      this.camera.lookAt(this.scratchVec);
    }

    // Stream dynamic exhaust trail particles behind Aurelia-7
    const trAttr = this.trailPoints.geometry.attributes.position as THREE.BufferAttribute;
    const emitX = this.probeRig.root.position.x;
    const emitY = this.probeRig.root.position.y;
    const emitZ = this.probeRig.root.position.z + 1.85;
    this.trailMat.color.setHex(s.boosting ? 0xffe6a8 : 0xffb85c);
    this.trailMat.size = s.boosting ? 1.35 : 0.92;
    for (let i = 0; i < 2; i++) {
      const idx = this.trailSpawnCursor % TRAIL_COUNT;
      this.trailSpawnCursor++;
      trAttr.setXYZ(
        idx,
        emitX + (Math.random() - 0.5) * 0.25,
        emitY + (Math.random() - 0.5) * 0.22,
        emitZ,
      );
      this.trailAges[idx] = 0;
    }
    const trailSpeed = s.mode === 'flying' ? (s.boosting ? 40 : 28) * threatSpeedMult : 12;
    for (let i = 0; i < TRAIL_COUNT; i++) {
      this.trailAges[i] += dt;
      if (this.trailAges[i] > 1.1) {
        trAttr.setY(i, -999);
      } else {
        trAttr.setZ(i, trAttr.getZ(i) + trailSpeed * dt);
        trAttr.setX(i, trAttr.getX(i) + (Math.random() - 0.5) * 0.4 * dt);
      }
    }
    trAttr.needsUpdate = true;

    this.syncEntities(s.entities, dt);

    // Throttled HUD updates (~10Hz) so React never reconciles at 60Hz
    this.hudThrottle += dt;
    if (s.mode === 'flying' && this.hudThrottle >= 0.1) {
      this.hudThrottle = 0;
      this.callbacks.onHudUpdate(buildHudSnapshot(s));
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        if ('geometry' in obj && obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    });
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
