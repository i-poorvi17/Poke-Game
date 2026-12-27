import * as THREE from 'three';
import { getContactShadowTexture } from './textures';
import { CreatureSpecies } from './types';

export interface CreatureRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail?: THREE.Object3D;
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  accent?: THREE.Object3D;
  limbs: THREE.Object3D[];
  baseY: number;
  hover: boolean;
  phase: number;
}

function makeMat(
  color: number,
  roughness = 0.62,
  metalness = 0.08,
  emissive?: number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

function addEyes(
  head: THREE.Group,
  xOff: number,
  yOff: number,
  zOff: number,
  radius: number,
  eyeColor: number
): void {
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.05 });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    roughness: 0.15,
    metalness: 0.1,
    emissive: eyeColor,
    emissiveIntensity: 0.18,
  });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), scleraMat);
    eye.position.set(side * xOff, yOff, zOff);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.58, 8, 8), pupilMat);
    pupil.position.set(0, 0, radius * 0.52);
    eye.add(pupil);
    head.add(eye);
  }
}

export function buildCreatureRig(
  species: CreatureSpecies,
  overrideScale?: number,
  shiny = false
): CreatureRig {
  const v = species.visuals;
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const limbs: THREE.Object3D[] = [];
  let tail: THREE.Object3D | undefined;
  let wingL: THREE.Object3D | undefined;
  let wingR: THREE.Object3D | undefined;
  let accent: THREE.Object3D | undefined;

  const pColor = new THREE.Color(v.primaryColor);
  const sColor = new THREE.Color(v.secondaryColor);
  const aColor = new THREE.Color(v.accentColor);
  if (shiny) {
    pColor.offsetHSL(0.32, 0.12, 0.06);
    aColor.offsetHSL(0.18, 0.1, 0.1);
  }

  const rough = v.roughness ?? 0.6;
  const metal = v.metalness ?? 0.08;
  const matPrimary = makeMat(pColor.getHex(), rough, metal);
  const matSecondary = makeMat(sColor.getHex(), Math.min(0.95, rough + 0.22), Math.max(0.02, metal - 0.05));
  const matAccent = makeMat(
    aColor.getHex(),
    v.emissiveAccent ? 0.28 : 0.42,
    v.emissiveAccent ? 0.3 : 0.22,
    v.emissiveAccent ? aColor.getHex() : 0x000000,
    v.emissiveAccent ? 0.55 : 0
  );

  // Soft contact shadow decal grounded at y = 0.03
  const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const arch = v.archetype;
  let baseY = 0;

  if (arch === 'fox' || arch === 'wolf' || arch === 'lynx') {
    baseY = 0.58;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 6, 12), matPrimary);
    torso.rotation.x = Math.PI / 2;
    torso.castShadow = true;
    body.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), matSecondary);
    chest.position.set(0, -0.02, 0.32);
    chest.scale.set(0.95, 1.05, 0.85);
    body.add(chest);

    head.position.set(0, 0.34, 0.52);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 12), matPrimary);
    skull.scale.set(1.06, 0.94, 1.04);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 8), matSecondary);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.07, 0.3);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), makeMat(0x0f172a, 0.25, 0.1));
    nose.position.set(0, -0.05, 0.48);
    head.add(nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(arch === 'lynx' ? 0.11 : 0.12, arch === 'wolf' ? 0.36 : 0.42, 6),
        matPrimary
      );
      ear.position.set(side * 0.2, 0.3, -0.02);
      ear.rotation.z = side * -0.25;
      ear.castShadow = true;
      head.add(ear);

      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 6), matAccent);
      earTip.position.set(0, 0.18, 0);
      ear.add(earTip);
    }
    addEyes(head, 0.14, 0.05, 0.25, 0.065, v.eyeColor);
    body.add(head);

    // 4 articulated legs
    const legPos = [
      [-0.2, -0.26, 0.28],
      [0.2, -0.26, 0.28],
      [-0.2, -0.26, -0.28],
      [0.2, -0.26, -0.28],
    ];
    for (const [lx, ly, lz] of legPos) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.48, 8), matPrimary);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), matSecondary);
      paw.position.y = -0.22;
      leg.add(paw);
      body.add(leg);
      limbs.push(leg);
    }

    // Lush stylized tail
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, 0.12, -0.48);
    const tailCore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, arch === 'fox' ? 0.56 : 0.42, 6, 10),
      matPrimary
    );
    tailCore.rotation.x = -0.9;
    tailCore.position.set(0, 0.18, -0.26);
    tailCore.castShadow = true;
    tailGrp.add(tailCore);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 8), matAccent);
    tailTip.rotation.x = -0.9;
    tailTip.position.set(0, 0.42, -0.52);
    tailGrp.add(tailTip);
    body.add(tailGrp);
    tail = tailGrp;

    if (species.stage === 3) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 24), matAccent);
      halo.position.set(0, 0.55, -0.15);
      body.add(halo);
      accent = halo;
    }
  } else if (arch === 'turtle') {
    baseY = 0.48;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), matPrimary);
    shell.scale.set(1.05, 0.85, 1.2);
    shell.position.y = -0.02;
    shell.castShadow = true;
    body.add(shell);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 8, 18), matAccent);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.04, 1.18, 1);
    body.add(rim);

    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.45, 0.18, 12), matSecondary);
    belly.position.y = -0.09;
    body.add(belly);

    // Shell crest detail
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matAccent);
    crest.position.set(0, 0.48, 0);
    body.add(crest);
    accent = crest;

    head.position.set(0, 0.12, 0.68);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), matPrimary);
    skull.scale.set(1.0, 0.88, 1.15);
    skull.castShadow = true;
    head.add(skull);
    addEyes(head, 0.15, 0.06, 0.2, 0.06, v.eyeColor);
    body.add(head);

    const legPos = [
      [-0.42, -0.22, 0.34],
      [0.42, -0.22, 0.34],
      [-0.4, -0.22, -0.34],
      [0.4, -0.22, -0.34],
    ];
    for (const [lx, ly, lz] of legPos) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 8), matSecondary);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);
    }
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), matPrimary);
    t.rotation.x = -Math.PI / 2;
    t.position.set(0, -0.05, -0.72);
    body.add(t);
    tail = t;
  } else if (arch === 'stag') {
    baseY = 0.72;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 6, 12), matPrimary);
    torso.rotation.x = Math.PI / 2;
    torso.castShadow = true;
    body.add(torso);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.5, 8), matSecondary);
    neck.position.set(0, 0.28, 0.38);
    neck.rotation.x = 0.35;
    body.add(neck);

    head.position.set(0, 0.58, 0.55);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), matPrimary);
    skull.scale.set(0.95, 0.9, 1.25);
    skull.castShadow = true;
    head.add(skull);
    addEyes(head, 0.14, 0.04, 0.2, 0.058, v.eyeColor);

    // Branching antlers with blossoms
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.55, 6), matSecondary);
      horn.position.set(side * 0.18, 0.34, -0.04);
      horn.rotation.z = side * -0.45;
      head.add(horn);

      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.32, 6), matSecondary);
      branch.position.set(side * 0.12, 0.12, 0);
      branch.rotation.z = side * 0.8;
      horn.add(branch);

      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), matAccent);
      bloom.position.set(0, 0.29, 0);
      horn.add(bloom);
    }
    body.add(head);

    const legPos = [
      [-0.18, -0.36, 0.32],
      [0.18, -0.36, 0.32],
      [-0.18, -0.36, -0.32],
      [0.18, -0.36, -0.32],
    ];
    for (const [lx, ly, lz] of legPos) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.65, 8), matSecondary);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);
    }
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), matAccent);
    t.position.set(0, 0.1, -0.56);
    body.add(t);
    tail = t;
  } else if (arch === 'bird' || arch === 'owl' || arch === 'phoenix' || arch === 'moth' || arch === 'sprite') {
    baseY = v.hover ? 1.05 : 0.72;
    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(arch === 'owl' ? 0.38 : 0.32, 12, 12),
      matPrimary
    );
    torso.scale.set(1, arch === 'phoenix' ? 1.3 : 1.15, 0.92);
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), matSecondary);
    belly.position.set(0, -0.05, 0.16);
    body.add(belly);

    head.position.set(0, arch === 'owl' ? 0.38 : 0.36, 0.16);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(arch === 'owl' ? 0.28 : 0.24, 12, 10), matPrimary);
    skull.castShadow = true;
    head.add(skull);

    if (arch === 'bird' || arch === 'owl' || arch === 'phoenix') {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), matAccent);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.02, 0.28);
      head.add(beak);
    }
    if (arch === 'phoenix') {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), matAccent);
      crown.position.set(0, 0.32, -0.05);
      crown.rotation.x = -0.35;
      head.add(crown);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 24), matAccent);
      halo.position.set(0, 0.12, -0.25);
      body.add(halo);
      accent = halo;
    }
    addEyes(head, 0.12, 0.05, 0.2, 0.06, v.eyeColor);
    body.add(head);

    // Expressive articulated wings
    const span = arch === 'phoenix' ? 1.15 : arch === 'moth' ? 0.92 : 0.72;
    const wGeo = new THREE.BoxGeometry(span, 0.07, arch === 'moth' ? 0.68 : 0.42);
    wGeo.translate(span / 2, 0, 0);
    const wlGrp = new THREE.Group();
    wlGrp.position.set(-0.24, 0.1, 0);
    const wlMesh = new THREE.Mesh(wGeo, matPrimary);
    wlMesh.rotation.y = Math.PI;
    wlMesh.castShadow = true;
    const wlTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), matAccent);
    wlTip.position.set(-span + 0.08, 0, -0.08);
    wlTip.scale.set(1.3, 0.4, 1.3);
    wlGrp.add(wlMesh, wlTip);
    body.add(wlGrp);
    wingL = wlGrp;

    const wrGrp = new THREE.Group();
    wrGrp.position.set(0.24, 0.1, 0);
    const wrMesh = new THREE.Mesh(wGeo, matPrimary);
    wrMesh.castShadow = true;
    const wrTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), matAccent);
    wrTip.position.set(span - 0.08, 0, -0.08);
    wrTip.scale.set(1.3, 0.4, 1.3);
    wrGrp.add(wrMesh, wrTip);
    body.add(wrGrp);
    wingR = wrGrp;

    // Flowing tail plume
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, -0.1, -0.28);
    const tPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, arch === 'phoenix' ? 0.95 : 0.52, 6),
      matAccent
    );
    tPlume.rotation.x = -1.25;
    tPlume.position.set(0, -0.1, -0.3);
    tailGrp.add(tPlume);
    body.add(tailGrp);
    tail = tailGrp;
  } else if (arch === 'drake') {
    baseY = 0.78;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.65, 8, 12), matPrimary);
    torso.rotation.x = 0.55;
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), matSecondary);
    belly.position.set(0, -0.04, 0.25);
    belly.scale.set(0.85, 1.2, 0.65);
    body.add(belly);

    head.position.set(0, 0.56, 0.44);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.52), matPrimary);
    skull.castShadow = true;
    head.add(skull);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 6), matAccent);
      horn.position.set(side * 0.16, 0.28, -0.12);
      horn.rotation.x = -0.5;
      horn.rotation.z = side * -0.25;
      head.add(horn);
    }
    addEyes(head, 0.16, 0.06, 0.26, 0.06, v.eyeColor);
    body.add(head);

    // Bat-style drake wings
    const wGeo = new THREE.ConeGeometry(0.55, 1.0, 4);
    wGeo.rotateZ(-Math.PI / 2);
    wGeo.scale(1, 0.16, 1.1);
    const wlGrp = new THREE.Group();
    wlGrp.position.set(-0.28, 0.26, -0.05);
    const wl = new THREE.Mesh(wGeo, matSecondary);
    wl.position.x = -0.45;
    wl.rotation.y = Math.PI;
    wl.castShadow = true;
    wlGrp.add(wl);
    body.add(wlGrp);
    wingL = wlGrp;

    const wrGrp = new THREE.Group();
    wrGrp.position.set(0.28, 0.26, -0.05);
    const wr = new THREE.Mesh(wGeo, matSecondary);
    wr.position.x = 0.45;
    wr.castShadow = true;
    wrGrp.add(wr);
    body.add(wrGrp);
    wingR = wrGrp;

    // Legs
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.52, 8), matPrimary);
      leg.position.set(side * 0.28, -0.42, -0.04);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);
    }
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, -0.25, -0.4);
    const tCore = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8), matPrimary);
    tCore.rotation.x = -1.35;
    tCore.position.set(0, -0.04, -0.35);
    tailGrp.add(tCore);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matAccent);
    flame.position.set(0, 0.14, -0.82);
    tailGrp.add(flame);
    body.add(tailGrp);
    tail = tailGrp;
    accent = flame;
  } else if (arch === 'golem' || arch === 'titan') {
    baseY = arch === 'titan' ? 1.15 : 0.95;
    const chest = new THREE.Mesh(
      new THREE.DodecahedronGeometry(arch === 'titan' ? 0.62 : 0.54, 0),
      matPrimary
    );
    chest.scale.set(1.15, 1.0, 0.85);
    chest.castShadow = true;
    body.add(chest);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matAccent);
    core.position.set(0, 0.04, 0.42);
    body.add(core);
    accent = core;

    head.position.set(0, 0.66, 0.1);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.42), matSecondary);
    skull.castShadow = true;
    head.add(skull);
    addEyes(head, 0.13, 0.03, 0.22, 0.06, v.eyeColor);
    body.add(head);

    // Floating orbiting monolith ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.065, 6, 18), matAccent);
    ring.rotation.x = 0.7;
    body.add(ring);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.8, 0.28), matPrimary);
      arm.position.set(side * 0.72, 0.0, 0.08);
      arm.castShadow = true;
      body.add(arm);
      limbs.push(arm);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.32), matSecondary);
      leg.position.set(side * 0.32, -0.62, 0);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);
    }
  } else if (arch === 'crystal') {
    baseY = 1.05;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), matPrimary);
    core.scale.set(0.9, 1.35, 0.9);
    core.castShadow = true;
    body.add(core);
    head.position.set(0, 0.1, 0.25);
    addEyes(head, 0.14, 0.04, 0.2, 0.055, v.eyeColor);
    body.add(head);

    const orbit = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), i % 2 === 0 ? matAccent : matSecondary);
      const a = (i / 4) * Math.PI * 2;
      shard.position.set(Math.cos(a) * 0.72, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.72);
      shard.scale.set(0.7, 1.4, 0.7);
      orbit.add(shard);
    }
    body.add(orbit);
    accent = orbit;
  } else if (arch === 'beetle' || arch === 'crab') {
    baseY = 0.48;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), matPrimary);
    shell.scale.set(arch === 'crab' ? 1.25 : 0.95, 0.75, arch === 'crab' ? 0.9 : 1.22);
    shell.castShadow = true;
    body.add(shell);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.56), matSecondary);
    plate.position.y = 0.24;
    body.add(plate);

    head.position.set(0, 0.06, arch === 'crab' ? 0.4 : 0.52);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 6), matAccent);
    horn.rotation.x = 0.85;
    horn.position.set(0, 0.16, 0.18);
    head.add(horn);
    addEyes(head, 0.16, 0.08, 0.1, 0.06, v.eyeColor);
    body.add(head);

    for (const side of [-1, 1]) {
      const pincer = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.42), matAccent);
      pincer.position.set(side * 0.52, -0.04, 0.36);
      pincer.rotation.y = side * -0.35;
      pincer.castShadow = true;
      body.add(pincer);
      limbs.push(pincer);
      for (const lz of [-0.22, 0.06, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.42, 6), matSecondary);
        leg.position.set(side * 0.46, -0.22, lz);
        leg.rotation.z = side * 0.55;
        body.add(leg);
        limbs.push(leg);
      }
    }
  } else if (arch === 'whale') {
    baseY = 1.05;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.82, 8, 12), matPrimary);
    torso.rotation.x = Math.PI / 2;
    torso.castShadow = true;
    body.add(torso);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), matSecondary);
    belly.position.set(0, -0.18, 0.08);
    belly.scale.set(0.95, 0.65, 1.45);
    body.add(belly);

    head.position.set(0, 0.06, 0.64);
    addEyes(head, 0.36, 0.05, 0.0, 0.065, v.eyeColor);
    body.add(head);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.28), matAccent);
      fin.position.set(side * 0.58, -0.1, 0.14);
      fin.rotation.z = side * -0.28;
      body.add(fin);
      if (side === -1) wingL = fin;
      else wingR = fin;
    }
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, 0.05, -0.78);
    const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.32), matAccent);
    fluke.position.z = -0.15;
    tailGrp.add(fluke);
    body.add(tailGrp);
    tail = tailGrp;
  } else {
    // serpent
    baseY = 0.45;
    const segs = 5;
    for (let i = 0; i < segs; i++) {
      const r = 0.28 - i * 0.032;
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), i % 2 === 0 ? matPrimary : matSecondary);
      seg.position.set(Math.sin(i * 0.7) * 0.22, i === 0 ? 0.35 : Math.max(0, 0.12 - i * 0.03), 0.35 - i * 0.32);
      seg.castShadow = true;
      body.add(seg);
      if (i === segs - 1) tail = seg;
    }
    head.position.set(0, 0.48, 0.52);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.42), matPrimary);
    skull.castShadow = true;
    head.add(skull);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 5), matAccent);
    crest.position.set(0, 0.24, -0.06);
    head.add(crest);
    addEyes(head, 0.15, 0.04, 0.18, 0.058, v.eyeColor);
    body.add(head);
  }

  // Shiny golden orbit ring
  if (shiny) {
    const sRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.03, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    sRing.rotation.x = Math.PI / 2;
    sRing.position.y = 0.14;
    root.add(sRing);
  }

  body.position.y = baseY;
  root.add(body);

  const finalScale = overrideScale ?? v.scale;
  root.scale.setScalar(finalScale);

  return {
    root,
    body,
    head,
    tail,
    wingL,
    wingR,
    accent,
    limbs,
    baseY,
    hover: Boolean(v.hover),
    phase: Math.random() * Math.PI * 2,
  };
}

export function animateCreatureRig(
  rig: CreatureRig,
  t: number,
  speedNorm = 0,
  attackBounce = 0
): void {
  const p = rig.phase;
  const bobAmp = rig.hover ? 0.18 : 0.045 + speedNorm * 0.06;
  const bobFreq = rig.hover ? 3.2 : 2.8 + speedNorm * 6.5;
  rig.body.position.y = rig.baseY + Math.sin(t * bobFreq + p) * bobAmp + attackBounce * 0.28;
  rig.body.rotation.x = attackBounce * 0.26;
  rig.head.rotation.y = Math.sin(t * 1.4 + p) * 0.12;

  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(t * (3.5 + speedNorm * 6) + p) * 0.35;
  }
  if (rig.wingL && rig.wingR) {
    const flap = Math.sin(t * 8.5 + p) * 0.42;
    rig.wingL.rotation.z = flap;
    rig.wingR.rotation.z = -flap;
  }
  if (rig.accent) {
    rig.accent.rotation.y = t * 1.5 + p;
    rig.accent.rotation.z = Math.sin(t * 1.2 + p) * 0.25;
  }
  rig.limbs.forEach((limb, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    limb.rotation.x = Math.sin(t * 9 + p) * 0.48 * speedNorm * dir;
  });
}
