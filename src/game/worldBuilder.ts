import * as THREE from 'three';
import {
  createCobbleTexture,
  createStadiumTurfTexture,
  createTerrainDetailTexture,
  createWaterTexture,
} from './textures';
import {
  ARENAS,
  REGIONS,
  WORLD_HALF_SIZE,
  groundHeightAt,
} from './worldData';

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface WorldBuildResult {
  group: THREE.Group;
  colliders: CircleCollider[];
  waterMesh: THREE.Mesh;
  waterTexture: THREE.CanvasTexture;
  magmaMeshes: THREE.Mesh[];
  rotatingRings: THREE.Object3D[];
  beaconLights: THREE.Mesh[];
  lanternLights: THREE.Mesh[];
  shrinePos: { x: number; z: number };
  fountainPositions: Array<{ x: number; z: number }>;
  stadiumGatePos: { x: number; z: number };
  grassMesh: THREE.InstancedMesh;
  grassBaseMatrices: THREE.Matrix4[];
  arenaBanners: Map<string, THREE.Mesh>;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildCottage(
  wallColor: number,
  roofColor: number,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 4.2, 5.8),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78, metalness: 0.04 })
  );
  base.position.y = 2.1;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.6, 3.2, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.56, metalness: 0.08 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.6;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.3, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.8 })
  );
  door.position.set(0, 1.15, 2.95);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  for (const sx of [-1.8, 1.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.2), winMat);
    win.position.set(sx, 2.5, 2.92);
    g.add(win);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildCapitalBuilding(
  w: number,
  h: number,
  d: number,
  wallColor: number,
  roofColor: number
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7, metalness: 0.06 })
  );
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.45, metalness: 0.16 })
  );
  trim.position.y = h + 0.35;
  trim.castShadow = true;
  g.add(trim);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xfde68a,
    emissiveIntensity: 0.28,
    roughness: 0.2,
    metalness: 0.35,
  });
  const rows = Math.max(1, Math.floor(h / 4));
  for (let r = 0; r < rows; r++) {
    for (const sx of [-w * 0.26, 0, w * 0.26]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.16), winMat);
      win.position.set(sx, 2.4 + r * 3.4, d / 2 + 0.04);
      g.add(win);
    }
  }
  return g;
}

function buildHealingFountain(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62, metalness: 0.08 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.9, 18), stoneMat);
  rim.position.y = 0.45;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 2.75, 0.95, 18),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2,
    })
  );
  pool.position.y = 0.46;
  g.add(pool);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.6, 12), stoneMat);
  spire.position.y = 1.6;
  spire.castShadow = true;
  g.add(spire);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.58, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.25,
    })
  );
  orb.position.y = 3.4;
  g.add(orb);
  return g;
}

function buildArenaPavilion(
  color: number,
  turfTex: THREE.CanvasTexture
): { group: THREE.Group; banner: THREE.Mesh } {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52, metalness: 0.12 });
  const accentMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.32,
    metalness: 0.28,
    emissive: color,
    emissiveIntensity: 0.25,
  });

  // Elevated dais
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(11, 12.2, 1.0, 24), baseMat);
  dais.position.y = 0.5;
  dais.receiveShadow = true;
  dais.castShadow = true;
  g.add(dais);

  // Arena pitch
  const pitch = new THREE.Mesh(
    new THREE.CircleGeometry(9.6, 24),
    new THREE.MeshStandardMaterial({ map: turfTex, color: 0xffffff, roughness: 0.85 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 1.03;
  pitch.receiveShadow = true;
  g.add(pitch);

  // 6 Elemental Pillars framing the Arena
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    if (Math.sin(angle) > 0.72) continue; // Keep south entrance wide open
    const px = Math.cos(angle) * 10.1;
    const pz = Math.sin(angle) * 10.1;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 7.6, 10), baseMat);
    pillar.position.set(px, 4.3, pz);
    pillar.castShadow = true;
    g.add(pillar);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), accentMat);
    gem.position.set(px, 8.8, pz);
    g.add(gem);
  }

  // Grand Archway ring overhead
  const arch = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.6, 10, 28), accentMat);
  arch.position.y = 8.4;
  arch.rotation.x = Math.PI / 2;
  g.add(arch);

  const banner = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 16), accentMat);
  banner.position.set(0, 9.6, -9.8);
  g.add(banner);

  return { group: g, banner };
}

export function buildSolisWorld(maxAnisotropy = 4): WorldBuildResult {
  const rand = seededRandom(42077);
  const group = new THREE.Group();
  const colliders: CircleCollider[] = [];
  const magmaMeshes: THREE.Mesh[] = [];
  const rotatingRings: THREE.Object3D[] = [];
  const beaconLights: THREE.Mesh[] = [];
  const lanternLights: THREE.Mesh[] = [];
  const fountainPositions: Array<{ x: number; z: number }> = [];
  const arenaBanners = new Map<string, THREE.Mesh>();

  const detailTex = createTerrainDetailTexture(maxAnisotropy);
  const cobbleTex = createCobbleTexture(maxAnisotropy);
  const waterTex = createWaterTexture(maxAnisotropy);
  const turfTex = createStadiumTurfTexture(maxAnisotropy);

  // ===== 1. CONTINUOUS MULTI-BIOME TERRAIN =====
  const size = WORLD_HALF_SIZE * 2 + 120;
  const segs = 128;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    // Weighted smooth blend across all regions
    let r = 0, g = 0, b = 0, wSum = 0;
    for (const reg of REGIONS) {
      const d = Math.hypot(x - reg.center.x, z - reg.center.z);
      const w = 1 / Math.pow(Math.max(12, d / (reg.radius * 0.65)), 3.2);
      cTmp.setHex(reg.groundColor);
      r += cTmp.r * w;
      g += cTmp.g * w;
      b += cTmp.b * w;
      wSum += w;
    }
    tmpColor.setRGB(r / wSum, g / wSum, b / wSum);

    // Natural elevation tint (rocky/snowy peaks along outer border)
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge > WORLD_HALF_SIZE - 28) {
      tmpColor.lerp(cTmp.setHex(0x52606d), Math.min(0.85, (edge - (WORLD_HALF_SIZE - 28)) / 40));
    }
    if (y > 8.5 && x < -40) {
      tmpColor.lerp(cTmp.setHex(0xf1f5f9), Math.min(0.85, (y - 8.5) / 6));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: detailTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // ===== 2. INTERCONNECTED COBBLESTONE ROAD NETWORK =====
  const roadPairs: Array<[number, number, number, number, number]> = [
    [0, 95, 0, -15, 7], // Meadowbrook -> Capital
    [0, -15, 0, -165, 8], // Capital -> Champion Stadium
    [0, 82, -110, 46, 5.5], // Meadowbrook -> Verdant Forest
    [0, 82, 110, 56, 5.5], // Meadowbrook -> Tidecrest Lagoon
    [-25, -15, -115, -68, 5.5], // Capital -> Frostpeak Ridge
    [25, -15, 115, -68, 5.5], // Capital -> Sunscar Dunes
    [-110, -78, -92, -155, 5], // Frostpeak -> Astral Sanctum
    [118, -80, 102, -155, 5], // Desert -> Cinderfall Caldera
    [-85, -165, 0, -165, 5], // Astral -> Stadium
    [95, -165, 0, -165, 5], // Caldera -> Stadium
  ];
  const roadMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    color: 0xd6cfc2,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const [x1, z1, x2, z2, width] of roadPairs) {
    const steps = 14;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const mx = (x1 + (x2 - x1) * ((t0 + t1) * 0.5));
      const mz = (z1 + (z2 - z1) * ((t0 + t1) * 0.5));
      const len = Math.hypot(x2 - x1, z2 - z1) / steps + 0.9;
      const ang = Math.atan2(x2 - x1, z2 - z1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, len), roadMat);
      seg.position.set(mx, groundHeightAt(mx, mz) + 0.06, mz);
      seg.rotation.y = ang;
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // ===== 3. TIDECREST LAGOON WATER & BOARDWALK =====
  const waterMesh = new THREE.Mesh(
    new THREE.CircleGeometry(52, 40),
    new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x38bdf8,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.84,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(120, -0.02, 55);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Wooden pier boardwalk across Tidecrest Lagoon
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(44, 0.35, 5.2), woodMat);
  boardwalk.position.set(108, 0.32, 52);
  boardwalk.castShadow = true;
  boardwalk.receiveShadow = true;
  group.add(boardwalk);

  // Tidecrest Lighthouse
  const lhX = 148, lhZ = 34;
  const lhBase = groundHeightAt(lhX, lhZ);
  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 3.3, 18, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
  );
  lhTower.position.set(lhX, lhBase + 9, lhZ);
  lhTower.castShadow = true;
  group.add(lhTower);
  const lhStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.9, 4.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );
  lhStripe.position.set(lhX, lhBase + 10, lhZ);
  group.add(lhStripe);
  const lhBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.2 })
  );
  lhBeacon.position.set(lhX, lhBase + 18.8, lhZ);
  group.add(lhBeacon);
  beaconLights.push(lhBeacon);
  colliders.push({ x: lhX, z: lhZ, r: 3.5 });

  // ===== 4. MEADOWBROOK STARTING VILLAGE =====
  const villageHouses = [
    { x: -16, z: 96, wall: 0xfef3c7, roof: 0xea580c, ry: 0.4, s: 1.05 }, // Player Home
    { x: -14, z: 74, wall: 0xe0f2fe, roof: 0x0284c7, ry: 0.25, s: 1.15 }, // Prof Lab
    { x: 18, z: 95, wall: 0xfce7f3, roof: 0xdb2777, ry: -0.5, s: 1.0 },
    { x: 20, z: 112, wall: 0xf1f5f9, roof: 0x16a34a, ry: -2.6, s: 0.96 },
  ];
  for (const h of villageHouses) {
    const house = buildCottage(h.wall, h.roof, h.s);
    house.position.set(h.x, groundHeightAt(h.x, h.z), h.z);
    house.rotation.y = h.ry;
    group.add(house);
    colliders.push({ x: h.x, z: h.z, r: 4.1 * h.s });
  }

  // ===== 5. SOLIS CAPITAL CITY =====
  const capPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 36.5, 0.25, 32),
    new THREE.MeshStandardMaterial({ map: cobbleTex, color: 0xe7e5e4, roughness: 0.8 })
  );
  capPlaza.position.set(0, groundHeightAt(0, -15) + 0.05, -15);
  capPlaza.receiveShadow = true;
  group.add(capPlaza);

  const capBuildings = [
    { x: -24, z: -4, w: 9, h: 12, d: 8, wall: 0xfef3c7, roof: 0xb45309 },
    { x: 24, z: -4, w: 10, h: 14, d: 8, wall: 0xe0f2fe, roof: 0x1d4ed8 },
    { x: -22, z: -38, w: 11, h: 16, d: 9, wall: 0xf8fafc, roof: 0x475569 },
    { x: 22, z: -38, w: 11, h: 15, d: 9, wall: 0xffe4e6, roof: 0xbe123c },
    { x: -46, z: -6, w: 8, h: 10, d: 8, wall: 0xf1f5f9, roof: 0x0f766e },
    { x: 46, z: -6, w: 8, h: 11, d: 8, wall: 0xfef9c3, roof: 0xca8a04 },
  ];
  for (const b of capBuildings) {
    const bldg = buildCapitalBuilding(b.w, b.h, b.d, b.wall, b.roof);
    bldg.position.set(b.x, groundHeightAt(b.x, b.z), b.z);
    group.add(bldg);
    colliders.push({ x: b.x, z: b.z, r: Math.max(b.w, b.d) * 0.56 });
  }

  // ===== 6. HEALING FOUNTAINS =====
  const fountainCoords = [
    { x: 9, z: 86 }, // Meadowbrook
    { x: -13, z: 8 }, // Capital
    { x: 93, z: 68 }, // Tidecrest
    { x: -95, z: -48 }, // Frostpeak
    { x: 0, z: -132 }, // Champion Stadium plaza
  ];
  for (const fc of fountainCoords) {
    const f = buildHealingFountain();
    f.position.set(fc.x, groundHeightAt(fc.x, fc.z), fc.z);
    group.add(f);
    colliders.push({ x: fc.x, z: fc.z, r: 3.4 });
    fountainPositions.push(fc);
  }

  // ===== 7. DESERT OBELISKS & VOLCANIC MAGMA =====
  const obeliskMat = new THREE.MeshStandardMaterial({ color: 0xc28a48, roughness: 0.78 });
  for (const [ox, oz, oh] of [
    [118, -68, 13],
    [146, -58, 10],
    [126, -98, 14],
  ]) {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, oh, 4), obeliskMat);
    ob.position.set(ox, groundHeightAt(ox, oz) + oh / 2, oz);
    ob.castShadow = true;
    group.add(ob);
    colliders.push({ x: ox, z: oz, r: 2.0 });
  }

  // Volcanic lava pools
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xea580c,
    emissiveIntensity: 1.35,
    roughness: 0.35,
  });
  for (const [lx, lz, lr] of [
    [94, -172, 9],
    [124, -158, 7.5],
    [108, -192, 10],
  ]) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(lr, 20), magmaMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, groundHeightAt(lx, lz) + 0.14, lz);
    group.add(pool);
    magmaMeshes.push(pool);
  }

  // Frostpeak glowing ice crystals
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.4,
  });
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 22 + rand() * 32;
    const ix = -125 + Math.cos(a) * rad;
    const iz = -75 + Math.sin(a) * rad;
    const h = 3.5 + rand() * 4.5;
    const cry = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), iceMat);
    cry.scale.set(0.85, h * 0.45, 0.85);
    cry.position.set(ix, groundHeightAt(ix, iz) + h * 0.32, iz);
    cry.castShadow = true;
    group.add(cry);
    colliders.push({ x: ix, z: iz, r: 1.3 });
  }

  // ===== 8. ASTRAL SANCTUM ANCIENT RUINS & LEGENDARY SHRINE =====
  const shrineX = -92, shrineZ = -170;
  const shrineY = groundHeightAt(shrineX, shrineZ);
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 10.5, 1.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 })
  );
  dais.position.set(shrineX, shrineY + 0.7, shrineZ);
  dais.receiveShadow = true;
  group.add(dais);

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.32, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.65 })
  );
  ring1.position.set(shrineX, shrineY + 5.8, shrineZ);
  group.add(ring1);
  rotatingRings.push(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(4.6, 0.24, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.7 })
  );
  ring2.position.set(shrineX, shrineY + 5.8, shrineZ);
  ring2.rotation.y = Math.PI / 2;
  group.add(ring2);
  rotatingRings.push(ring2);

  // ===== 9. EIGHT UNIQUE ELEMENTAL CHALLENGE ARENAS =====
  for (const arena of ARENAS) {
    const { group: pav, banner } = buildArenaPavilion(arena.color, turfTex);
    const ay = groundHeightAt(arena.position.x, arena.position.z);
    pav.position.set(arena.position.x, ay, arena.position.z);
    group.add(pav);
    arenaBanners.set(arena.id, banner);
    // Keep outer rim pillars collidable without blocking the south entrance
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      if (Math.sin(angle) > 0.72) continue;
      colliders.push({
        x: arena.position.x + Math.cos(angle) * 10.1,
        z: arena.position.z + Math.sin(angle) * 10.1,
        r: 1.0,
      });
    }
  }

  // ===== 10. SOLIS CROWN CHAMPION STADIUM =====
  const stX = 0, stZ = -165;
  const stY = groundHeightAt(stX, stZ);
  const stadiumGrp = new THREE.Group();
  stadiumGrp.position.set(stX, stY, stZ);

  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 26, 13, 28, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.14, side: THREE.DoubleSide })
  );
  outerWall.position.y = 6.5;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  stadiumGrp.add(outerWall);

  const goldRing = new THREE.Mesh(
    new THREE.TorusGeometry(24.2, 0.9, 10, 36),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.8 })
  );
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 13.0;
  stadiumGrp.add(goldRing);

  const stadiumTurf = new THREE.Mesh(
    new THREE.CircleGeometry(23.5, 32),
    new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.88 })
  );
  stadiumTurf.rotation.x = -Math.PI / 2;
  stadiumTurf.position.y = 0.2;
  stadiumTurf.receiveShadow = true;
  stadiumGrp.add(stadiumTurf);

  // Towering glowing beacon spires
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.6, 20, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 })
    );
    tower.position.set(Math.cos(a) * 24, 10, Math.sin(a) * 24);
    tower.castShadow = true;
    stadiumGrp.add(tower);

    const lightBall = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.1 })
    );
    lightBall.position.set(Math.cos(a) * 24, 20.5, Math.sin(a) * 24);
    stadiumGrp.add(lightBall);
    beaconLights.push(lightBall);
  }
  group.add(stadiumGrp);

  // ===== 11. ROAD LANTERNS (Nighttime Warmth!) =====
  const lanternCoords = [
    [-4, 88], [4, 88], [-4, 62], [4, 62],
    [-4, 24], [4, 24], [-10, -15], [10, -15],
    [-4, -60], [4, -60], [-4, -120], [4, -120],
  ];
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.55 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.9 });
  for (const [lx, lz] of lanternCoords) {
    const ly = groundHeightAt(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.4, 6), postMat);
    post.position.set(lx, ly + 2.2, lz);
    group.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), bulbMat);
    bulb.position.set(lx, ly + 4.5, lz);
    group.add(bulb);
    lanternLights.push(bulb);
  }

  // ===== 12. INSTANCED LAYERED TREES & BOULDERS =====
  const treePositions: Array<{ x: number; z: number; s: number; snow: boolean; desert: boolean; volc: boolean }> = [];

  const isClear = (x: number, z: number): boolean => {
    if (Math.abs(x) < 10 && z > -150 && z < 110) return false; // main N-S highway
    if (Math.hypot(x, z - 95) < 26) return false; // Meadowbrook square
    if (Math.hypot(x, z + 15) < 38) return false; // Capital square
    if (Math.hypot(x, z + 165) < 38) return false; // Stadium
    if (Math.hypot(x - 120, z - 55) < 34) return false; // Lagoon water center
    if (Math.hypot(x + 92, z + 170) < 18) return false; // Shrine center
    for (const a of ARENAS) {
      if (Math.hypot(x - a.position.x, z - a.position.z) < 18) return false;
    }
    return true;
  };

  for (let i = 0; i < 310; i++) {
    const x = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 18);
    const z = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 18);
    if (!isClear(x, z)) continue;
    const snow = x < -48 && z < -20 && z > -140;
    const desert = x > 55 && z < -18 && z > -130;
    const volc = x > 42 && z <= -125;
    if (desert && rand() > 0.25) continue;
    if (volc && rand() > 0.28) continue;
    treePositions.push({ x, z, s: 0.8 + rand() * 0.65, snow, desert, volc });
    colliders.push({ x, z, r: 1.05 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 3.2, 7);
  trunkGeo.translate(0, 1.6, 0);
  const canopyGeo = new THREE.ConeGeometry(2.5, 5.2, 7);
  canopyGeo.translate(0, 4.9, 0);
  const topCanopyGeo = new THREE.ConeGeometry(1.75, 3.8, 7);
  topCanopyGeo.translate(0, 7.6, 0);

  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
    treePositions.length
  );
  const canopies = new THREE.InstancedMesh(
    canopyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    treePositions.length
  );
  const topCanopies = new THREE.InstancedMesh(
    topCanopyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    treePositions.length
  );
  trunks.castShadow = true;
  canopies.castShadow = true;
  topCanopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const cLeaf = new THREE.Color();
  treePositions.forEach((tp, idx) => {
    const y = groundHeightAt(tp.x, tp.z);
    dummy.position.set(tp.x, y, tp.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopies.setMatrixAt(idx, dummy.matrix);
    topCanopies.setMatrixAt(idx, dummy.matrix);

    if (tp.snow) cLeaf.setHex(0xdbeafe);
    else if (tp.desert) cLeaf.setHex(0x65a30d);
    else if (tp.volc) cLeaf.setHex(0x57534e);
    else cLeaf.setHex(0x2f8545).offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
    canopies.setColorAt(idx, cLeaf);
    topCanopies.setColorAt(idx, tp.snow ? cLeaf.clone().lerp(new THREE.Color(0xffffff), 0.7) : cLeaf.clone().offsetHSL(0.01, 0.04, 0.06));
  });
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  topCanopies.computeBoundingSphere();
  group.add(trunks, canopies, topCanopies);

  // ===== 13. INSTANCED ANIMATED GRASS TUFTS =====
  const grassCount = 380;
  const grassGeo = new THREE.ConeGeometry(0.28, 0.95, 4);
  grassGeo.translate(0, 0.45, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const grassBaseMatrices: THREE.Matrix4[] = [];
  let gi = 0;
  for (let attempt = 0; attempt < 900 && gi < grassCount; attempt++) {
    const x = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 26);
    const z = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 26);
    if (x > 55 && z < -20 && z > -130) continue; // not desert
    if (x < -48 && z < -25 && z > -135) continue; // not snow
    if (Math.hypot(x - 120, z - 55) < 42) continue; // not lagoon water
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(0.85 + rand() * 0.6, 0.75 + rand() * 0.7, 0.85 + rand() * 0.6);
    dummy.updateMatrix();
    const matCopy = dummy.matrix.clone();
    grassMesh.setMatrixAt(gi, matCopy);
    grassBaseMatrices.push(matCopy);
    grassMesh.setColorAt(
      gi,
      new THREE.Color(0x52b748).offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.1)
    );
    gi += 1;
  }
  grassMesh.count = gi;
  grassMesh.computeBoundingSphere();
  grassMesh.frustumCulled = false;
  group.add(grassMesh);

  return {
    group,
    colliders,
    waterMesh,
    waterTexture: waterTex,
    magmaMeshes,
    rotatingRings,
    beaconLights,
    lanternLights,
    shrinePos: { x: shrineX, z: shrineZ },
    fountainPositions,
    stadiumGatePos: { x: 0, z: -138 },
    grassMesh,
    grassBaseMatrices,
    arenaBanners,
  };
}
