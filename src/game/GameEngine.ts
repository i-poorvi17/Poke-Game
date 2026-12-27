import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { audio } from './audio';
import {
  applyXpGain,
  calcCatchProbability,
  calcDamage,
  createCreatureInstance,
  evolveCreature,
  healCreatureFull,
} from './battleLogic';
import { animateCreatureRig, buildCreatureRig, CreatureRig } from './creatureBuilder';
import { CREATURE_MAP, CREATURES } from './creatures';
import { animateCharacterRig, buildNPCRig, buildPlayerRig, CharacterRig } from './playerBuilder';
import { loadGame, saveGame } from './storage';
import { createCaptureSphereTexture, getGlowTexture } from './textures';
import { ELEMENT_META } from './typeChart';
import {
  BattleKind,
  BattleState,
  GameHUDState,
  GameMode,
  ItemId,
  NPCDef,
  OwnedCreature,
  PlayerCustomization,
  RegionId,
  SaveData,
  WeatherType,
  WorldPrompt,
} from './types';
import { buildSolisWorld, WorldBuildResult } from './worldBuilder';
import {
  ARENA_MAP,
  ARENAS,
  getRegionAt,
  groundHeightAt,
  ITEM_MAP,
  NPCS,
  QUEST_MAP,
  REGION_MAP,
  WORLD_HALF_SIZE,
} from './worldData';

interface WildEntity {
  uid: string;
  speciesId: string;
  level: number;
  regionId: RegionId;
  shiny: boolean;
  rig: CreatureRig;
  x: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  speed: number;
}

interface VFXParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
}

const DEFAULT_CUSTOM: PlayerCustomization = {
  name: 'Alex',
  skinTone: '#f1c27d',
  hairColor: '#1e293b',
  outfitColor: '#e11d48',
  accentColor: '#fbbf24',
  hat: true,
  hairStyle: 'spiky',
};

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scl = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class GameEngine {
  private container: HTMLElement;
  private onState: (state: GameHUDState) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private world!: WorldBuildResult;

  // Player & NPCs
  private playerRig!: CharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 98;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private isGrounded = true;
  private stepTimer = 0;
  private npcRigs = new Map<string, CharacterRig>();
  private wildEntities: WildEntity[] = [];

  // Battle Arena (dedicated elevated stage so transitions are instant & scenic)
  private battleGroup = new THREE.Group();
  private battleGround!: THREE.Mesh;
  private battleRing!: THREE.Mesh;
  private battlePlayerRig: CreatureRig | null = null;
  private battleEnemyRig: CreatureRig | null = null;
  private battleSphere!: THREE.Mesh;
  private battleParticles: VFXParticle[] = [];
  private battleAnim = {
    playerLunge: 0,
    enemyLunge: 0,
    playerShake: 0,
    enemyShake: 0,
    camShake: 0,
    sphereActive: false,
    sphereTime: 0,
    spherePhase: 'arc' as 'arc' | 'shake' | 'caught' | 'break',
    sphereShakesLeft: 0,
    sphereResultCaught: false,
  };

  // Weather Particles
  private weatherPoints!: THREE.Points;
  private weatherVel!: Float32Array;
  private currentWeather: WeatherType = 'Clear';
  private timeOfDay = 10.5;
  private autoWeather = true;
  private autoDayNight = true;

  // Camera
  private camYaw = 0;
  private camPitch = 0.36;
  private camDist = 11.5;
  private draggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMove = { x: 0, y: 0 };

  // Input
  private keys = new Set<string>();
  private battleBusy = false;

  // Game Progression State
  private mode: GameMode = 'title';
  private customization: PlayerCustomization = { ...DEFAULT_CUSTOM };
  private playerLevel = 1;
  private playerXp = 0;
  private gold = 600;
  private party: OwnedCreature[] = [];
  private box: OwnedCreature[] = [];
  private inventory: Record<ItemId, number> = {
    sphere_basic: 10,
    sphere_great: 3,
    sphere_ultra: 1,
    tonic: 5,
    super_tonic: 1,
    elixir: 0,
    revive: 1,
    pure_drop: 2,
    sun_berry: 2,
  };
  private crests: string[] = [];
  private isChampion = false;
  private seenIds: string[] = [];
  private caughtIds: string[] = [];
  private activeQuestIds: string[] = ['q_start'];
  private completedQuests: string[] = [];
  private defeatedNpcIds: string[] = [];
  private visitedRegions: RegionId[] = ['meadowbrook'];
  private storyStage = 0;
  private lastHealPoint = { x: 0, z: 92, regionId: 'meadowbrook' as RegionId };
  private battle: BattleState | null = null;
  private activeNpc: NPCDef | null = null;
  private dialogueIndex = 0;
  private toast: string | null = null;
  private toastTimer = 0;
  private evolutionQueue: Array<{ creatureUid: string; fromId: string; toId: string }> = [];
  private lastSaveTime: number | null = null;
  private lastEmitTime = 0;
  private encounterCooldown = 0;
  private battlePreviewRig: CreatureRig | null = null;
  private battlePreviewGroup = new THREE.Group();
  private evoGroup = new THREE.Group();
  private evoRig: CreatureRig | null = null;

  // Bound event listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onWheelBound: (e: WheelEvent) => void;

  constructor(container: HTMLElement, onState: (state: GameHUDState) => void) {
    this.container = container;
    this.onState = onState;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bc7f0);
    this.scene.fog = new THREE.FogExp2(0xbfdcf7, 0.0052);

    // Zero-dependency procedural studio environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.25,
      620
    );

    // 3-Point Warm/Cool Outdoor Rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd0ff, 0x5c6b47, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(45, 75, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 46;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 210;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    this.rimLight.position.set(-40, 28, -50);
    this.scene.add(this.rimLight);

    // Build World
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildSolisWorld(maxAniso);
    this.scene.add(this.world.group);

    // Build Player
    this.rebuildPlayer();

    // Build NPCs
    for (const npc of NPCS) {
      const rig = buildNPCRig(npc);
      const y = groundHeightAt(npc.position.x, npc.position.z);
      rig.root.position.set(npc.position.x, y, npc.position.z);
      rig.root.rotation.y = npc.rotationY;
      this.scene.add(rig.root);
      this.npcRigs.set(npc.id, rig);
    }

    // Build dedicated Battle Stage floating high out of overworld sightlines
    this.setupBattleStage();
    this.setupWeatherParticles();
    this.scene.add(this.battlePreviewGroup);
    this.battlePreviewGroup.visible = false;
    this.scene.add(this.evoGroup);
    this.evoGroup.visible = false;

    // Seed initial roaming wild creatures across Solis
    this.populateWildCreatures();

    // Update ground position
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);

    // Pre-compile shaders on real GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Attach listeners
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = () => { this.draggingCam = false; };
    this.onWheelBound = this.handleWheel.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });

    // Start loop
    this.emitState(true);
    this.tick();
  }

  private setupBattleStage(): void {
    this.battleGroup.position.set(0, 140, 0);
    this.battleGroup.visible = false;

    this.battleGround = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 19.5, 2.2, 36),
      new THREE.MeshStandardMaterial({ color: 0x4ca64e, roughness: 0.86, metalness: 0.04 })
    );
    this.battleGround.position.y = -1.1;
    this.battleGround.receiveShadow = true;
    this.battleGroup.add(this.battleGround);

    this.battleRing = new THREE.Mesh(
      new THREE.TorusGeometry(17.8, 0.35, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    this.battleRing.rotation.x = Math.PI / 2;
    this.battleRing.position.y = 0.08;
    this.battleGroup.add(this.battleRing);

    // Subtle stadium perimeter pillars
    const pMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.1 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 6.2, 8), pMat);
      pil.position.set(Math.cos(a) * 18.2, 3.1, Math.sin(a) * 18.2);
      this.battleGroup.add(pil);
    }

    // Center duel line
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.04;
    this.battleGroup.add(line);

    // Capture Sphere mesh
    this.battleSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 18, 16),
      new THREE.MeshStandardMaterial({
        map: createCaptureSphereTexture(),
        roughness: 0.2,
        metalness: 0.35,
      })
    );
    this.battleSphere.visible = false;
    this.battleGroup.add(this.battleSphere);

    this.scene.add(this.battleGroup);
  }

  private setupWeatherParticles(): void {
    const count = 420;
    const positions = new Float32Array(count * 3);
    this.weatherVel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = Math.random() * 26;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
      this.weatherVel[i * 3] = -0.8;
      this.weatherVel[i * 3 + 1] = -10;
      this.weatherVel[i * 3 + 2] = 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.35,
      map: getGlowTexture(),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(geo, mat);
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);
  }

  private rebuildPlayer(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerRig = buildPlayerRig(this.customization);
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);
  }

  private populateWildCreatures(): void {
    // Clear existing
    for (const w of this.wildEntities) {
      this.scene.remove(w.rig.root);
    }
    this.wildEntities = [];

    // Spawn roaming wild creatures in every biome
    for (const reg of Object.values(REGION_MAP)) {
      if (reg.id === 'champion_stadium') continue;
      const pool = CREATURES.filter(
        (c) => c.habitats.includes(reg.id) && c.rarity !== 'Legendary'
      );
      if (pool.length === 0) continue;
      const count = reg.id === 'meadowbrook' ? 4 : reg.id === 'solis_capital' ? 4 : 5;
      for (let i = 0; i < count; i++) {
        const sp = pool[i % pool.length];
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
        const r = 18 + Math.random() * (reg.radius * 0.52);
        const hx = reg.center.x + Math.cos(a) * r;
        const hz = reg.center.z + Math.sin(a) * r;
        this.spawnWild(sp.id, reg.id, hx, hz);
      }
    }

    // Spawn Legendary Guardians on the Astral Sanctum dais!
    this.spawnWild('aurelion', 'astral_sanctum', -92, -166, 30);
    this.spawnWild('nyxaris', 'astral_sanctum', -92, -174, 30);
  }

  private spawnWild(
    speciesId: string,
    regionId: RegionId,
    x: number,
    z: number,
    fixedLevel?: number
  ): void {
    const sp = CREATURE_MAP[speciesId];
    const reg = REGION_MAP[regionId];
    const level =
      fixedLevel ??
      reg.levelRange[0] +
        Math.floor(Math.random() * (reg.levelRange[1] - reg.levelRange[0] + 1));
    const shiny = sp.rarity === 'Legendary' ? false : Math.random() < 0.04;
    const rig = buildCreatureRig(sp, sp.visuals.scale * 0.95, shiny);
    const y = groundHeightAt(x, z);
    rig.root.position.set(x, y, z);
    this.scene.add(rig.root);

    this.wildEntities.push({
      uid: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      speciesId,
      level,
      regionId,
      shiny,
      rig,
      x,
      z,
      yaw: Math.random() * Math.PI * 2,
      homeX: x,
      homeZ: z,
      targetX: x,
      targetZ: z,
      waitTimer: 1 + Math.random() * 3,
      speed: sp.rarity === 'Legendary' ? 0 : 2.2 + Math.random() * 1.4,
    });
  }

  // ===== PUBLIC API FOR REACT =====
  public startCustomize(): void {
    audio.unlock();
    audio.sfxClick();
    this.mode = 'customize';
    this.battlePreviewGroup.visible = true;
    this.setStarterPreview('pyrofox');
    this.emitState(true);
  }

  public setStarterPreview(speciesId: string): void {
    if (this.battlePreviewRig) {
      this.battlePreviewGroup.remove(this.battlePreviewRig.root);
    }
    const sp = CREATURE_MAP[speciesId];
    this.battlePreviewRig = buildCreatureRig(sp, sp.visuals.scale * 1.45, false);
    this.battlePreviewGroup.add(this.battlePreviewRig.root);
    this.battlePreviewGroup.position.set(this.playerX, this.playerY + 0.1, this.playerZ - 2.6);
  }

  public updateCustomization(custom: PlayerCustomization): void {
    this.customization = { ...custom };
    this.rebuildPlayer();
    this.emitState(true);
  }

  public startNewGame(custom: PlayerCustomization, starterId: string): void {
    audio.unlock();
    audio.sfxLevelUp();
    this.customization = { ...custom };
    this.playerX = 0;
    this.playerZ = 98;
    this.playerYaw = Math.PI;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.camYaw = 0;
    this.rebuildPlayer();

    this.playerLevel = 1;
    this.playerXp = 0;
    this.gold = 600;
    this.crests = [];
    this.isChampion = false;
    this.defeatedNpcIds = [];
    this.completedQuests = [];
    this.activeQuestIds = ['q_start'];
    this.visitedRegions = ['meadowbrook'];
    this.storyStage = 0;
    this.box = [];
    this.inventory = {
      sphere_basic: 10,
      sphere_great: 3,
      sphere_ultra: 1,
      tonic: 5,
      super_tonic: 1,
      elixir: 0,
      revive: 1,
      pure_drop: 2,
      sun_berry: 2,
    };

    const starter = createCreatureInstance(starterId, 5, 'meadowbrook', false);
    this.party = [starter];
    this.seenIds = [starterId];
    this.caughtIds = [starterId];
    this.battlePreviewGroup.visible = false;
    this.mode = 'explore';
    audio.startMusic('explore');
    this.showToast(`Welcome, ${custom.name}! Your adventure in Solis begins with ${CREATURE_MAP[starterId].name}.`);
    this.saveNow();
    this.emitState(true);
  }

  public continueGame(): boolean {
    const data = loadGame();
    if (!data) return false;
    audio.unlock();
    audio.sfxClick();
    this.customization = data.customization;
    this.playerX = data.playerPos.x;
    this.playerZ = data.playerPos.z;
    this.playerYaw = data.playerPos.yaw;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerLevel = data.playerLevel;
    this.playerXp = data.playerXp;
    this.gold = data.gold;
    this.party = data.party;
    this.box = data.box;
    this.inventory = data.inventory;
    this.crests = data.crests;
    this.isChampion = data.isChampion;
    this.seenIds = data.seenIds;
    this.caughtIds = data.caughtIds;
    this.activeQuestIds = data.activeQuestIds;
    this.completedQuests = data.completedQuests;
    this.defeatedNpcIds = data.defeatedNpcIds;
    this.visitedRegions = data.visitedRegions;
    this.storyStage = data.storyStage;
    this.timeOfDay = data.timeOfDay ?? 10.5;
    this.currentWeather = data.weather ?? 'Clear';
    this.lastHealPoint = data.lastHealPoint ?? { x: 0, z: 92, regionId: 'meadowbrook' };
    this.lastSaveTime = data.savedAt;
    audio.setEnabled(data.soundEnabled);
    this.rebuildPlayer();
    this.mode = 'explore';
    audio.startMusic('explore');
    this.showToast('Journey loaded. Welcome back to Solis!');
    this.emitState(true);
    return true;
  }

  public saveNow(): boolean {
    const payload: SaveData = {
      version: 1,
      savedAt: Date.now(),
      customization: this.customization,
      playerPos: { x: this.playerX, z: this.playerZ, yaw: this.playerYaw },
      playerLevel: this.playerLevel,
      playerXp: this.playerXp,
      gold: this.gold,
      party: this.party,
      box: this.box,
      inventory: this.inventory,
      crests: this.crests,
      isChampion: this.isChampion,
      seenIds: this.seenIds,
      caughtIds: this.caughtIds,
      activeQuestIds: this.activeQuestIds,
      completedQuests: this.completedQuests,
      defeatedNpcIds: this.defeatedNpcIds,
      visitedRegions: this.visitedRegions,
      storyStage: this.storyStage,
      soundEnabled: audio.isEnabled(),
      timeOfDay: this.timeOfDay,
      weather: this.currentWeather,
      lastHealPoint: this.lastHealPoint,
    };
    const ok = saveGame(payload);
    if (ok) {
      this.lastSaveTime = payload.savedAt;
      this.showToast('Progress saved.');
      this.emitState(true);
    }
    return ok;
  }

  public setMode(mode: GameMode): void {
    audio.sfxClick();
    this.mode = mode;
    if (mode !== 'explore') {
      this.keys.clear();
    }
    this.emitState(true);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public triggerJump(): void {
    if (this.mode === 'explore' && this.isGrounded) {
      this.playerVy = 9.8;
      this.isGrounded = false;
      audio.sfxJump();
    }
  }

  public toggleSound(): void {
    audio.setEnabled(!audio.isEnabled());
    this.emitState(true);
  }

  public setWeather(weather: WeatherType | 'auto'): void {
    if (weather === 'auto') {
      this.autoWeather = true;
      this.currentWeather = getRegionAt(this.playerX, this.playerZ).defaultWeather;
    } else {
      this.autoWeather = false;
      this.currentWeather = weather;
    }
    this.emitState(true);
  }

  public setTimeOfDay(hour: number | 'auto'): void {
    if (hour === 'auto') {
      this.autoDayNight = true;
    } else {
      this.autoDayNight = false;
      this.timeOfDay = hour;
    }
    this.emitState(true);
  }

  public fastTravel(regionId: RegionId): void {
    const reg = REGION_MAP[regionId];
    if (!reg) return;
    audio.sfxEncounter();
    this.playerX = reg.fastTravelPoint.x;
    this.playerZ = reg.fastTravelPoint.z;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    if (!this.visitedRegions.includes(regionId)) this.visitedRegions.push(regionId);
    if (this.autoWeather) this.currentWeather = reg.defaultWeather;
    this.mode = 'explore';
    this.showToast(`Arrived at ${reg.name}`);
    this.emitState(true);
  }

  public buyItem(itemId: ItemId): void {
    const def = ITEM_MAP[itemId];
    if (this.gold < def.price) {
      this.showToast('Not enough Solis Coins.');
      return;
    }
    this.gold -= def.price;
    this.inventory[itemId] = (this.inventory[itemId] ?? 0) + 1;
    audio.sfxClick();
    this.showToast(`Purchased ${def.name}`);
    this.emitState(true);
  }

  public useItemOutOfBattle(itemId: ItemId, creatureUid: string): void {
    const def = ITEM_MAP[itemId];
    const qty = this.inventory[itemId] ?? 0;
    if (qty <= 0 || def.category === 'Capture') return;
    const target = this.party.find((c) => c.uid === creatureUid);
    if (!target) return;

    let used = false;
    if (def.revive && target.hp <= 0) {
      target.hp = Math.max(1, Math.round(target.maxHp * 0.5));
      used = true;
    } else if (def.fullHeal && (target.hp < target.maxHp || target.status !== 'None')) {
      healCreatureFull(target);
      used = true;
    } else if (def.healAmount && target.hp > 0 && target.hp < target.maxHp) {
      target.hp = Math.min(target.maxHp, target.hp + def.healAmount);
      used = true;
    } else if (def.cureStatus && target.status !== 'None') {
      target.status = 'None';
      used = true;
    }

    if (used) {
      this.inventory[itemId] -= 1;
      audio.sfxHeal();
      this.showToast(`Used ${def.name} on ${CREATURE_MAP[target.speciesId].name}.`);
      this.emitState(true);
    }
  }

  public setLeadCreature(uid: string): void {
    const idx = this.party.findIndex((c) => c.uid === uid);
    if (idx > 0) {
      const [c] = this.party.splice(idx, 1);
      this.party.unshift(c);
      audio.sfxClick();
      this.showToast(`${CREATURE_MAP[c.speciesId].name} is now leading your party.`);
      this.emitState(true);
    }
  }

  public moveBoxToParty(uid: string): void {
    if (this.party.length >= 6) {
      this.showToast('Party is full (max 6). Move one to Storage first.');
      return;
    }
    const idx = this.box.findIndex((c) => c.uid === uid);
    if (idx >= 0) {
      const [c] = this.box.splice(idx, 1);
      this.party.push(c);
      audio.sfxClick();
      this.emitState(true);
    }
  }

  public movePartyToBox(uid: string): void {
    if (this.party.length <= 1) {
      this.showToast('You must keep at least 1 creature in your party.');
      return;
    }
    const idx = this.party.findIndex((c) => c.uid === uid);
    if (idx >= 0) {
      const [c] = this.party.splice(idx, 1);
      this.box.push(c);
      audio.sfxClick();
      this.emitState(true);
    }
  }

  public healPartyAtFountain(): void {
    this.party.forEach(healCreatureFull);
    this.box.forEach(healCreatureFull);
    this.lastHealPoint = {
      x: this.playerX,
      z: this.playerZ,
      regionId: getRegionAt(this.playerX, this.playerZ).id,
    };
    audio.sfxHeal();
    this.showToast('Your entire team has been restored to full health!');
    this.emitState(true);
  }

  // ===== INTERACTION & DIALOGUE =====
  public triggerInteract(): void {
    if (this.mode !== 'explore') return;
    const prompt = this.findNearestPrompt();
    if (!prompt) return;
    audio.sfxClick();

    if (prompt.actionType === 'creature') {
      const w = this.wildEntities.find((e) => e.uid === prompt.id);
      if (w) this.startWildBattle(w);
    } else if (prompt.actionType === 'npc') {
      const npc = NPCS.find((n) => n.id === prompt.id);
      if (npc) this.startDialogue(npc);
    } else if (prompt.actionType === 'heal') {
      this.healPartyAtFountain();
    } else if (prompt.actionType === 'shrine') {
      const legend = this.wildEntities.find((e) => e.speciesId === 'aurelion') ??
        this.wildEntities.find((e) => e.speciesId === 'nyxaris');
      if (legend) {
        this.startWildBattle(legend, 'legendary');
      } else {
        this.showToast('The Astral Shrine hums quietly under the stars.');
      }
    } else if (prompt.actionType === 'stadium') {
      if (this.crests.length < 8) {
        this.showToast(`Earn all 8 Arena Crests to enter the Championship! (${this.crests.length}/8)`);
      } else {
        this.startChampionTournament(1);
      }
    }
  }

  private startDialogue(npc: NPCDef): void {
    this.activeNpc = npc;
    this.dialogueIndex = 0;
    this.mode = 'dialogue';
    if (npc.role === 'healer') {
      this.healPartyAtFountain();
    }
    this.emitState(true);
  }

  public advanceDialogue(): void {
    if (!this.activeNpc) return;
    audio.sfxClick();
    const defeated = this.defeatedNpcIds.includes(this.activeNpc.id);
    const lines = defeated && this.activeNpc.postDefeatDialogue
      ? this.activeNpc.postDefeatDialogue
      : this.activeNpc.dialogue;

    if (this.dialogueIndex < lines.length - 1) {
      this.dialogueIndex += 1;
      this.emitState(true);
      return;
    }

    const npc = this.activeNpc;
    this.activeNpc = null;
    this.dialogueIndex = 0;

    // Quest rewards for Prof Elmwood
    if (npc.id === 'prof_elmwood' && !this.completedQuests.includes('q_start')) {
      this.completeQuest('q_start');
      if (!this.activeQuestIds.includes('q_catch_3')) this.activeQuestIds.push('q_catch_3');
      if (!this.activeQuestIds.includes('q_rival_1')) this.activeQuestIds.push('q_rival_1');
      if (!this.activeQuestIds.includes('q_crests_4')) this.activeQuestIds.push('q_crests_4');
      if (!this.activeQuestIds.includes('q_side_herb')) this.activeQuestIds.push('q_side_herb');
      if (!this.activeQuestIds.includes('q_side_legend')) this.activeQuestIds.push('q_side_legend');
      this.mode = 'explore';
      this.saveNow();
      this.emitState(true);
      return;
    }

    // Merchant opens shop directly in bag/shop mode
    if (npc.role === 'merchant') {
      this.mode = 'menu';
      this.emitState(true);
      return;
    }

    // Champion check
    if (npc.role === 'champion') {
      if (this.crests.length < 8) {
        this.mode = 'explore';
        this.showToast(`Defeat all 8 Arena Leaders first (${this.crests.length}/8 Crests earned).`);
        this.emitState(true);
        return;
      }
      this.startChampionTournament(1);
      return;
    }

    // Battle trigger
    if (npc.battleTeam && (!defeated || npc.role === 'leader')) {
      const kind: BattleKind =
        npc.role === 'leader' ? 'arena' : npc.role === 'villain' ? 'villain' : 'trainer';
      this.startTrainerBattle(npc, kind);
      return;
    }

    this.mode = 'explore';
    this.emitState(true);
  }

  public closeDialogue(): void {
    this.activeNpc = null;
    this.mode = 'explore';
    this.emitState(true);
  }

  // ===== BATTLE ENGINE =====
  private ensureHealthyLead(): number {
    const idx = this.party.findIndex((c) => c.hp > 0);
    return idx >= 0 ? idx : 0;
  }

  private startWildBattle(entity: WildEntity, kind: BattleKind = 'wild'): void {
    const reg = REGION_MAP[entity.regionId];
    const wild = createCreatureInstance(entity.speciesId, entity.level, entity.regionId, entity.shiny);
    if (!this.seenIds.includes(entity.speciesId)) this.seenIds.push(entity.speciesId);
    const sp = CREATURE_MAP[entity.speciesId];

    this.battle = {
      kind,
      opponentName: sp.name,
      opponentTitle: kind === 'legendary' ? 'Mythic Guardian' : `Wild ${sp.type} Aetherkin`,
      wildCreatureUid: entity.uid,
      playerPartyIndex: this.ensureHealthyLead(),
      opponentTeam: [wild],
      opponentIndex: 0,
      turn: 1,
      phase: 'choose',
      log: [
        kind === 'legendary'
          ? `The air trembles! ${sp.name} descends from the stars!`
          : `A wild ${entity.shiny ? 'Shiny ' : ''}${sp.name} (Lv.${entity.level}) appeared!`,
      ],
      canRun: true,
      canCatch: true,
      pendingEvolutions: [],
      biomeGroundColor: reg.groundColor,
      regionId: reg.id,
    };
    this.enterBattleScene();
  }

  private startTrainerBattle(npc: NPCDef, kind: BattleKind): void {
    const reg = REGION_MAP[npc.regionId];
    const team = (npc.battleTeam ?? []).map((t) =>
      createCreatureInstance(t.speciesId, t.level, npc.regionId, false)
    );
    team.forEach((c) => {
      if (!this.seenIds.includes(c.speciesId)) this.seenIds.push(c.speciesId);
    });
    const arena = npc.arenaId ? ARENA_MAP[npc.arenaId] : undefined;

    this.battle = {
      kind,
      opponentName: npc.name,
      opponentTitle: arena ? `${arena.element} Arena Leader` : npc.role === 'villain' ? 'Obsidian Syndicate' : 'Trainer',
      npcId: npc.id,
      arenaId: npc.arenaId,
      playerPartyIndex: this.ensureHealthyLead(),
      opponentTeam: team,
      opponentIndex: 0,
      turn: 1,
      phase: 'choose',
      log: [`${npc.name} challenges you to battle!`],
      canRun: false,
      canCatch: false,
      pendingEvolutions: [],
      biomeGroundColor: reg.groundColor,
      regionId: reg.id,
    };
    this.enterBattleScene(kind === 'arena' || kind === 'villain');
  }

  private startChampionTournament(stage: number): void {
    const stages = [
      {
        name: 'Lyra',
        title: 'Semifinalist · Rival',
        team: [
          { speciesId: 'galecrest', level: 27 },
          { speciesId: 'solpyre', level: 28 },
          { speciesId: 'sylvanor', level: 29 },
        ],
      },
      {
        name: 'Captain Vex',
        title: 'Finalist · Obsidian Boss',
        team: [
          { speciesId: 'nocturnix', level: 29 },
          { speciesId: 'magmadrake', level: 30 },
          { speciesId: 'terragolem', level: 30 },
        ],
      },
      {
        name: 'Champion Aurelius',
        title: 'Grand Champion of Solis',
        team: [
          { speciesId: 'solpyre', level: 31 },
          { speciesId: 'abysshell', level: 32 },
          { speciesId: 'aurelion', level: 34 },
        ],
      },
    ];
    const s = stages[stage - 1];
    const team = s.team.map((t) => createCreatureInstance(t.speciesId, t.level, 'champion_stadium', false));
    team.forEach((c) => {
      if (!this.seenIds.includes(c.speciesId)) this.seenIds.push(c.speciesId);
    });

    this.battle = {
      kind: 'champion',
      opponentName: s.name,
      opponentTitle: `Stage ${stage}/3 · ${s.title}`,
      championStage: stage,
      playerPartyIndex: this.ensureHealthyLead(),
      opponentTeam: team,
      opponentIndex: 0,
      turn: 1,
      phase: 'choose',
      log: [`Championship Stage ${stage}/3: ${s.name} enters Solis Crown Stadium!`],
      canRun: false,
      canCatch: false,
      pendingEvolutions: [],
      biomeGroundColor: 0x3aa357,
      regionId: 'champion_stadium',
    };
    this.enterBattleScene(true);
  }

  private enterBattleScene(bossMusic = false): void {
    if (!this.battle) return;
    this.keys.clear();
    this.mode = 'battle';
    this.battleBusy = false;
    this.battleGroup.visible = true;
    (this.battleGround.material as THREE.MeshStandardMaterial).color.setHex(
      this.battle.biomeGroundColor
    );
    this.battleSphere.visible = false;
    this.battleAnim.sphereActive = false;
    this.rebuildBattleCreatures();
    audio.sfxEncounter();
    audio.startMusic(bossMusic || this.battle.kind === 'legendary' ? 'boss' : 'battle');
    this.emitState(true);
  }

  private rebuildBattleCreatures(): void {
    if (!this.battle) return;
    if (this.battlePlayerRig) this.battleGroup.remove(this.battlePlayerRig.root);
    if (this.battleEnemyRig) this.battleGroup.remove(this.battleEnemyRig.root);

    const pCr = this.party[this.battle.playerPartyIndex];
    const eCr = this.battle.opponentTeam[this.battle.opponentIndex];

    this.battlePlayerRig = buildCreatureRig(CREATURE_MAP[pCr.speciesId], CREATURE_MAP[pCr.speciesId].visuals.scale * 1.15, pCr.shiny);
    this.battlePlayerRig.root.position.set(-4.6, 0, 2.2);
    this.battlePlayerRig.root.rotation.y = Math.PI * 0.64;
    this.battleGroup.add(this.battlePlayerRig.root);

    this.battleEnemyRig = buildCreatureRig(CREATURE_MAP[eCr.speciesId], CREATURE_MAP[eCr.speciesId].visuals.scale * 1.22, eCr.shiny);
    this.battleEnemyRig.root.position.set(4.8, 0, -2.4);
    this.battleEnemyRig.root.rotation.y = -Math.PI * 0.36;
    this.battleGroup.add(this.battleEnemyRig.root);
  }

  private spawnElementBurst(pos: THREE.Vector3, colorHex: number, count = 18): void {
    const geo = new THREE.OctahedronGeometry(0.24, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      this.battleGroup.add(mesh);
      const speed = 3 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.8;
      this.battleParticles.push({
        mesh,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed + 1.5,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        scale0: 0.7 + Math.random() * 0.9,
      });
    }
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  private pushLog(msg: string): void {
    if (!this.battle) return;
    this.battle.log = [...this.battle.log.slice(-3), msg];
    this.emitState(true);
  }

  public async battleSelectMove(moveIndex: number): Promise<void> {
    if (!this.battle || this.battleBusy || this.battle.phase !== 'choose') return;
    const player = this.party[this.battle.playerPartyIndex];
    const enemy = this.battle.opponentTeam[this.battle.opponentIndex];
    const move = player.moves[moveIndex];
    if (!move || move.currentPp <= 0) return;

    this.battleBusy = true;
    this.battle.phase = 'animating';
    move.currentPp -= 1;
    this.emitState(true);

    const pSpd = player.speed * (player.status === 'Paralyze' ? 0.5 : 1);
    const eSpd = enemy.speed * (enemy.status === 'Paralyze' ? 0.5 : 1);
    const playerFirst = pSpd >= eSpd;

    if (playerFirst) {
      await this.executeAttack(player, enemy, move, true);
      if (enemy.hp > 0 && player.hp > 0) {
        const eMove = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
        await this.executeAttack(enemy, player, eMove, false);
      }
    } else {
      const eMove = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
      await this.executeAttack(enemy, player, eMove, false);
      if (player.hp > 0 && enemy.hp > 0) {
        await this.executeAttack(player, enemy, move, true);
      }
    }

    await this.checkBattleTurnEnd();
    this.battleBusy = false;
  }

  private async executeAttack(
    attacker: OwnedCreature,
    defender: OwnedCreature,
    move: OwnedCreature['moves'][number],
    isPlayer: boolean
  ): Promise<void> {
    const atkName = CREATURE_MAP[attacker.speciesId].name;
    const defName = CREATURE_MAP[defender.speciesId].name;

    if (attacker.status === 'Sleep') {
      if (Math.random() < 0.45) {
        attacker.status = 'None';
        this.pushLog(`${atkName} woke up!`);
      } else {
        this.pushLog(`${atkName} is fast asleep!`);
        await this.wait(500);
        return;
      }
    }
    if (attacker.status === 'Freeze' && Math.random() < 0.6) {
      this.pushLog(`${atkName} is frozen solid!`);
      await this.wait(500);
      return;
    }

    this.pushLog(`${atkName} used ${move.name}!`);
    if (isPlayer) this.battleAnim.playerLunge = 1;
    else this.battleAnim.enemyLunge = 1;

    await this.wait(280);

    const elemHex = ELEMENT_META[move.type].hex;
    const hitPos = isPlayer ? new THREE.Vector3(4.8, 1.3, -2.4) : new THREE.Vector3(-4.6, 1.3, 2.2);

    if (move.category === 'Guard') {
      attacker.stageBuffDef = Math.min(3, attacker.stageBuffDef + 1);
      this.spawnElementBurst(isPlayer ? new THREE.Vector3(-4.6, 1.1, 2.2) : new THREE.Vector3(4.8, 1.1, -2.4), elemHex, 14);
      audio.sfxHeal();
      this.pushLog(`${atkName}'s defense rose!`);
      await this.wait(480);
      return;
    }
    if (move.category === 'Boost') {
      attacker.stageBuffAtk = Math.min(3, attacker.stageBuffAtk + 1);
      this.spawnElementBurst(isPlayer ? new THREE.Vector3(-4.6, 1.1, 2.2) : new THREE.Vector3(4.8, 1.1, -2.4), elemHex, 14);
      audio.sfxLevelUp();
      this.pushLog(`${atkName}'s attack rose!`);
      await this.wait(480);
      return;
    }

    const res = calcDamage(attacker, defender, move);
    if (res.missed) {
      this.pushLog(`${atkName}'s attack missed!`);
      await this.wait(450);
      return;
    }

    defender.hp = Math.max(0, defender.hp - res.damage);
    this.spawnElementBurst(hitPos, elemHex, res.multiplier > 1.1 ? 26 : 16);
    if (isPlayer) this.battleAnim.enemyShake = 1;
    else this.battleAnim.playerShake = 1;
    this.battleAnim.camShake = res.isCrit || res.multiplier > 1.1 ? 0.65 : 0.3;
    audio.sfxHit(res.multiplier > 1.1);

    let note = '';
    if (res.multiplier > 1.2) note = ' Super effective!';
    else if (res.multiplier < 0.85) note = ' Not very effective.';
    if (res.isCrit) note += ' Critical hit!';
    this.pushLog(`${defName} took ${res.damage} dmg.${note}`);

    if (res.statusApplied) {
      defender.status = res.statusApplied;
      this.pushLog(`${defName} was afflicted with ${res.statusApplied}!`);
    }

    this.emitState(true);
    await this.wait(580);
  }

  private async checkBattleTurnEnd(): Promise<void> {
    if (!this.battle) return;
    const player = this.party[this.battle.playerPartyIndex];
    const enemy = this.battle.opponentTeam[this.battle.opponentIndex];

    // Residual Burn / Poison damage
    for (const c of [player, enemy]) {
      if (c.hp > 0 && (c.status === 'Burn' || c.status === 'Poison')) {
        const dot = Math.max(1, Math.round(c.maxHp * 0.08));
        c.hp = Math.max(0, c.hp - dot);
        this.pushLog(`${CREATURE_MAP[c.speciesId].name} took ${dot} ${c.status} damage.`);
        await this.wait(300);
      }
    }

    if (enemy.hp <= 0) {
      const xpGain = Math.round(
        (40 + enemy.level * 22) *
          (this.battle.kind === 'arena' || this.battle.kind === 'villain' ? 1.55 : this.battle.kind === 'champion' ? 2.0 : 1.0)
      );
      this.battle.xpEarned = (this.battle.xpEarned ?? 0) + xpGain;
      this.pushLog(`${CREATURE_MAP[enemy.speciesId].name} fainted! +${xpGain} XP`);

      const lvlRes = applyXpGain(player, xpGain);
      if (lvlRes.levelsGained > 0) {
        audio.sfxLevelUp();
        this.pushLog(`${CREATURE_MAP[player.speciesId].name} reached Lv.${player.level}!`);
      }
      if (lvlRes.canEvolveTo) {
        const exists = this.battle.pendingEvolutions.some((e) => e.creatureUid === player.uid);
        if (!exists) {
          this.battle.pendingEvolutions.push({
            creatureUid: player.uid,
            fromId: player.speciesId,
            toId: lvlRes.canEvolveTo,
          });
        }
      }
      this.gainTrainerXp(Math.round(xpGain * 0.45));
      await this.wait(650);

      // Next opponent creature or win!
      if (this.battle.opponentIndex < this.battle.opponentTeam.length - 1) {
        this.battle.opponentIndex += 1;
        const nextCr = this.battle.opponentTeam[this.battle.opponentIndex];
        this.rebuildBattleCreatures();
        this.pushLog(`${this.battle.opponentName} sends out ${CREATURE_MAP[nextCr.speciesId].name}!`);
        this.battle.phase = 'choose';
        this.emitState(true);
        return;
      }

      await this.handleBattleVictory();
      return;
    }

    if (player.hp <= 0) {
      this.pushLog(`${CREATURE_MAP[player.speciesId].name} fainted!`);
      const hasHealthy = this.party.some((c) => c.hp > 0);
      if (!hasHealthy) {
        this.battle.phase = 'result';
        this.battle.outcome = 'lose';
        this.pushLog('Your party is exhausted. Returning to the nearest healing fountain.');
        this.emitState(true);
        return;
      }
      this.battle.phase = 'forcedSwitch';
      this.emitState(true);
      return;
    }

    this.battle.turn += 1;
    this.battle.phase = 'choose';
    this.emitState(true);
  }

  private async handleBattleVictory(): Promise<void> {
    if (!this.battle) return;
    this.battle.phase = 'result';
    this.battle.outcome = 'win';
    audio.startMusic('victory');

    // Reward coins
    const reward =
      this.battle.kind === 'wild'
        ? 85 + this.battle.opponentTeam[0].level * 12
        : this.battle.kind === 'arena'
          ? (this.battle.arenaId ? ARENA_MAP[this.battle.arenaId].rewardGold : 650)
          : this.battle.kind === 'champion'
            ? 2000 * (this.battle.championStage ?? 1)
            : 450;
    this.gold += reward;
    this.battle.goldEarned = reward;

    if (this.battle.npcId && !this.defeatedNpcIds.includes(this.battle.npcId)) {
      this.defeatedNpcIds.push(this.battle.npcId);
    }

    // Remove defeated wild creature from world (respawn later on next region travel)
    if (this.battle.wildCreatureUid) {
      this.removeWildEntity(this.battle.wildCreatureUid);
    }

    // Arena Crest reward
    if (this.battle.arenaId && !this.crests.includes(this.battle.arenaId)) {
      this.crests.push(this.battle.arenaId);
      const arena = ARENA_MAP[this.battle.arenaId];
      this.battle.crestEarned = arena.crestName;
      this.pushLog(`Earned the ${arena.crestName}! (${this.crests.length}/8)`);
      // Turn arena banner gold to celebrate
      const banner = this.world.arenaBanners.get(arena.id);
      if (banner) {
        (banner.material as THREE.MeshStandardMaterial).color.setHex(0xfde047);
      }
    }

    // Story quest checks
    if (this.battle.npcId === 'rival_lyra') this.completeQuest('q_rival_1');
    if (this.battle.npcId === 'scout_lagoon') this.completeQuest('q_side_herb');
    if (this.battle.npcId === 'villain_vex') this.completeQuest('q_syndicate');
    if (this.crests.length >= 4) {
      this.completeQuest('q_crests_4');
      if (!this.activeQuestIds.includes('q_syndicate')) this.activeQuestIds.push('q_syndicate');
      if (!this.activeQuestIds.includes('q_crests_8')) this.activeQuestIds.push('q_crests_8');
    }
    if (this.crests.length >= 8) {
      this.completeQuest('q_crests_8');
      if (!this.activeQuestIds.includes('q_champion')) this.activeQuestIds.push('q_champion');
    }

    this.emitState(true);
  }

  public async battleThrowSphere(itemId: ItemId): Promise<void> {
    if (!this.battle || this.battleBusy || !this.battle.canCatch || this.battle.phase !== 'choose') return;
    const def = ITEM_MAP[itemId];
    if ((this.inventory[itemId] ?? 0) <= 0 || !def.catchBonus) return;

    this.battleBusy = true;
    this.inventory[itemId] -= 1;
    this.battle.phase = 'catching';
    const enemy = this.battle.opponentTeam[this.battle.opponentIndex];
    const prob = calcCatchProbability(enemy, def.catchBonus);
    const caught = Math.random() < prob;
    const shakes = caught ? 3 : 1 + Math.floor(Math.random() * 2);

    this.pushLog(`You threw a ${def.name}!`);
    audio.sfxThrow();

    this.battleSphere.visible = true;
    this.battleAnim.sphereActive = true;
    this.battleAnim.sphereTime = 0;
    this.battleAnim.spherePhase = 'arc';
    this.battleAnim.sphereShakesLeft = shakes;
    this.battleAnim.sphereResultCaught = caught;

    await this.wait(700);
    if (this.battleEnemyRig) this.battleEnemyRig.root.visible = false;
    this.battleAnim.spherePhase = 'shake';

    for (let s = 0; s < shakes; s++) {
      audio.sfxShake();
      await this.wait(480);
    }

    if (caught) {
      audio.sfxCatch();
      this.spawnElementBurst(new THREE.Vector3(4.8, 0.9, -2.4), 0xfde047, 28);
      this.pushLog(`Gotcha! ${CREATURE_MAP[enemy.speciesId].name} was caught!`);

      if (!this.caughtIds.includes(enemy.speciesId)) {
        this.caughtIds.push(enemy.speciesId);
      }
      if (this.party.length < 6) this.party.push(enemy);
      else this.box.push(enemy);

      if (this.battle.wildCreatureUid) {
        this.removeWildEntity(this.battle.wildCreatureUid);
      }
      if (this.caughtIds.length >= 3) this.completeQuest('q_catch_3');
      if (this.caughtIds.length >= 10) this.completeQuest('q_side_legend');

      this.gainTrainerXp(65);
      this.battle.phase = 'result';
      this.battle.outcome = 'caught';
      audio.startMusic('victory');
      this.emitState(true);
    } else {
      audio.sfxEscape();
      if (this.battleEnemyRig) this.battleEnemyRig.root.visible = true;
      this.battleSphere.visible = false;
      this.battleAnim.sphereActive = false;
      this.pushLog(`Oh no! ${CREATURE_MAP[enemy.speciesId].name} broke free!`);
      await this.wait(450);

      const eMove = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
      await this.executeAttack(enemy, this.party[this.battle.playerPartyIndex], eMove, false);
      await this.checkBattleTurnEnd();
    }

    this.battleBusy = false;
  }

  public async battleUseItem(itemId: ItemId): Promise<void> {
    if (!this.battle || this.battleBusy || this.battle.phase !== 'choose') return;
    const def = ITEM_MAP[itemId];
    if ((this.inventory[itemId] ?? 0) <= 0 || def.category === 'Capture') return;

    this.battleBusy = true;
    const player = this.party[this.battle.playerPartyIndex];
    this.inventory[itemId] -= 1;
    if (def.fullHeal) healCreatureFull(player);
    else if (def.healAmount) player.hp = Math.min(player.maxHp, player.hp + def.healAmount);
    if (def.cureStatus) player.status = 'None';
    audio.sfxHeal();
    this.pushLog(`Used ${def.name} on ${CREATURE_MAP[player.speciesId].name}!`);
    await this.wait(500);

    const enemy = this.battle.opponentTeam[this.battle.opponentIndex];
    const eMove = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
    await this.executeAttack(enemy, player, eMove, false);
    await this.checkBattleTurnEnd();
    this.battleBusy = false;
  }

  public async battleSwitchCreature(partyIndex: number): Promise<void> {
    if (!this.battle || this.battleBusy) return;
    const target = this.party[partyIndex];
    if (!target || target.hp <= 0 || partyIndex === this.battle.playerPartyIndex) return;

    const wasForced = this.battle.phase === 'forcedSwitch';
    this.battleBusy = true;
    this.battle.playerPartyIndex = partyIndex;
    this.rebuildBattleCreatures();
    audio.sfxClick();
    this.pushLog(`Go, ${CREATURE_MAP[target.speciesId].name}!`);
    await this.wait(480);

    if (!wasForced) {
      const enemy = this.battle.opponentTeam[this.battle.opponentIndex];
      const eMove = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
      await this.executeAttack(enemy, target, eMove, false);
      await this.checkBattleTurnEnd();
    } else {
      this.battle.phase = 'choose';
      this.emitState(true);
    }
    this.battleBusy = false;
  }

  public battleRun(): void {
    if (!this.battle || this.battleBusy || !this.battle.canRun) return;
    audio.sfxClick();
    this.battle.phase = 'result';
    this.battle.outcome = 'fled';
    this.pushLog('You safely escaped!');
    this.finishBattle();
  }

  public finishBattle(): void {
    if (!this.battle) return;
    const outcome = this.battle.outcome;
    const champStage = this.battle.championStage;
    const pendingEvos = [...this.battle.pendingEvolutions];

    this.battleGroup.visible = false;
    this.battleSphere.visible = false;
    this.battleAnim.sphereActive = false;
    this.battle = null;
    this.encounterCooldown = 2.4;

    if (outcome === 'lose') {
      this.playerX = this.lastHealPoint.x;
      this.playerZ = this.lastHealPoint.z;
      this.playerY = groundHeightAt(this.playerX, this.playerZ);
      this.party.forEach(healCreatureFull);
      this.mode = 'explore';
      audio.startMusic('explore');
      this.showToast('Your team rested at the nearest healing fountain.');
      this.emitState(true);
      return;
    }

    // Champion tournament multi-stage progression!
    if (outcome === 'win' && champStage) {
      if (champStage < 3) {
        this.party.forEach(healCreatureFull);
        this.showToast(`Stage ${champStage} cleared! Team restored for Stage ${champStage + 1}!`);
        this.startChampionTournament(champStage + 1);
        return;
      }
      this.isChampion = true;
      this.completeQuest('q_champion');
      this.saveNow();
      this.mode = 'victory';
      audio.startMusic('victory');
      this.emitState(true);
      return;
    }

    if (pendingEvos.length > 0) {
      this.evolutionQueue = pendingEvos;
      this.showNextEvolution();
      return;
    }

    this.mode = 'explore';
    audio.startMusic('explore');
    this.saveNow();
    this.emitState(true);
  }

  private showNextEvolution(): void {
    if (this.evolutionQueue.length === 0) {
      this.evoGroup.visible = false;
      this.mode = 'explore';
      audio.startMusic('explore');
      this.saveNow();
      this.emitState(true);
      return;
    }
    const next = this.evolutionQueue[0];
    this.mode = 'evolution';
    if (this.evoRig) this.evoGroup.remove(this.evoRig.root);
    const sp = CREATURE_MAP[next.toId];
    this.evoRig = buildCreatureRig(sp, sp.visuals.scale * 1.45, false);
    this.evoGroup.position.set(0, 140, 0);
    this.evoGroup.add(this.evoRig.root);
    this.evoGroup.visible = true;
    audio.sfxLevelUp();
    this.emitState(true);
  }

  public confirmEvolution(): void {
    if (this.evolutionQueue.length === 0) return;
    const item = this.evolutionQueue.shift()!;
    const idx = this.party.findIndex((c) => c.uid === item.creatureUid);
    if (idx >= 0) {
      this.party[idx] = evolveCreature(this.party[idx], item.toId);
      if (!this.seenIds.includes(item.toId)) this.seenIds.push(item.toId);
      if (!this.caughtIds.includes(item.toId)) this.caughtIds.push(item.toId);
      this.showToast(`${CREATURE_MAP[item.fromId].name} evolved into ${CREATURE_MAP[item.toId].name}!`);
    }
    this.showNextEvolution();
  }

  private removeWildEntity(uid: string): void {
    const idx = this.wildEntities.findIndex((w) => w.uid === uid);
    if (idx >= 0) {
      const removed = this.wildEntities[idx];
      this.scene.remove(removed.rig.root);
      this.wildEntities.splice(idx, 1);
      // Schedule gentle respawn far from player
      if (CREATURE_MAP[removed.speciesId].rarity !== 'Legendary') {
        window.setTimeout(() => {
          if (!this.disposed) {
            this.spawnWild(removed.speciesId, removed.regionId, removed.homeX, removed.homeZ);
          }
        }, 18000);
      }
    }
  }

  private gainTrainerXp(amount: number): void {
    this.playerXp += amount;
    const needed = 120 + this.playerLevel * 85;
    if (this.playerXp >= needed) {
      this.playerXp -= needed;
      this.playerLevel += 1;
      this.gold += 150;
      this.showToast(`Trainer Level Up! You are now Rank Lv.${this.playerLevel} (+150 Coins)`);
    }
  }

  private completeQuest(id: string): void {
    if (this.completedQuests.includes(id)) return;
    const q = QUEST_MAP[id];
    if (!q) return;
    this.completedQuests.push(id);
    this.activeQuestIds = this.activeQuestIds.filter((qid) => qid !== id);
    this.gold += q.rewardGold;
    if (q.rewardItems) {
      for (const [k, v] of Object.entries(q.rewardItems)) {
        const key = k as ItemId;
        this.inventory[key] = (this.inventory[key] ?? 0) + (v ?? 0);
      }
    }
    this.showToast(`Quest Complete: ${q.title} (+${q.rewardGold} Coins)`);
  }

  private showToast(msg: string): void {
    this.toast = msg;
    this.toastTimer = 3.8;
    this.emitState(true);
  }

  // ===== INPUT HANDLERS =====
  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    this.keys.add(code);
    if (this.mode === 'explore') {
      if (code === 'Space') {
        e.preventDefault();
        this.triggerJump();
      } else if (code === 'KeyE' || code === 'Enter') {
        this.triggerInteract();
      } else if (code === 'KeyM') {
        this.setMode('map');
      } else if (code === 'Tab' || code === 'KeyI') {
        e.preventDefault();
        this.setMode('menu');
      }
    } else if (this.mode === 'dialogue' && (code === 'Space' || code === 'Enter' || code === 'KeyE')) {
      this.advanceDialogue();
    } else if ((this.mode === 'menu' || this.mode === 'map') && code === 'Escape') {
      this.setMode('explore');
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.mode === 'explore') {
      this.draggingCam = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.draggingCam || this.mode !== 'explore') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.16, 0.85);
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mode === 'explore') {
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 6.5, 22);
    }
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ===== MAIN LOOP =====
  private tick(): void {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitState(true);
      }
    }
    if (this.encounterCooldown > 0) this.encounterCooldown -= dt;

    this.updateEnvironment(dt);
    this.updateWildAI(dt);

    if (this.mode === 'explore') {
      this.updatePlayer(dt);
      this.updateExploreCamera(dt);
    } else if (this.mode === 'title') {
      this.updateTitleCamera();
    } else if (this.mode === 'customize') {
      this.updateCustomizeCamera();
    } else if (this.mode === 'battle') {
      this.updateBattleVisuals(dt);
    } else if (this.mode === 'evolution') {
      this.updateEvolutionCamera();
    }

    // Animate NPCs
    for (const rig of this.npcRigs.values()) {
      animateCharacterRig(rig, this.elapsed, 0, false);
    }

    this.renderer.render(this.scene, this.camera);

    // Emit throttled HUD state during explore
    if (this.elapsed - this.lastEmitTime > 0.14) {
      this.emitState(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateEnvironment(dt: number): void {
    if (this.autoDayNight && this.mode === 'explore') {
      this.timeOfDay = (this.timeOfDay + dt * 0.08) % 24;
    }

    // Day/Night sky, sun arc & lighting mood
    const angle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const elev = Math.sin(angle);
    const dayFactor = THREE.MathUtils.clamp((elev + 0.15) / 0.85, 0, 1);
    const reg = getRegionAt(this.playerX, this.playerZ);

    const skyColor = new THREE.Color(0x0f172a).lerp(new THREE.Color(reg.fogColor), dayFactor);
    if (elev > -0.1 && elev < 0.25) {
      skyColor.lerp(new THREE.Color(0xfdba74), 0.35 * (1 - Math.abs(elev - 0.08) / 0.2));
    }
    this.scene.background = skyColor;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(skyColor);
    const targetFog =
      this.currentWeather === 'Fog' ? 0.0115 : this.currentWeather === 'Snow' ? 0.0085 : 0.0046;
    fog.density = THREE.MathUtils.damp(fog.density, targetFog, 1.5, dt);

    this.sunLight.intensity = THREE.MathUtils.lerp(0.38, 1.95, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.45, 0.98, dayFactor);
    this.sunLight.position.set(
      this.playerX + Math.cos(angle) * 58,
      Math.max(18, elev * 75 + 22),
      this.playerZ + 38
    );
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);

    // Nighttime lantern & beacon glow boost
    const nightBoost = 0.35 + (1 - dayFactor) * 1.4;
    for (const lamp of this.world.lanternLights) {
      (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = nightBoost;
    }

    // Water scroll
    this.world.waterTexture.offset.x = (this.elapsed * 0.04) % 1;
    this.world.waterTexture.offset.y = (this.elapsed * 0.025) % 1;

    // Rotating Astral Sanctum monolith rings
    this.world.rotatingRings.forEach((ring, i) => {
      ring.rotation.y = this.elapsed * (i === 0 ? 0.45 : -0.75);
      ring.rotation.x = Math.sin(this.elapsed * 0.6 + i) * 0.35;
    });

    // Subtle magma pulse
    for (const m of this.world.magmaMeshes) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.15 + Math.sin(this.elapsed * 2.5) * 0.3;
    }

    // Weather particles
    const showWeather = this.currentWeather === 'Rain' || this.currentWeather === 'Snow';
    this.weatherPoints.visible = showWeather && this.mode !== 'title';
    if (showWeather) {
      const mat = this.weatherPoints.material as THREE.PointsMaterial;
      const isSnow = this.currentWeather === 'Snow';
      mat.color.setHex(isSnow ? 0xffffff : 0x93c5fd);
      mat.size = isSnow ? 0.45 : 0.25;
      const attr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const cx = this.mode === 'battle' ? 0 : this.playerX;
      const cy = this.mode === 'battle' ? 140 : this.playerY;
      const cz = this.mode === 'battle' ? 0 : this.playerZ;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (isSnow ? Math.sin(this.elapsed + i) * 1.4 : -2.2) * dt;
        arr[i + 1] -= (isSnow ? 3.2 : 16.0) * dt;
        if (arr[i + 1] < cy - 2) {
          arr[i] = cx + (Math.random() - 0.5) * 58;
          arr[i + 1] = cy + 20 + Math.random() * 8;
          arr[i + 2] = cz + (Math.random() - 0.5) * 58;
        }
      }
      attr.needsUpdate = true;
    }

    // Gentle wind sway on grass tufts (reuse module matrices for zero GC!)
    const sway = Math.sin(this.elapsed * 1.8) * 0.14;
    for (let i = 0; i < this.world.grassBaseMatrices.length; i += 3) {
      this.world.grassBaseMatrices[i].decompose(_pos, _quat, _scl);
      _euler.setFromQuaternion(_quat);
      _euler.z += sway * ((i % 2 === 0) ? 1 : 0.65);
      _quat.setFromEuler(_euler);
      _mat4.compose(_pos, _quat, _scl);
      this.world.grassMesh.setMatrixAt(i, _mat4);
    }
    this.world.grassMesh.instanceMatrix.needsUpdate = true;
  }

  private updatePlayer(dt: number): void {
    // Camera yaw keyboard controls
    if (this.keys.has('KeyQ')) this.camYaw += dt * 1.9;
    if (this.keys.has('KeyR')) this.camYaw -= dt * 1.9;

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;

    if (Math.abs(this.touchMove.x) > 0.08 || Math.abs(this.touchMove.y) > 0.08) {
      inX += this.touchMove.x;
      inZ += this.touchMove.y;
    }

    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = sprinting ? 17.5 : 10.6;
    const len = Math.hypot(inX, inZ);
    let speedRatio = 0;

    if (len > 0.05) {
      inX /= Math.max(1, len);
      inZ /= Math.max(1, len);
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const moveX = inX * cosY + inZ * sinY;
      const moveZ = -inX * sinY + inZ * cosY;

      this.playerX += moveX * maxSpeed * dt;
      this.playerZ += moveZ * maxSpeed * dt;
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);
      speedRatio = sprinting ? 1.25 : 0.85;

      this.stepTimer -= dt;
      if (this.isGrounded && this.stepTimer <= 0) {
        this.stepTimer = sprinting ? 0.24 : 0.36;
        audio.sfxStep();
      }
    }

    // World bounds & smooth obstacle sliding
    const limit = WORLD_HALF_SIZE - 20;
    this.playerX = THREE.MathUtils.clamp(this.playerX, -limit, limit);
    this.playerZ = THREE.MathUtils.clamp(this.playerZ, -limit, limit);

    for (const c of this.world.colliders) {
      const dx = this.playerX - c.x;
      const dz = this.playerZ - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.r + 0.65;
      if (d < minD && d > 0.001) {
        const push = minD - d;
        this.playerX += (dx / d) * push;
        this.playerZ += (dz / d) * push;
      }
    }

    // Jump & gravity
    const groundY = groundHeightAt(this.playerX, this.playerZ);
    if (!this.isGrounded || this.playerY > groundY + 0.04) {
      this.playerVy -= 24 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= groundY) {
        this.playerY = groundY;
        this.playerVy = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerY = groundY;
    }

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    animateCharacterRig(this.playerRig, this.elapsed, speedRatio, !this.isGrounded);

    // Region discovery & auto-weather switch
    const reg = getRegionAt(this.playerX, this.playerZ);
    if (!this.visitedRegions.includes(reg.id)) {
      this.visitedRegions.push(reg.id);
      if (this.autoWeather) this.currentWeather = reg.defaultWeather;
      this.showToast(`Discovered ${reg.name} — ${reg.subtitle}`);
    }

    // Auto encounter when walking right into a roaming wild creature!
    if (this.encounterCooldown <= 0) {
      for (const w of this.wildEntities) {
        if (CREATURE_MAP[w.speciesId].rarity === 'Legendary') continue;
        if (Math.hypot(this.playerX - w.x, this.playerZ - w.z) < 2.2) {
          this.startWildBattle(w);
          break;
        }
      }
    }
  }

  private updateWildAI(dt: number): void {
    for (const w of this.wildEntities) {
      if (w.speed > 0) {
        if (w.waitTimer > 0) {
          w.waitTimer -= dt;
          animateCreatureRig(w.rig, this.elapsed, 0, 0);
          if (w.waitTimer <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 4 + Math.random() * 14;
            w.targetX = w.homeX + Math.cos(ang) * rad;
            w.targetZ = w.homeZ + Math.sin(ang) * rad;
          }
        } else {
          const dx = w.targetX - w.x;
          const dz = w.targetZ - w.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.8) {
            w.waitTimer = 1.8 + Math.random() * 3.5;
          } else {
            w.x += (dx / d) * w.speed * dt;
            w.z += (dz / d) * w.speed * dt;
            w.yaw = Math.atan2(dx, dz);
            animateCreatureRig(w.rig, this.elapsed, 0.9, 0);
          }
        }
      } else {
        animateCreatureRig(w.rig, this.elapsed, 0, 0);
      }
      w.rig.root.position.set(w.x, groundHeightAt(w.x, w.z), w.z);
      w.rig.root.rotation.y = w.yaw;
    }
  }

  private updateExploreCamera(dt: number): void {
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const targetFov = sprinting ? 60 : 54;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const tx = this.playerX + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const tz = this.playerZ + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const ty = Math.max(
      groundHeightAt(tx, tz) + 1.8,
      this.playerY + 2.2 + Math.sin(this.camPitch) * this.camDist
    );

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, tx, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, ty, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, tz, 8, dt);
    this.camera.lookAt(this.playerX, this.playerY + 1.6, this.playerZ);
  }

  private updateTitleCamera(): void {
    const a = this.elapsed * 0.11;
    const cx = Math.sin(a) * 42;
    const cz = 35 + Math.cos(a) * 45;
    this.camera.position.set(cx, 18 + Math.sin(a * 0.7) * 3, cz);
    this.camera.lookAt(0, 4, 15);
  }

  private updateCustomizeCamera(): void {
    this.camera.position.set(this.playerX + 3.2, this.playerY + 2.4, this.playerZ + 4.4);
    this.camera.lookAt(this.playerX, this.playerY + 1.15, this.playerZ - 1.2);
    if (this.battlePreviewRig) {
      this.battlePreviewRig.root.rotation.y = this.elapsed * 0.8;
      animateCreatureRig(this.battlePreviewRig, this.elapsed, 0, 0);
    }
  }

  private updateEvolutionCamera(): void {
    this.camera.position.set(0, 143.2, 8.2);
    this.camera.lookAt(0, 141.1, 0);
    if (this.evoRig) {
      this.evoRig.root.rotation.y = this.elapsed * 1.4;
      animateCreatureRig(this.evoRig, this.elapsed, 0, Math.sin(this.elapsed * 4) * 0.2);
    }
  }

  private updateBattleVisuals(dt: number): void {
    this.battleAnim.playerLunge = Math.max(0, this.battleAnim.playerLunge - dt * 3.5);
    this.battleAnim.enemyLunge = Math.max(0, this.battleAnim.enemyLunge - dt * 3.5);
    this.battleAnim.playerShake = Math.max(0, this.battleAnim.playerShake - dt * 4.5);
    this.battleAnim.enemyShake = Math.max(0, this.battleAnim.enemyShake - dt * 4.5);
    this.battleAnim.camShake = Math.max(0, this.battleAnim.camShake - dt * 2.8);

    if (this.battlePlayerRig) {
      const lx = Math.sin(this.battleAnim.playerLunge * Math.PI) * 2.2;
      const sx = Math.sin(this.elapsed * 55) * this.battleAnim.playerShake * 0.35;
      this.battlePlayerRig.root.position.set(-4.6 + lx + sx, 0, 2.2 - lx * 0.5);
      animateCreatureRig(this.battlePlayerRig, this.elapsed, 0.2, Math.sin(this.battleAnim.playerLunge * Math.PI));
    }
    if (this.battleEnemyRig) {
      const lx = Math.sin(this.battleAnim.enemyLunge * Math.PI) * 2.2;
      const sx = Math.sin(this.elapsed * 55) * this.battleAnim.enemyShake * 0.35;
      this.battleEnemyRig.root.position.set(4.8 - lx + sx, 0, -2.4 + lx * 0.5);
      animateCreatureRig(this.battleEnemyRig, this.elapsed, 0.2, Math.sin(this.battleAnim.enemyLunge * Math.PI));
    }

    // Capture Sphere arc & shake animation
    if (this.battleAnim.sphereActive) {
      this.battleAnim.sphereTime += dt;
      if (this.battleAnim.spherePhase === 'arc') {
        const t = Math.min(1, this.battleAnim.sphereTime / 0.65);
        const sx = THREE.MathUtils.lerp(-4.0, 4.8, t);
        const sz = THREE.MathUtils.lerp(2.2, -2.4, t);
        const sy = 1.4 + Math.sin(t * Math.PI) * 5.2;
        this.battleSphere.position.set(sx, sy, sz);
        this.battleSphere.rotation.x += dt * 14;
      } else {
        this.battleSphere.position.set(4.8, 0.45, -2.4);
        this.battleSphere.rotation.z = Math.sin(this.elapsed * 16) * 0.45;
      }
    }

    // Update elemental VFX particles
    for (let i = this.battleParticles.length - 1; i >= 0; i--) {
      const p = this.battleParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.battleGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.battleParticles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale0 * fade);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = fade;
    }

    // Cinematic Sword & Shield style gently sweeping battle camera
    const sway = Math.sin(this.elapsed * 0.45) * 1.4;
    const shakeX = (Math.random() - 0.5) * this.battleAnim.camShake;
    const shakeY = (Math.random() - 0.5) * this.battleAnim.camShake;
    this.camera.position.set(-10.2 + sway * 0.5 + shakeX, 145.6 + shakeY, 9.8);
    this.camera.lookAt(1.6, 141.3, -0.8);
  }

  private findNearestPrompt(): WorldPrompt | null {
    if (this.mode !== 'explore') return null;
    let best: { dist: number; prompt: WorldPrompt } | null = null;
    const tryAdd = (
      x: number,
      z: number,
      maxDist: number,
      p: Omit<WorldPrompt, 'screenX' | 'screenY'>
    ) => {
      const d = Math.hypot(this.playerX - x, this.playerZ - z);
      if (d <= maxDist && (!best || d < best.dist)) {
        _vec3.set(x, groundHeightAt(x, z) + 2.6, z).project(this.camera);
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        best = {
          dist: d,
          prompt: {
            ...p,
            screenX: (_vec3.x * 0.5 + 0.5) * w,
            screenY: (-_vec3.y * 0.5 + 0.5) * h,
          },
        };
      }
    };

    for (const npc of NPCS) {
      tryAdd(npc.position.x, npc.position.z, 5.2, {
        label: npc.name,
        sublabel: npc.role === 'leader' ? 'Challenge Arena' : npc.role === 'healer' ? 'Heal Team' : npc.role === 'merchant' ? 'Open Shop' : 'Talk',
        actionType: 'npc',
        id: npc.id,
      });
    }
    for (const f of this.world.fountainPositions) {
      tryAdd(f.x, f.z, 5.5, {
        label: 'Healing Fountain',
        sublabel: 'Restore entire team',
        actionType: 'heal',
        id: 'fountain',
      });
    }
    tryAdd(this.world.shrinePos.x, this.world.shrinePos.z, 7.5, {
      label: 'Astral Shrine',
      sublabel: 'Awaken Legendary Guardian',
      actionType: 'shrine',
      id: 'shrine',
    });
    tryAdd(this.world.stadiumGatePos.x, this.world.stadiumGatePos.z, 9.0, {
      label: 'Solis Crown Stadium',
      sublabel: this.crests.length >= 8 ? 'Enter Championship' : `${this.crests.length}/8 Crests required`,
      actionType: 'stadium',
      id: 'stadium',
    });
    for (const w of this.wildEntities) {
      const sp = CREATURE_MAP[w.speciesId];
      tryAdd(w.x, w.z, 6.2, {
        label: `${sp.name} Lv.${w.level}`,
        sublabel: sp.rarity === 'Legendary' ? 'Challenge Guardian' : 'Start Battle',
        actionType: 'creature',
        id: w.uid,
      });
    }

    return best ? (best as { dist: number; prompt: WorldPrompt }).prompt : null;
  }

  private emitState(force: boolean): void {
    if (!force && this.elapsed - this.lastEmitTime < 0.12) return;
    this.lastEmitTime = this.elapsed;

    const nearbyCreatures = this.wildEntities
      .filter((w) => Math.hypot(w.x - this.playerX, w.z - this.playerZ) < 65)
      .map((w) => ({
        id: w.uid,
        x: w.x,
        z: w.z,
        type: CREATURE_MAP[w.speciesId].type,
        isLegendary: CREATURE_MAP[w.speciesId].rarity === 'Legendary',
      }));

    this.onState({
      mode: this.mode,
      region: getRegionAt(this.playerX, this.playerZ),
      weather: this.currentWeather,
      timeOfDay: this.timeOfDay,
      playerPos: { x: this.playerX, z: this.playerZ, yaw: this.playerYaw },
      playerLevel: this.playerLevel,
      playerXp: this.playerXp,
      playerXpToNext: 120 + this.playerLevel * 85,
      gold: this.gold,
      crests: [...this.crests],
      isChampion: this.isChampion,
      party: this.party.map((c) => ({ ...c, moves: c.moves.map((m) => ({ ...m })) })),
      box: this.box.map((c) => ({ ...c })),
      inventory: { ...this.inventory },
      seenIds: [...this.seenIds],
      caughtIds: [...this.caughtIds],
      completedQuests: [...this.completedQuests],
      activeQuestIds: [...this.activeQuestIds],
      defeatedNpcIds: [...this.defeatedNpcIds],
      visitedRegions: [...this.visitedRegions],
      customization: { ...this.customization },
      soundEnabled: audio.isEnabled(),
      autoWeather: this.autoWeather,
      autoDayNight: this.autoDayNight,
      battle: this.battle ? { ...this.battle, log: [...this.battle.log] } : null,
      activeNpc: this.activeNpc,
      dialogueIndex: this.dialogueIndex,
      prompt: this.findNearestPrompt(),
      nearbyCreatures,
      toast: this.toast,
      evolutionQueue: [...this.evolutionQueue],
      lastSaveTime: this.lastSaveTime,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    audio.stopMusic();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('wheel', this.onWheelBound);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
