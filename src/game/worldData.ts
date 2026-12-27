import {
  ArenaDef,
  InventoryItemDef,
  ItemId,
  NPCDef,
  QuestDef,
  RegionDef,
  RegionId,
} from './types';

export const WORLD_HALF_SIZE = 245;

export const REGIONS: RegionDef[] = [
  {
    id: 'meadowbrook',
    name: 'Meadowbrook Village',
    subtitle: 'Quiet Starting Village',
    center: { x: 0, z: 95 },
    radius: 62,
    groundColor: 0x6ab04c,
    accentColor: 0xf59e0b,
    fogColor: 0xbfdcf7,
    defaultWeather: 'Clear',
    levelRange: [2, 6],
    hasHealer: true,
    hasShop: true,
    fastTravelPoint: { x: 0, z: 88 },
  },
  {
    id: 'verdant_forest',
    name: 'Verdant Canopy',
    subtitle: 'Ancient Woodland',
    center: { x: -115, z: 45 },
    radius: 68,
    groundColor: 0x3b7a3d,
    accentColor: 0x22c55e,
    fogColor: 0xaed4b8,
    defaultWeather: 'Fog',
    levelRange: [5, 11],
    arenaId: 'arena_grass',
    fastTravelPoint: { x: -95, z: 50 },
  },
  {
    id: 'tidecrest_lagoon',
    name: 'Tidecrest Lagoon',
    subtitle: 'The Water Kingdom',
    center: { x: 120, z: 55 },
    radius: 68,
    groundColor: 0x4aa8b8,
    accentColor: 0x0ea5e9,
    fogColor: 0x99d6ea,
    defaultWeather: 'Rain',
    levelRange: [8, 15],
    arenaId: 'arena_water',
    hasHealer: true,
    fastTravelPoint: { x: 96, z: 58 },
  },
  {
    id: 'solis_capital',
    name: 'Solis Capital',
    subtitle: 'Grand Harbor Metropolis',
    center: { x: 0, z: -15 },
    radius: 66,
    groundColor: 0xbcb3a3,
    accentColor: 0xfbbf24,
    fogColor: 0xc5daf0,
    defaultWeather: 'Clear',
    levelRange: [12, 18],
    arenaId: 'arena_electric',
    hasHealer: true,
    hasShop: true,
    fastTravelPoint: { x: 0, z: 12 },
  },
  {
    id: 'sunscar_dunes',
    name: 'Sunscar Dunes',
    subtitle: 'Golden Desert Expanse',
    center: { x: 128, z: -72 },
    radius: 66,
    groundColor: 0xdba963,
    accentColor: 0xd97706,
    fogColor: 0xeed4a8,
    defaultWeather: 'Heatwave',
    levelRange: [15, 22],
    arenaId: 'arena_earth',
    fastTravelPoint: { x: 105, z: -55 },
  },
  {
    id: 'frostpeak_ridge',
    name: 'Frostpeak Ridge',
    subtitle: 'Glacial Snow Mountains',
    center: { x: -125, z: -75 },
    radius: 68,
    groundColor: 0xddeaf4,
    accentColor: 0x06b6d4,
    fogColor: 0xc8deee,
    defaultWeather: 'Snow',
    levelRange: [17, 25],
    arenaId: 'arena_ice',
    hasHealer: true,
    fastTravelPoint: { x: -102, z: -58 },
  },
  {
    id: 'cinderfall_caldera',
    name: 'Cinderfall Caldera',
    subtitle: 'Volcanic Basalt Frontier',
    center: { x: 105, z: -168 },
    radius: 58,
    groundColor: 0x4b3f3d,
    accentColor: 0xf97316,
    fogColor: 0x8b6a5d,
    defaultWeather: 'Heatwave',
    levelRange: [21, 29],
    arenaId: 'arena_fire',
    fastTravelPoint: { x: 88, z: -148 },
  },
  {
    id: 'astral_sanctum',
    name: 'Astral Sanctum',
    subtitle: 'Ruins of the First Kings',
    center: { x: -92, z: -170 },
    radius: 60,
    groundColor: 0x5c5b78,
    accentColor: 0xc084fc,
    fogColor: 0x7b78a1,
    defaultWeather: 'Fog',
    levelRange: [23, 31],
    arenaId: 'arena_psychic',
    fastTravelPoint: { x: -72, z: -148 },
  },
  {
    id: 'champion_stadium',
    name: 'Solis Crown Stadium',
    subtitle: 'Championship Coliseum',
    center: { x: 0, z: -165 },
    radius: 50,
    groundColor: 0x7c8f78,
    accentColor: 0xfde047,
    fogColor: 0xc0d5eb,
    defaultWeather: 'Clear',
    levelRange: [28, 35],
    hasHealer: true,
    fastTravelPoint: { x: 0, z: -128 },
  },
];

export const REGION_MAP: Record<RegionId, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
) as Record<RegionId, RegionDef>;

export const ARENAS: ArenaDef[] = [
  {
    id: 'arena_grass',
    name: 'Canopy Pavilion',
    element: 'Grass',
    crestName: 'Verdant Crest',
    leaderId: 'leader_rowan',
    leaderName: 'Rowan',
    regionId: 'verdant_forest',
    position: { x: -122, z: 38 },
    color: 0x22c55e,
    recommendedLevel: 8,
    team: [
      { speciesId: 'mossling', level: 8 },
      { speciesId: 'fernstag', level: 10 },
    ],
    rewardGold: 450,
  },
  {
    id: 'arena_water',
    name: 'Coral Citadel',
    element: 'Water',
    crestName: 'Tide Crest',
    leaderId: 'leader_marina',
    leaderName: 'Marina',
    regionId: 'tidecrest_lagoon',
    position: { x: 126, z: 50 },
    color: 0x0ea5e9,
    recommendedLevel: 12,
    team: [
      { speciesId: 'coralcrab', level: 12 },
      { speciesId: 'tidetort', level: 14 },
    ],
    rewardGold: 600,
  },
  {
    id: 'arena_electric',
    name: 'Dynamo Court',
    element: 'Electric',
    crestName: 'Volt Crest',
    leaderId: 'leader_tesla',
    leaderName: 'Kael',
    regionId: 'solis_capital',
    position: { x: 34, z: -22 },
    color: 0xeab308,
    recommendedLevel: 16,
    team: [
      { speciesId: 'sparkmite', level: 15 },
      { speciesId: 'voltscarab', level: 17 },
      { speciesId: 'lumenix', level: 18 },
    ],
    rewardGold: 800,
  },
  {
    id: 'arena_earth',
    name: 'Sandstone Keep',
    element: 'Earth',
    crestName: 'Dune Crest',
    leaderId: 'leader_orion',
    leaderName: 'Darius',
    regionId: 'sunscar_dunes',
    position: { x: 136, z: -80 },
    color: 0xd97706,
    recommendedLevel: 20,
    team: [
      { speciesId: 'sandlynx', level: 19 },
      { speciesId: 'terragolem', level: 21 },
    ],
    rewardGold: 950,
  },
  {
    id: 'arena_ice',
    name: 'Glacier Dome',
    element: 'Ice',
    crestName: 'Frost Crest',
    leaderId: 'leader_freya',
    leaderName: 'Freya',
    regionId: 'frostpeak_ridge',
    position: { x: -134, z: -82 },
    color: 0x06b6d4,
    recommendedLevel: 22,
    team: [
      { speciesId: 'hailowl', level: 21 },
      { speciesId: 'glaciwolf', level: 23 },
    ],
    rewardGold: 1100,
  },
  {
    id: 'arena_fire',
    name: 'Caldera Forgedome',
    element: 'Fire',
    crestName: 'Ember Crest',
    leaderId: 'leader_ignis',
    leaderName: 'Ignis',
    regionId: 'cinderfall_caldera',
    position: { x: 112, z: -175 },
    color: 0xf97316,
    recommendedLevel: 25,
    team: [
      { speciesId: 'blazetail', level: 24 },
      { speciesId: 'cinderdrake', level: 25 },
      { speciesId: 'magmadrake', level: 27 },
    ],
    rewardGold: 1350,
  },
  {
    id: 'arena_dark',
    name: 'Obsidian Gate',
    element: 'Dark',
    crestName: 'Shadow Crest',
    leaderId: 'leader_nyx',
    leaderName: 'Selene',
    regionId: 'solis_capital',
    position: { x: -38, z: -22 },
    color: 0x9333ea,
    recommendedLevel: 24,
    team: [
      { speciesId: 'basaltcoil', level: 23 },
      { speciesId: 'nocturnix', level: 25 },
    ],
    rewardGold: 1250,
  },
  {
    id: 'arena_psychic',
    name: 'Astral Spire',
    element: 'Psychic',
    crestName: 'Starlight Crest',
    leaderId: 'leader_astra',
    leaderName: 'Astra',
    regionId: 'astral_sanctum',
    position: { x: -98, z: -172 },
    color: 0xec4899,
    recommendedLevel: 28,
    team: [
      { speciesId: 'prismion', level: 27 },
      { speciesId: 'bloommoth', level: 26 },
      { speciesId: 'sylvanor', level: 29 },
    ],
    rewardGold: 1500,
  },
];

export const ARENA_MAP: Record<string, ArenaDef> = Object.fromEntries(
  ARENAS.map((a) => [a.id, a])
);

export const ITEMS: InventoryItemDef[] = [
  { id: 'sphere_basic', name: 'Capture Sphere', category: 'Capture', price: 120, description: 'Standard sphere for catching wild Aetherkin.', catchBonus: 1.0, color: '#ef4444' },
  { id: 'sphere_great', name: 'Great Sphere', category: 'Capture', price: 320, description: 'Improved capture matrix with 1.5x catch rate.', catchBonus: 1.5, color: '#3b82f6' },
  { id: 'sphere_ultra', name: 'Ultra Sphere', category: 'Capture', price: 650, description: 'High-precision sphere with 2.1x catch rate.', catchBonus: 2.1, color: '#f59e0b' },
  { id: 'tonic', name: 'Vital Tonic', category: 'Healing', price: 150, description: 'Restores 45 HP to one creature.', healAmount: 45, color: '#22c55e' },
  { id: 'super_tonic', name: 'Super Tonic', category: 'Healing', price: 360, description: 'Restores 110 HP to one creature.', healAmount: 110, color: '#10b981' },
  { id: 'elixir', name: 'Full Elixir', category: 'Healing', price: 750, description: 'Fully restores HP and cures status effects.', fullHeal: true, cureStatus: true, color: '#06b6d4' },
  { id: 'revive', name: 'Phoenix Feather', category: 'Healing', price: 500, description: 'Revives a fainted creature with half HP.', revive: true, color: '#fb923c' },
  { id: 'pure_drop', name: 'Pure Drop', category: 'Status', price: 180, description: 'Cures burn, freeze, poison, sleep, or paralysis.', cureStatus: true, color: '#a855f7' },
  { id: 'sun_berry', name: 'Sun Berry', category: 'Boost', price: 240, description: 'Sweet berry restoring 30 HP and PP energy.', healAmount: 30, color: '#eab308' },
];

export const ITEM_MAP: Record<ItemId, InventoryItemDef> = Object.fromEntries(
  ITEMS.map((i) => [i.id, i])
) as Record<ItemId, InventoryItemDef>;

export const QUESTS: QuestDef[] = [
  {
    id: 'q_start',
    title: 'First Steps in Solis',
    type: 'Main',
    summary: 'Speak with Professor Elmwood in Meadowbrook Village and begin your Arena Challenge.',
    targetText: 'Talk to Prof. Elmwood in Meadowbrook',
    rewardGold: 250,
    rewardItems: { sphere_basic: 5, tonic: 2 },
    regionHint: 'meadowbrook',
  },
  {
    id: 'q_catch_3',
    title: 'Build Your Team',
    type: 'Main',
    summary: 'Capture wild creatures roaming outside Meadowbrook Village to prepare for the arenas.',
    targetText: 'Catch 3 different creatures',
    rewardGold: 400,
    rewardItems: { sphere_great: 4, super_tonic: 2 },
    regionHint: 'verdant_forest',
  },
  {
    id: 'q_rival_1',
    title: 'Rival Encounter',
    type: 'Main',
    summary: 'Your rival Lyra awaits near the entrance to Solis Capital for a friendly duel.',
    targetText: 'Defeat Lyra at Solis Capital gate',
    rewardGold: 600,
    rewardItems: { sphere_great: 3, revive: 1 },
    regionHint: 'solis_capital',
  },
  {
    id: 'q_crests_4',
    title: 'Halfway to Glory',
    type: 'Main',
    summary: 'Challenge Arena Leaders across the biomes and earn at least 4 Elemental Crests.',
    targetText: 'Earn 4 Arena Crests',
    rewardGold: 1200,
    rewardItems: { sphere_ultra: 4, elixir: 2 },
    regionHint: 'sunscar_dunes',
  },
  {
    id: 'q_syndicate',
    title: 'Shadow Over the Ruins',
    type: 'Main',
    summary: 'The Obsidian Syndicate is disrupting the Astral Sanctum. Defeat Captain Vex.',
    targetText: 'Defeat Captain Vex in Astral Sanctum',
    rewardGold: 1600,
    rewardItems: { sphere_ultra: 5, revive: 2 },
    regionHint: 'astral_sanctum',
  },
  {
    id: 'q_crests_8',
    title: 'The Eight Crests',
    type: 'Main',
    summary: 'Collect all 8 Arena Crests to unlock the doors of Solis Crown Stadium.',
    targetText: 'Earn all 8 Arena Crests',
    rewardGold: 2500,
    rewardItems: { sphere_ultra: 6, elixir: 3 },
    regionHint: 'cinderfall_caldera',
  },
  {
    id: 'q_champion',
    title: 'Crown of Solis',
    type: 'Main',
    summary: 'Enter Solis Crown Stadium and defeat the 3-stage Championship Tournament.',
    targetText: 'Become Grand Champion',
    rewardGold: 5000,
    rewardItems: { elixir: 5, sphere_ultra: 10 },
    regionHint: 'champion_stadium',
  },
  {
    id: 'q_side_herb',
    title: 'Lagoon Delivery',
    type: 'Side',
    summary: 'Visit Tidecrest Lagoon and defeat the roaming coastal scout blocking the pier.',
    targetText: 'Defeat the Tidecrest Scout',
    rewardGold: 450,
    rewardItems: { super_tonic: 3 },
    regionHint: 'tidecrest_lagoon',
  },
  {
    id: 'q_side_legend',
    title: 'Awaken the Guardians',
    type: 'Side',
    summary: 'Encounter the mythic legends Aurelion or Nyxaris atop the Astral Sanctum.',
    targetText: 'Catch 10 unique species',
    rewardGold: 1800,
    rewardItems: { sphere_ultra: 5 },
    regionHint: 'astral_sanctum',
  },
];

export const QUEST_MAP: Record<string, QuestDef> = Object.fromEntries(
  QUESTS.map((q) => [q.id, q])
);

export const NPCS: NPCDef[] = [
  // Starting Village
  {
    id: 'prof_elmwood',
    name: 'Prof. Elmwood',
    role: 'professor',
    regionId: 'meadowbrook',
    position: { x: -10, z: 82 },
    rotationY: 0.4,
    outfitColor: 0xf8fafc,
    hairColor: 0x94a3b8,
    skinColor: 0xf1c27d,
    accentColor: 0x0ea5e9,
    questId: 'q_start',
    dialogue: [
      'Welcome to Meadowbrook Village! Solis is alive with wild Aetherkin across eight vibrant regions.',
      'Your Arena Challenge starts today. Earn all 8 Elemental Crests to enter Solis Crown Stadium.',
      'Take these extra Capture Spheres from me! Walk near wild creatures to battle and weaken them before throwing a sphere.',
    ],
    postDefeatDialogue: [
      'Your team is looking stronger already! Head west to Verdant Canopy or east to Tidecrest Lagoon for your first crests.',
    ],
  },
  {
    id: 'healer_meadow',
    name: 'Nurse Clara',
    role: 'healer',
    regionId: 'meadowbrook',
    position: { x: 11, z: 84 },
    rotationY: -0.5,
    outfitColor: 0xec4899,
    hairColor: 0x7c2d12,
    skinColor: 0xffdbac,
    accentColor: 0xffffff,
    dialogue: [
      'Rest easy by the healing fountain! I have restored your entire party to peak condition.',
    ],
  },
  {
    id: 'shop_meadow',
    name: 'Toby the Peddler',
    role: 'merchant',
    regionId: 'meadowbrook',
    position: { x: 13, z: 102 },
    rotationY: -2.2,
    outfitColor: 0x0f766e,
    hairColor: 0x451a03,
    skinColor: 0xe0ac69,
    accentColor: 0xfbbf24,
    dialogue: [
      'Need Capture Spheres or Vital Tonics for the road? Browse my pack anytime!',
    ],
  },

  // Rival Lyra
  {
    id: 'rival_lyra',
    name: 'Lyra',
    role: 'rival',
    regionId: 'solis_capital',
    position: { x: 0, z: 24 },
    rotationY: 0,
    outfitColor: 0xe11d48,
    hairColor: 0x1e293b,
    skinColor: 0xf1c27d,
    accentColor: 0xfde047,
    questId: 'q_rival_1',
    rewardGold: 550,
    battleTeam: [
      { speciesId: 'galecrest', level: 11 },
      { speciesId: 'pyrofox', level: 12 },
      { speciesId: 'aqualet', level: 12 },
    ],
    dialogue: [
      'Aha! I beat you to Solis Capital! I already challenged the harbor scouts along the way.',
      'Let us see how strong your bond with your team really is. No holding back!',
    ],
    postDefeatDialogue: [
      'Whoa, that was intense! You have real Champion potential. Keep chasing those 8 Crests—I will see you at the Stadium!',
    ],
  },

  // Capital NPCs
  {
    id: 'healer_capital',
    name: 'Healer Nora',
    role: 'healer',
    regionId: 'solis_capital',
    position: { x: -16, z: 6 },
    rotationY: 0.7,
    outfitColor: 0xec4899,
    hairColor: 0xfde047,
    skinColor: 0xf1c27d,
    accentColor: 0xffffff,
    dialogue: ['Your creatures have been fully healed! Good luck in the Solis Capital arenas.'],
  },
  {
    id: 'shop_capital',
    name: 'Merchant Marco',
    role: 'merchant',
    regionId: 'solis_capital',
    position: { x: 18, z: 4 },
    rotationY: -0.9,
    outfitColor: 0x1d4ed8,
    hairColor: 0x334155,
    skinColor: 0xc68642,
    accentColor: 0xfacc15,
    dialogue: ['Welcome to the Grand Harbor Emporium! Ultra Spheres and Full Elixirs in stock.'],
  },

  // Regional Healers
  {
    id: 'healer_lagoon',
    name: 'Tidekeeper Mira',
    role: 'healer',
    regionId: 'tidecrest_lagoon',
    position: { x: 96, z: 68 },
    rotationY: -0.8,
    outfitColor: 0x0ea5e9,
    hairColor: 0x1e3a8a,
    skinColor: 0xe0ac69,
    accentColor: 0xffffff,
    dialogue: ['The lagoon springs restore weary travelers. Your whole team feels brand new!'],
  },
  {
    id: 'healer_frost',
    name: 'Sage Bjorn',
    role: 'healer',
    regionId: 'frostpeak_ridge',
    position: { x: -98, z: -48 },
    rotationY: 0.6,
    outfitColor: 0x06b6d4,
    hairColor: 0xe2e8f0,
    skinColor: 0xf1c27d,
    accentColor: 0xfef08a,
    dialogue: ['Warm up beside the hearth! Your team is completely healed.'],
  },

  // Side Quest Scout
  {
    id: 'scout_lagoon',
    name: 'Harbor Scout Jax',
    role: 'quest',
    regionId: 'tidecrest_lagoon',
    position: { x: 108, z: 42 },
    rotationY: 2.3,
    outfitColor: 0x0284c7,
    hairColor: 0x713f12,
    skinColor: 0xe0ac69,
    accentColor: 0x38bdf8,
    questId: 'q_side_herb',
    rewardGold: 420,
    battleTeam: [
      { speciesId: 'coralcrab', level: 10 },
      { speciesId: 'nimbuwhale', level: 11 },
    ],
    dialogue: [
      'Hold it! Only trainers with steady nerves cross the Tidecrest boardwalk toward Marina’s Citadel.',
      'Prove your skill against my lagoon team!',
    ],
    postDefeatDialogue: [
      'Impressive waves! The boardwalk ahead is clear. Go earn that Tide Crest!',
    ],
  },

  // Villain Syndicate
  {
    id: 'villain_vex',
    name: 'Captain Vex',
    role: 'villain',
    regionId: 'astral_sanctum',
    position: { x: -80, z: -150 },
    rotationY: 0.5,
    outfitColor: 0x1e1b4b,
    hairColor: 0xc084fc,
    skinColor: 0xe5c29f,
    accentColor: 0xef4444,
    isBoss: true,
    questId: 'q_syndicate',
    rewardGold: 1500,
    battleTeam: [
      { speciesId: 'nocturnix', level: 24 },
      { speciesId: 'magmadrake', level: 25 },
      { speciesId: 'terragolem', level: 26 },
    ],
    dialogue: [
      'So the little challenger stumbled into the Astral Sanctum!',
      'With Aurelion and Nyxaris awakened, the Obsidian Syndicate will rewrite the rules of Solis!',
      'Try to stop me if you dare!',
    ],
    postDefeatDialogue: [
      'Impossible... The monoliths are quieting down. Take your victory—we retreat for now.',
    ],
  },
  {
    id: 'villain_grunt_1',
    name: 'Syndicate Grunt',
    role: 'villain',
    regionId: 'cinderfall_caldera',
    position: { x: 85, z: -135 },
    rotationY: -0.4,
    outfitColor: 0x18181b,
    hairColor: 0x7e22ce,
    skinColor: 0xf1c27d,
    accentColor: 0xa855f7,
    rewardGold: 650,
    battleTeam: [
      { speciesId: 'basaltcoil', level: 21 },
      { speciesId: 'cinderdrake', level: 22 },
    ],
    dialogue: [
      'This caldera belongs to the Obsidian Syndicate! Turn back or face the magma!',
    ],
    postDefeatDialogue: [
      'Ugh, fine! Ignis is tougher than I am anyway...',
    ],
  },

  // 8 Arena Leaders
  ...ARENAS.map<NPCDef>((arena) => ({
    id: arena.leaderId,
    name: arena.leaderName,
    role: 'leader',
    regionId: arena.regionId,
    position: { x: arena.position.x, z: arena.position.z + 11 },
    rotationY: 0,
    outfitColor: arena.color,
    hairColor: 0x1e293b,
    skinColor: 0xf1c27d,
    accentColor: 0xfef08a,
    arenaId: arena.id,
    battleTeam: arena.team,
    rewardGold: arena.rewardGold,
    dialogue: [
      `Welcome to ${arena.name}! I am ${arena.leaderName}, master of the ${arena.element} element.`,
      `Defeat my team and you will earn the ${arena.crestName}!`,
    ],
    postDefeatDialogue: [
      `You fought brilliantly! Wear the ${arena.crestName} with pride on your path to Solis Crown Stadium.`,
    ],
  })),

  // Grand Champion
  {
    id: 'champion_aurelius',
    name: 'Champion Aurelius',
    role: 'champion',
    regionId: 'champion_stadium',
    position: { x: 0, z: -158 },
    rotationY: 0,
    outfitColor: 0xf59e0b,
    hairColor: 0xf8fafc,
    skinColor: 0xe0ac69,
    accentColor: 0xef4444,
    isBoss: true,
    questId: 'q_champion',
    rewardGold: 5000,
    battleTeam: [
      { speciesId: 'solpyre', level: 30 },
      { speciesId: 'abysshell', level: 31 },
      { speciesId: 'aurelion', level: 33 },
    ],
    dialogue: [
      'The Solis Crown Stadium echoes with the cheers of every region you have conquered.',
      'Step onto the turf! Claim your place in Solis history as the new Grand Champion!',
    ],
    postDefeatDialogue: [
      'Magnificent! The crown of Solis belongs to you, Grand Champion!',
    ],
  },
];

// ===== TERRAIN HEIGHT FUNCTION (Continuous, smooth, interconnected) =====
export function groundHeightAt(x: number, z: number): number {
  // Base gentle rolling meadows
  let h =
    Math.sin(x * 0.018) * Math.cos(z * 0.018) * 1.4 +
    Math.sin(x * 0.045 + z * 0.03) * 0.45;

  // Flatten key towns, capital, arenas, and stadium cleanly
  const flattenZones: Array<{ x: number; z: number; r: number; targetY: number }> = [
    { x: 0, z: 95, r: 42, targetY: 0.2 }, // Meadowbrook
    { x: 0, z: -15, r: 48, targetY: 0.4 }, // Solis Capital
    { x: 0, z: -165, r: 44, targetY: 2.2 }, // Champion Stadium
    { x: 120, z: 55, r: 44, targetY: -0.35 }, // Lagoon shallow water / boardwalk
    { x: -125, z: -75, r: 42, targetY: 5.5 }, // Snow plateau
    { x: 105, z: -168, r: 38, targetY: 4.5 }, // Volcanic plateau
    { x: -92, z: -170, r: 42, targetY: 3.4 }, // Astral Ruins plateau
    { x: 128, z: -72, r: 40, targetY: 0.6 }, // Desert oasis
  ];

  // Add gentle hills around Frostpeak Ridge
  const distFrost = Math.hypot(x + 125, z + 75);
  if (distFrost < 88) {
    const t = Math.max(0, 1 - distFrost / 88);
    h += t * t * 6.5;
  }

  // Add volcanic ridge rise around Cinderfall Caldera
  const distVolc = Math.hypot(x - 105, z + 168);
  if (distVolc < 78) {
    const t = Math.max(0, 1 - distVolc / 78);
    h += t * t * 5.2;
  }

  // Add ruins dais lift
  const distRuins = Math.hypot(x + 92, z + 170);
  if (distRuins < 68) {
    const t = Math.max(0, 1 - distRuins / 68);
    h += t * t * 3.8;
  }

  // Smooth Stadium rise
  const distStadium = Math.hypot(x, z + 165);
  if (distStadium < 72) {
    const t = Math.max(0, 1 - distStadium / 72);
    h += t * t * 2.2;
  }

  // Blend flat zones
  for (const zone of flattenZones) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.r * 1.45) {
      const blend = Math.max(0, Math.min(1, 1 - (d - zone.r * 0.65) / (zone.r * 0.8)));
      const smooth = blend * blend * (3 - 2 * blend);
      h = h * (1 - smooth) + zone.targetY * smooth;
    }
  }

  // Natural perimeter mountain ring outside playable area
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  if (edgeDist > WORLD_HALF_SIZE - 35) {
    const t = Math.min(1.2, (edgeDist - (WORLD_HALF_SIZE - 35)) / 42);
    h += t * t * 26;
  }

  return h;
}

export function getRegionAt(x: number, z: number): RegionDef {
  let closest = REGIONS[0];
  let bestScore = Infinity;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.center.x, z - r.center.z) / r.radius;
    if (d < bestScore) {
      bestScore = d;
      closest = r;
    }
  }
  return closest;
}
