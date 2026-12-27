export type ElementType =
  | 'Fire'
  | 'Water'
  | 'Grass'
  | 'Electric'
  | 'Earth'
  | 'Ice'
  | 'Wind'
  | 'Dark'
  | 'Light'
  | 'Psychic';

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type StatusEffect =
  | 'None'
  | 'Burn'
  | 'Freeze'
  | 'Paralyze'
  | 'Poison'
  | 'Sleep';

export type MoveCategory = 'Strike' | 'Special' | 'Guard' | 'Boost';

export interface Move {
  id: string;
  name: string;
  type: ElementType;
  category: MoveCategory;
  power: number;
  accuracy: number;
  pp: number;
  statusChance?: number;
  statusEffect?: StatusEffect;
  description: string;
}

export type ModelArchetype =
  | 'fox'
  | 'drake'
  | 'turtle'
  | 'sprite'
  | 'golem'
  | 'bird'
  | 'serpent'
  | 'stag'
  | 'beetle'
  | 'whale'
  | 'wolf'
  | 'owl'
  | 'moth'
  | 'crab'
  | 'lynx'
  | 'crystal'
  | 'titan'
  | 'phoenix';

export interface CreatureVisuals {
  archetype: ModelArchetype;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  eyeColor: number;
  scale: number;
  hover?: boolean;
  metalness?: number;
  roughness?: number;
  emissiveAccent?: boolean;
}

export interface CreatureSpecies {
  id: string;
  dexNumber: number;
  name: string;
  type: ElementType;
  secondaryType?: ElementType;
  personality: string;
  rarity: Rarity;
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
  };
  moves: Move[];
  evolvesTo?: string;
  evolveLevel?: number;
  stage: 1 | 2 | 3;
  catchRate: number; // 0.12 - 0.85
  habitats: RegionId[];
  description: string;
  visuals: CreatureVisuals;
}

export interface OwnedCreature {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  xp: number;
  xpToNext: number;
  maxHp: number;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  status: StatusEffect;
  moves: Array<Move & { currentPp: number }>;
  shiny?: boolean;
  caughtAtRegion: RegionId;
  stageBuffAtk: number;
  stageBuffDef: number;
}

export type RegionId =
  | 'meadowbrook'
  | 'verdant_forest'
  | 'tidecrest_lagoon'
  | 'frostpeak_ridge'
  | 'sunscar_dunes'
  | 'cinderfall_caldera'
  | 'astral_sanctum'
  | 'solis_capital'
  | 'champion_stadium';

export type WeatherType = 'Clear' | 'Rain' | 'Fog' | 'Snow' | 'Heatwave';

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  center: { x: number; z: number };
  radius: number;
  groundColor: number;
  accentColor: number;
  fogColor: number;
  defaultWeather: WeatherType;
  levelRange: [number, number];
  arenaId?: string;
  hasHealer?: boolean;
  hasShop?: boolean;
  fastTravelPoint: { x: number; z: number };
}

export interface ArenaDef {
  id: string;
  name: string;
  element: ElementType;
  crestName: string;
  leaderId: string;
  leaderName: string;
  regionId: RegionId;
  position: { x: number; z: number };
  color: number;
  recommendedLevel: number;
  team: Array<{ speciesId: string; level: number }>;
  rewardGold: number;
}

export type ItemId =
  | 'sphere_basic'
  | 'sphere_great'
  | 'sphere_ultra'
  | 'tonic'
  | 'super_tonic'
  | 'elixir'
  | 'revive'
  | 'pure_drop'
  | 'sun_berry';

export interface InventoryItemDef {
  id: ItemId;
  name: string;
  category: 'Capture' | 'Healing' | 'Status' | 'Boost';
  price: number;
  description: string;
  catchBonus?: number;
  healAmount?: number;
  fullHeal?: boolean;
  revive?: boolean;
  cureStatus?: boolean;
  color: string;
}

export interface PlayerCustomization {
  name: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  accentColor: string;
  hat: boolean;
  hairStyle: 'short' | 'spiky' | 'long';
}

export type QuestStatus = 'locked' | 'active' | 'completed';

export interface QuestDef {
  id: string;
  title: string;
  type: 'Main' | 'Side';
  summary: string;
  targetText: string;
  rewardGold: number;
  rewardItems?: Partial<Record<ItemId, number>>;
  regionHint: RegionId;
}

export type NPCRole =
  | 'professor'
  | 'rival'
  | 'leader'
  | 'champion'
  | 'villain'
  | 'healer'
  | 'merchant'
  | 'villager'
  | 'quest';

export interface NPCDef {
  id: string;
  name: string;
  role: NPCRole;
  regionId: RegionId;
  position: { x: number; z: number };
  rotationY: number;
  outfitColor: number;
  hairColor: number;
  skinColor: number;
  accentColor: number;
  arenaId?: string;
  questId?: string;
  dialogue: string[];
  postDefeatDialogue?: string[];
  battleTeam?: Array<{ speciesId: string; level: number }>;
  isBoss?: boolean;
  rewardGold?: number;
}

export type GameMode =
  | 'title'
  | 'customize'
  | 'explore'
  | 'battle'
  | 'dialogue'
  | 'menu'
  | 'map'
  | 'evolution'
  | 'victory';

export type MenuTab = 'party' | 'bag' | 'codex' | 'quests' | 'settings';

export type BattleKind = 'wild' | 'trainer' | 'arena' | 'villain' | 'legendary' | 'champion';

export interface BattleState {
  kind: BattleKind;
  opponentName: string;
  opponentTitle: string;
  npcId?: string;
  arenaId?: string;
  championStage?: number;
  wildCreatureUid?: string;
  playerPartyIndex: number;
  opponentTeam: OwnedCreature[];
  opponentIndex: number;
  turn: number;
  phase: 'intro' | 'choose' | 'animating' | 'catching' | 'result' | 'forcedSwitch';
  outcome?: 'win' | 'lose' | 'caught' | 'fled';
  log: string[];
  lastEffectiveness?: 'super' | 'resist' | 'neutral' | 'crit';
  catchShakes?: number;
  xpEarned?: number;
  goldEarned?: number;
  crestEarned?: string;
  canRun: boolean;
  canCatch: boolean;
  pendingEvolutions: Array<{ creatureUid: string; fromId: string; toId: string }>;
  biomeGroundColor: number;
  regionId: RegionId;
}

export interface WorldPrompt {
  label: string;
  sublabel?: string;
  actionType: 'npc' | 'creature' | 'heal' | 'shop' | 'arena' | 'stadium' | 'shrine';
  id: string;
  screenX: number;
  screenY: number;
}

export interface NearbyCreatureDot {
  id: string;
  x: number;
  z: number;
  type: ElementType;
  isLegendary: boolean;
}

export interface GameHUDState {
  mode: GameMode;
  region: RegionDef;
  weather: WeatherType;
  timeOfDay: number; // 0..24
  playerPos: { x: number; z: number; yaw: number };
  playerLevel: number;
  playerXp: number;
  playerXpToNext: number;
  gold: number;
  crests: string[];
  isChampion: boolean;
  party: OwnedCreature[];
  box: OwnedCreature[];
  inventory: Record<ItemId, number>;
  seenIds: string[];
  caughtIds: string[];
  completedQuests: string[];
  activeQuestIds: string[];
  defeatedNpcIds: string[];
  visitedRegions: RegionId[];
  customization: PlayerCustomization;
  soundEnabled: boolean;
  autoWeather: boolean;
  autoDayNight: boolean;
  battle: BattleState | null;
  activeNpc: NPCDef | null;
  dialogueIndex: number;
  prompt: WorldPrompt | null;
  nearbyCreatures: NearbyCreatureDot[];
  toast: string | null;
  evolutionQueue: Array<{ creatureUid: string; fromId: string; toId: string }>;
  lastSaveTime: number | null;
}

export interface SaveData {
  version: 1;
  savedAt: number;
  customization: PlayerCustomization;
  playerPos: { x: number; z: number; yaw: number };
  playerLevel: number;
  playerXp: number;
  gold: number;
  party: OwnedCreature[];
  box: OwnedCreature[];
  inventory: Record<ItemId, number>;
  crests: string[];
  isChampion: boolean;
  seenIds: string[];
  caughtIds: string[];
  activeQuestIds: string[];
  completedQuests: string[];
  defeatedNpcIds: string[];
  visitedRegions: RegionId[];
  storyStage: number;
  soundEnabled: boolean;
  timeOfDay: number;
  weather: WeatherType;
  lastHealPoint: { x: number; z: number; regionId: RegionId };
}
