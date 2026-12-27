import * as THREE from 'three';
import { getContactShadowTexture } from './textures';
import { NPCDef, PlayerCustomization } from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
}

function buildHumanRig(opts: {
  skin: number | string;
  hair: number | string;
  outfit: number | string;
  accent: number | string;
  hat?: boolean;
  hairStyle?: 'short' | 'spiky' | 'long';
  backpack?: boolean;
  cape?: boolean;
}): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.65, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 0.55, metalness: 0.08 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: opts.outfit, roughness: 0.52, metalness: 0.06 });
  const accentMat = new THREE.MeshStandardMaterial({ color: opts.accent, roughness: 0.42, metalness: 0.16 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.04 });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Legs (articulated at hip)
  const legL = new THREE.Group();
  legL.position.set(-0.15, 0.72, 0);
  const legR = new THREE.Group();
  legR.position.set(0.15, 0.72, 0);

  for (const lg of [legL, legR]) {
    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.56, 8), darkMat);
    pant.position.y = -0.28;
    pant.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.3), accentMat);
    shoe.position.set(0, -0.62, 0.06);
    shoe.castShadow = true;
    lg.add(pant, shoe);
    body.add(lg);
  }

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.3), outfitMat);
  torso.position.y = 1.04;
  torso.castShadow = true;
  body.add(torso);

  // Scarf / collar accent
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 8, 16), accentMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.36;
  body.add(scarf);

  // Optional backpack (Trainer)
  if (opts.backpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.24), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 }));
    pack.position.set(0, 1.08, -0.26);
    pack.castShadow = true;
    const strapBadge = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.3 }));
    strapBadge.position.set(0, 0.05, -0.14);
    pack.add(strapBadge);
    body.add(pack);
  }

  // Optional leader / champion cape
  if (opts.cape) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.06), accentMat);
    cape.position.set(0, 0.92, -0.2);
    cape.rotation.x = 0.16;
    cape.castShadow = true;
    body.add(cape);
  }

  // Arms
  const armL = new THREE.Group();
  armL.position.set(-0.34, 1.3, 0);
  const armR = new THREE.Group();
  armR.position.set(0.34, 1.3, 0);
  for (const ag of [armL, armR]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 8), outfitMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
    hand.position.y = -0.5;
    ag.add(sleeve, hand);
    body.add(ag);
  }

  // Head
  head.position.set(0, 1.62, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    eye.position.set(side * 0.1, 0.02, 0.24);
    head.add(eye);
  }

  // Hair styles
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.position.y = 0.03;
  head.add(hairCap);
  if (opts.hairStyle === 'spiky') {
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), hairMat);
      spike.position.set(i * 0.13, 0.26, -0.08);
      spike.rotation.x = -0.5;
      spike.rotation.z = i * -0.3;
      head.add(spike);
    }
  } else if (opts.hairStyle === 'long') {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.16), hairMat);
    backHair.position.set(0, -0.14, -0.2);
    head.add(backHair);
  }

  // Optional trainer cap
  if (opts.hat) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), accentMat);
    cap.position.y = 0.06;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9), accentMat);
    brim.position.set(0, 0.08, 0.18);
    brim.rotation.y = 0;
    head.add(cap, brim);
  }

  body.add(head);
  root.add(body);

  return { root, body, head, armL, armR, legL, legR };
}

export function buildPlayerRig(custom: PlayerCustomization): CharacterRig {
  return buildHumanRig({
    skin: custom.skinTone,
    hair: custom.hairColor,
    outfit: custom.outfitColor,
    accent: custom.accentColor,
    hat: custom.hat,
    hairStyle: custom.hairStyle,
    backpack: true,
    cape: false,
  });
}

export function buildNPCRig(npc: NPCDef): CharacterRig {
  return buildHumanRig({
    skin: npc.skinColor,
    hair: npc.hairColor,
    outfit: npc.outfitColor,
    accent: npc.accentColor,
    hat: npc.role === 'merchant' || npc.role === 'villain',
    hairStyle: npc.role === 'leader' || npc.role === 'champion' ? 'spiky' : npc.role === 'healer' || npc.role === 'rival' ? 'long' : 'short',
    backpack: npc.role === 'rival',
    cape: npc.role === 'leader' || npc.role === 'champion' || npc.role === 'villain',
  });
}

export function animateCharacterRig(
  rig: CharacterRig,
  t: number,
  speedRatio: number,
  isAirborne = false
): void {
  if (isAirborne) {
    rig.legL.rotation.x = 0.45;
    rig.legR.rotation.x = -0.35;
    rig.armL.rotation.x = -0.55;
    rig.armR.rotation.x = -0.55;
    rig.body.position.y = 0;
    return;
  }

  if (speedRatio > 0.06) {
    const freq = 9 + speedRatio * 5;
    const swing = Math.sin(t * freq) * 0.72 * Math.min(1, speedRatio);
    rig.legL.rotation.x = swing;
    rig.legR.rotation.x = -swing;
    rig.armL.rotation.x = -swing * 0.85;
    rig.armR.rotation.x = swing * 0.85;
    rig.body.position.y = Math.abs(Math.sin(t * freq)) * 0.09 * Math.min(1, speedRatio);
  } else {
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
    rig.armL.rotation.x = Math.sin(t * 2.2) * 0.05;
    rig.armR.rotation.x = -Math.sin(t * 2.2) * 0.05;
    rig.body.position.y = Math.sin(t * 2.4) * 0.025;
  }
}
