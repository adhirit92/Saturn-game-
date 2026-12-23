import * as THREE from 'three';

export interface ProbeRig {
  root: THREE.Group;
  mainFlame: THREE.Mesh;
  coreFlame: THREE.Mesh;
  engineGlow: THREE.Sprite;
  leftFlame: THREE.Mesh;
  rightFlame: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  dishGroup: THREE.Group;
  hullMaterial: THREE.MeshStandardMaterial;
}

/**
 * Assembles the upgraded composite 3D research craft Aurelia-7 with aerospace panel seams,
 * varied PBR finishes, additive engine bloom, and glowing wingtip navigation lenses.
 */
export function buildAureliaProbe(
  metalBump: THREE.Texture,
  metalMap: THREE.Texture,
  glowTex: THREE.Texture,
): ProbeRig {
  const root = new THREE.Group();

  const hullMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: metalMap,
    bumpMap: metalBump,
    bumpScale: 0.025,
    metalness: 0.68,
    roughness: 0.28,
  });

  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xe3a844,
    metalness: 0.94,
    roughness: 0.2,
    bumpMap: metalBump,
    bumpScale: 0.03,
  });

  const darkCeramicMat = new THREE.MeshStandardMaterial({
    color: 0x202530,
    metalness: 0.14,
    roughness: 0.8,
  });

  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8a95a8,
    metalness: 0.92,
    roughness: 0.22,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162438,
    metalness: 0.18,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: 0x7c541f,
    emissiveIntensity: 0.42,
  });

  // 1. Primary sculpted fuselage via LatheGeometry (aligned forward along -Z)
  const pts = [
    new THREE.Vector2(0.01, -1.68),
    new THREE.Vector2(0.42, -1.48),
    new THREE.Vector2(0.76, -0.84),
    new THREE.Vector2(0.86, -0.1),
    new THREE.Vector2(0.8, 0.72),
    new THREE.Vector2(0.64, 1.15),
    new THREE.Vector2(0.46, 1.34),
    new THREE.Vector2(0.01, 1.34),
  ];
  const fuselageGeo = new THREE.LatheGeometry(pts, 24);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMaterial);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  root.add(fuselage);

  // 2. Gold thermal Kapton foil mid-ring + crisp forward collar
  const midRing = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.87, 0.48, 24), goldFoilMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.position.z = 0.28;
  midRing.castShadow = true;
  root.add(midRing);

  const rearCollar = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.065, 10, 24), trimSteelMat);
  rearCollar.position.z = 1.15;
  root.add(rearCollar);

  // 3. Dark ceramic front heat bumper
  const noseCap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.54, 20), darkCeramicMat);
  noseCap.rotation.x = -Math.PI / 2;
  noseCap.position.z = -1.56;
  root.add(noseCap);

  // 4. Glossy optical cockpit dome
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 14), glassMat);
  canopy.scale.set(1.0, 0.65, 1.44);
  canopy.position.set(0, 0.55, -0.6);
  root.add(canopy);

  // 5. Swept beveled wing/stabilizer fins (left & right via ExtrudeGeometry)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, -0.52);
  finShape.lineTo(1.82, 0.24);
  finShape.lineTo(1.62, 0.72);
  finShape.lineTo(0, 0.54);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  finGeo.rotateX(Math.PI / 2);

  const rightFin = new THREE.Mesh(finGeo, hullMaterial);
  rightFin.position.set(0.68, 0.0, 0.25);
  rightFin.rotation.z = -0.08;
  rightFin.castShadow = true;
  root.add(rightFin);

  const leftFin = new THREE.Mesh(finGeo, hullMaterial);
  leftFin.scale.x = -1;
  leftFin.position.set(-0.68, 0.0, 0.25);
  leftFin.rotation.z = 0.08;
  leftFin.castShadow = true;
  root.add(leftFin);

  // Dorsal twin angled vertical tail stabilizers for sharper rear silhouette
  const vFinGeo = new THREE.BoxGeometry(0.06, 0.52, 0.72);
  const tailL = new THREE.Mesh(vFinGeo, darkCeramicMat);
  tailL.position.set(-0.46, 0.68, 0.96);
  tailL.rotation.z = 0.28;
  root.add(tailL);
  const tailR = new THREE.Mesh(vFinGeo, darkCeramicMat);
  tailR.position.set(0.46, 0.68, 0.96);
  tailR.rotation.z = -0.28;
  root.add(tailR);

  // 6. Wingtip accent trim lights + soft additive glow flares
  const tipGeo = new THREE.BoxGeometry(0.14, 0.1, 0.54);
  const leftTip = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0xf0725b }));
  leftTip.position.set(-2.42, 0.14, 0.68);
  root.add(leftTip);
  const leftFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf0725b,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  leftFlare.position.set(-2.46, 0.14, 0.74);
  leftFlare.scale.set(0.9, 0.9, 1);
  root.add(leftFlare);

  const rightTip = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0x8ce2ff }));
  rightTip.position.set(2.42, 0.14, 0.68);
  root.add(rightTip);
  const rightFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8ce2ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  rightFlare.position.set(2.46, 0.14, 0.74);
  rightFlare.scale.set(0.9, 0.9, 1);
  root.add(rightFlare);

  // 7. Side attitude thruster pods
  const podGeo = new THREE.CylinderGeometry(0.19, 0.25, 0.96, 14);
  podGeo.rotateX(Math.PI / 2);
  const leftPod = new THREE.Mesh(podGeo, trimSteelMat);
  leftPod.position.set(-1.14, -0.08, 0.55);
  root.add(leftPod);

  const rightPod = new THREE.Mesh(podGeo, trimSteelMat);
  rightPod.position.set(1.14, -0.08, 0.55);
  root.add(rightPod);

  // 8. Rear main engine bell + glowing inner plasma nozzle ring
  const bellGeo = new THREE.CylinderGeometry(0.32, 0.52, 0.46, 20, 1, false);
  bellGeo.rotateX(Math.PI / 2);
  const bell = new THREE.Mesh(bellGeo, darkCeramicMat);
  bell.position.set(0, 0, 1.46);
  root.add(bell);

  // 9. Animated emissive thruster flames (outer cone + hot white core + additive bloom halo)
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffba52,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff5dd,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auxFlameMat = new THREE.MeshBasicMaterial({
    color: 0x8de0ff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mainFlameGeo = new THREE.ConeGeometry(0.38, 1.85, 14);
  mainFlameGeo.rotateX(Math.PI / 2);
  mainFlameGeo.translate(0, 0, 0.92);
  const mainFlame = new THREE.Mesh(mainFlameGeo, flameMat);
  mainFlame.position.set(0, 0, 1.54);
  root.add(mainFlame);

  const coreFlameGeo = new THREE.ConeGeometry(0.22, 1.25, 12);
  coreFlameGeo.rotateX(Math.PI / 2);
  coreFlameGeo.translate(0, 0, 0.62);
  const coreFlame = new THREE.Mesh(coreFlameGeo, coreMat);
  coreFlame.position.set(0, 0, 1.54);
  root.add(coreFlame);

  const engineGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  engineGlow.position.set(0, 0, 1.72);
  engineGlow.scale.set(2.1, 2.1, 1);
  root.add(engineGlow);

  const auxFlameGeo = new THREE.ConeGeometry(0.15, 0.82, 10);
  auxFlameGeo.rotateX(Math.PI / 2);
  auxFlameGeo.translate(0, 0, 0.41);
  const leftFlame = new THREE.Mesh(auxFlameGeo, auxFlameMat);
  leftFlame.position.set(-1.14, -0.08, 1.02);
  root.add(leftFlame);

  const rightFlame = new THREE.Mesh(auxFlameGeo, auxFlameMat);
  rightFlame.position.set(1.14, -0.08, 1.02);
  root.add(rightFlame);

  // 10. Dorsal parabolic high-gain dish antenna
  const dishGroup = new THREE.Group();
  dishGroup.position.set(0, 0.9, 0.46);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), trimSteelMat);
  dishGroup.add(mast);

  const dishPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.44, 0.15),
    new THREE.Vector2(0.48, 0.19),
  ];
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPts, 20),
    new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.32,
      metalness: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  dish.position.y = 0.2;
  dish.rotation.x = -0.35;
  dishGroup.add(dish);
  root.add(dishGroup);

  // 11. Subtle navigation beacon on top nose
  const beaconMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd175 }),
  );
  beaconMesh.position.set(0, 0.9, -0.22);
  root.add(beaconMesh);

  return {
    root,
    mainFlame,
    coreFlame,
    engineGlow,
    leftFlame,
    rightFlame,
    beaconMesh,
    dishGroup,
    hullMaterial,
  };
}

/**
 * Builds oblate Saturn + atmospheric Fresnel limb glow + high-res icy ring system.
 */
export function buildSaturnMonument(
  globeTex: THREE.Texture,
  ringTex: THREE.Texture,
): THREE.Group {
  const group = new THREE.Group();

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(40, 48, 32),
    new THREE.MeshStandardMaterial({
      map: globeTex,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.0,
      emissive: 0x62421e,
      emissiveIntensity: 0.5,
      fog: false,
    }),
  );
  // Real Saturn oblateness (~10% flattened at the poles from rapid rotation)
  planet.scale.set(1, 0.91, 1);
  group.add(planet);

  // Atmospheric Fresnel limb scattering halo shell (crisp sunlit rim!)
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0xffd28c) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float rim = 1.0 - max(0.0, dot(normalize(vViewPos), vNormal));
        float intensity = pow(rim, 3.2) * 0.82;
        gl_FragColor = vec4(glowColor * intensity, intensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    fog: false,
  });
  const atmoHalo = new THREE.Mesh(new THREE.SphereGeometry(42.2, 40, 28), haloMat);
  atmoHalo.scale.set(1, 0.91, 1);
  group.add(atmoHalo);

  // Radial UV-mapped icy ring plane (C, B, Cassini Division, A, Encke, F rings)
  const ringGeo = new THREE.RingGeometry(51, 102, 112, 1);
  const pos = ringGeo.attributes.position;
  const uv = ringGeo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = v3.length();
    const u = (r - 51) / (102 - 51);
    uv.setXY(i, u, 0.5);
  }
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.97,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  );
  ring.rotation.x = Math.PI / 2 - 0.34;
  ring.rotation.y = 0.22;
  group.add(ring);

  return group;
}

/**
 * Builds a high-readability composite collectible telemetry ring with additive bloom aura.
 */
export function buildGateMesh(colorHex: number, glowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.65,
    metalness: 0.65,
    roughness: 0.16,
    fog: false,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.26, 12, 36), ringMat);
  g.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.1, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8e6, transparent: true, opacity: 0.85, fog: false }),
  );
  g.add(innerRing);

  const coreGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false }),
  );
  g.add(coreGem);

  // Soft additive halo sprite so gates pop from deep down the corridor
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  aura.scale.set(9.2, 9.2, 1);
  g.add(aura);

  // 4 structural bracket nodes around the ring
  const nodeGeo = new THREE.OctahedronGeometry(0.45, 0);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    metalness: 0.88,
    roughness: 0.16,
    emissive: colorHex,
    emissiveIntensity: 0.48,
    fog: false,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(Math.cos(a) * 3.25, Math.sin(a) * 3.25, 0);
    g.add(node);
  }

  return g;
}

/**
 * Builds a crystalline multi-shard ice / helium squall hazard cluster (3 interlocking facets).
 */
export function buildIceShardMesh(colorHex: number, emissiveHex = 0x1a2633): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.24,
    metalness: 0.34,
    emissive: emissiveHex,
    emissiveIntensity: 0.35,
    flatShading: true,
  });

  const main = new THREE.Mesh(new THREE.OctahedronGeometry(1.42, 0), mat);
  main.scale.set(1.0, 1.38, 0.9);
  g.add(main);

  const spireA = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.55, 6), mat);
  spireA.position.set(0.65, 0.32, 0.25);
  spireA.rotation.set(0.35, 0.4, -0.58);
  g.add(spireA);

  const spireB = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.1, 6), mat);
  spireB.position.set(-0.62, -0.25, -0.22);
  spireB.rotation.set(-0.42, -0.2, 0.65);
  g.add(spireB);

  return g;
}

/**
 * Builds a surging vertical lightning pillar or Enceladus cryo-geyser with double floor telegraph rings.
 */
export function buildColumnHazardMesh(
  columnColor: number,
  ringColor: number,
  glowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 1.65, 24, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: columnColor,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beam.position.y = 11;
  beam.name = 'beam';
  g.add(beam);

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 24, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    }),
  );
  core.position.y = 11;
  g.add(core);

  // Outer warning floor ring (pulses loudly as you approach)
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 2.65, 28),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.25;
  telegraphRing.name = 'telegraph';
  g.add(telegraphRing);

  const groundGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: columnColor,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  groundGlow.position.set(0, 1.2, 0);
  groundGlow.scale.set(6.5, 4.5, 1);
  g.add(groundGlow);

  return g;
}
