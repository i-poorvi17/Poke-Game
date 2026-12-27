import { CREATURE_MAP } from './creatures';
import { getTypeMultiplier } from './typeChart';
import { Move, OwnedCreature, RegionId } from './types';

let uidCounter = 1;

export function createCreatureInstance(
  speciesId: string,
  level: number,
  regionId: RegionId,
  shiny?: boolean
): OwnedCreature {
  const sp = CREATURE_MAP[speciesId];
  const lvlScale = 1 + (level - 1) * 0.14;
  const maxHp = Math.round(sp.baseStats.hp * lvlScale + 12 + level * 2.2);
  const attack = Math.round(sp.baseStats.attack * lvlScale * 0.9);
  const defense = Math.round(sp.baseStats.defense * lvlScale * 0.9);
  const speed = Math.round(sp.baseStats.speed * lvlScale * 0.9);
  return {
    uid: `crt_${Date.now()}_${uidCounter++}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId,
    level,
    xp: 0,
    xpToNext: xpForLevel(level),
    maxHp,
    hp: maxHp,
    attack,
    defense,
    speed,
    status: 'None',
    moves: sp.moves.map((m) => ({ ...m, currentPp: m.pp })),
    shiny: shiny ?? Math.random() < 0.03,
    caughtAtRegion: regionId,
    stageBuffAtk: 0,
    stageBuffDef: 0,
  };
}

export function xpForLevel(level: number): number {
  return Math.round(45 + level * level * 14);
}

export function calcDamage(
  attacker: OwnedCreature,
  defender: OwnedCreature,
  move: Move
): {
  damage: number;
  multiplier: number;
  isCrit: boolean;
  missed: boolean;
  statusApplied?: Move['statusEffect'];
} {
  if (move.category === 'Guard' || move.category === 'Boost') {
    return { damage: 0, multiplier: 1, isCrit: false, missed: false };
  }

  const accRoll = Math.random() * 100;
  if (accRoll > move.accuracy) {
    return { damage: 0, multiplier: 1, isCrit: false, missed: true };
  }

  const atkSp = CREATURE_MAP[attacker.speciesId];
  const defSp = CREATURE_MAP[defender.speciesId];
  const multiplier = getTypeMultiplier(move.type, defSp.type, defSp.secondaryType);
  const isCrit = Math.random() < 0.1;
  const stab = atkSp.type === move.type || atkSp.secondaryType === move.type ? 1.15 : 1.0;

  const atkStat = attacker.attack * (1 + attacker.stageBuffAtk * 0.25);
  const defStat = defender.defense * (1 + defender.stageBuffDef * 0.25);
  const base = ((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(12, defStat)) / 36 + 4;
  const variance = 0.88 + Math.random() * 0.22;
  const damage = Math.max(
    1,
    Math.round(base * stab * multiplier * (isCrit ? 1.45 : 1) * variance)
  );

  let statusApplied: Move['statusEffect'] | undefined;
  if (
    move.statusEffect &&
    move.statusChance &&
    defender.status === 'None' &&
    Math.random() < move.statusChance
  ) {
    statusApplied = move.statusEffect;
  }

  return { damage, multiplier, isCrit, missed: false, statusApplied };
}

export function calcCatchProbability(
  target: OwnedCreature,
  ballBonus: number
): number {
  const sp = CREATURE_MAP[target.speciesId];
  const hpFactor = 1 - (target.hp / Math.max(1, target.maxHp)) * 0.72;
  const statusBonus =
    target.status === 'Sleep' || target.status === 'Freeze'
      ? 1.5
      : target.status !== 'None'
        ? 1.25
        : 1.0;
  const prob = sp.catchRate * hpFactor * ballBonus * statusBonus * 1.15;
  return Math.max(0.08, Math.min(0.98, prob));
}

export function applyXpGain(
  creature: OwnedCreature,
  gainedXp: number
): { levelsGained: number; canEvolveTo?: string } {
  creature.xp += gainedXp;
  let levelsGained = 0;
  while (creature.xp >= creature.xpToNext && creature.level < 50) {
    creature.xp -= creature.xpToNext;
    creature.level += 1;
    levelsGained += 1;
    creature.xpToNext = xpForLevel(creature.level);
    const sp = CREATURE_MAP[creature.speciesId];
    const lvlScale = 1 + (creature.level - 1) * 0.14;
    const newMaxHp = Math.round(sp.baseStats.hp * lvlScale + 12 + creature.level * 2.2);
    const hpDiff = Math.max(2, newMaxHp - creature.maxHp);
    creature.maxHp = newMaxHp;
    creature.hp = Math.min(creature.maxHp, creature.hp + hpDiff);
    creature.attack = Math.round(sp.baseStats.attack * lvlScale * 0.9);
    creature.defense = Math.round(sp.baseStats.defense * lvlScale * 0.9);
    creature.speed = Math.round(sp.baseStats.speed * lvlScale * 0.9);
  }
  const sp = CREATURE_MAP[creature.speciesId];
  let canEvolveTo: string | undefined;
  if (sp.evolvesTo && sp.evolveLevel && creature.level >= sp.evolveLevel) {
    canEvolveTo = sp.evolvesTo;
  }
  return { levelsGained, canEvolveTo };
}

export function evolveCreature(creature: OwnedCreature, toSpeciesId: string): OwnedCreature {
  const newSp = CREATURE_MAP[toSpeciesId];
  const lvlScale = 1 + (creature.level - 1) * 0.14;
  const maxHp = Math.round(newSp.baseStats.hp * lvlScale + 14 + creature.level * 2.4);
  return {
    ...creature,
    speciesId: toSpeciesId,
    maxHp,
    hp: maxHp,
    attack: Math.round(newSp.baseStats.attack * lvlScale * 0.9),
    defense: Math.round(newSp.baseStats.defense * lvlScale * 0.9),
    speed: Math.round(newSp.baseStats.speed * lvlScale * 0.9),
    status: 'None',
    moves: newSp.moves.map((m) => ({ ...m, currentPp: m.pp })),
  };
}

export function healCreatureFull(c: OwnedCreature): void {
  c.hp = c.maxHp;
  c.status = 'None';
  c.stageBuffAtk = 0;
  c.stageBuffDef = 0;
  for (const m of c.moves) {
    m.currentPp = m.pp;
  }
}
