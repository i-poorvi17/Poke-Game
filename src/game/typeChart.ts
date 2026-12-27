import { ElementType } from './types';

export const ELEMENT_TYPES: ElementType[] = [
  'Fire',
  'Water',
  'Grass',
  'Electric',
  'Earth',
  'Ice',
  'Wind',
  'Dark',
  'Light',
  'Psychic',
];

export const ELEMENT_META: Record<
  ElementType,
  { color: string; hex: number; bg: string; border: string; icon: string }
> = {
  Fire: { color: '#fb923c', hex: 0xf97316, bg: 'rgba(249, 115, 22, 0.18)', border: 'rgba(251, 146, 60, 0.5)', icon: 'Flame' },
  Water: { color: '#38bdf8', hex: 0x0ea5e9, bg: 'rgba(14, 165, 233, 0.18)', border: 'rgba(56, 189, 248, 0.5)', icon: 'Droplets' },
  Grass: { color: '#4ade80', hex: 0x22c55e, bg: 'rgba(34, 197, 94, 0.18)', border: 'rgba(74, 222, 128, 0.5)', icon: 'Leaf' },
  Electric: { color: '#facc15', hex: 0xeab308, bg: 'rgba(234, 179, 8, 0.18)', border: 'rgba(250, 204, 21, 0.5)', icon: 'Zap' },
  Earth: { color: '#d97706', hex: 0xb45309, bg: 'rgba(180, 83, 9, 0.22)', border: 'rgba(217, 119, 6, 0.55)', icon: 'Mountain' },
  Ice: { color: '#67e8f9', hex: 0x06b6d4, bg: 'rgba(6, 182, 212, 0.18)', border: 'rgba(103, 232, 249, 0.5)', icon: 'Snowflake' },
  Wind: { color: '#a5b4fc', hex: 0x818cf8, bg: 'rgba(129, 140, 248, 0.18)', border: 'rgba(165, 180, 252, 0.5)', icon: 'Wind' },
  Dark: { color: '#c084fc', hex: 0x9333ea, bg: 'rgba(147, 51, 234, 0.2)', border: 'rgba(192, 132, 252, 0.5)', icon: 'Moon' },
  Light: { color: '#fde047', hex: 0xfde047, bg: 'rgba(253, 224, 71, 0.18)', border: 'rgba(253, 224, 71, 0.55)', icon: 'Sun' },
  Psychic: { color: '#f472b6', hex: 0xec4899, bg: 'rgba(236, 72, 153, 0.18)', border: 'rgba(244, 114, 182, 0.5)', icon: 'Sparkles' },
};

// Effectiveness chart: attacking type -> defending type -> multiplier
const STRONG_AGAINST: Record<ElementType, ElementType[]> = {
  Fire: ['Grass', 'Ice', 'Wind'],
  Water: ['Fire', 'Earth'],
  Grass: ['Water', 'Earth'],
  Electric: ['Water', 'Wind'],
  Earth: ['Fire', 'Electric', 'Ice'],
  Ice: ['Grass', 'Wind', 'Earth'],
  Wind: ['Grass', 'Psychic'],
  Dark: ['Psychic', 'Light'],
  Light: ['Dark', 'Psychic'],
  Psychic: ['Wind', 'Dark', 'Earth'],
};

const WEAK_AGAINST: Record<ElementType, ElementType[]> = {
  Fire: ['Water', 'Earth', 'Fire'],
  Water: ['Grass', 'Electric', 'Water'],
  Grass: ['Fire', 'Ice', 'Wind', 'Grass'],
  Electric: ['Earth', 'Grass', 'Electric'],
  Earth: ['Water', 'Grass', 'Ice'],
  Ice: ['Fire', 'Earth', 'Ice'],
  Wind: ['Electric', 'Ice'],
  Dark: ['Light', 'Dark'],
  Light: ['Light', 'Earth'],
  Psychic: ['Dark', 'Psychic'],
};

export function getTypeMultiplier(
  moveType: ElementType,
  targetPrimary: ElementType,
  targetSecondary?: ElementType
): number {
  let mult = 1;
  const apply = (def: ElementType) => {
    if (STRONG_AGAINST[moveType]?.includes(def)) mult *= 1.55;
    else if (WEAK_AGAINST[moveType]?.includes(def)) mult *= 0.65;
  };
  apply(targetPrimary);
  if (targetSecondary && targetSecondary !== targetPrimary) {
    apply(targetSecondary);
  }
  return mult;
}
