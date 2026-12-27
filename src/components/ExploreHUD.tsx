import { useState } from 'react';
import {
  Users,
  Backpack,
  BookOpen,
  ScrollText,
  Compass,
  Save,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Trophy,
  Sun,
  Moon,
  CloudRain,
  Snowflake,
  CloudFog,
  Flame,
} from 'lucide-react';
import { CREATURE_MAP } from '../game/creatures';
import { ELEMENT_META } from '../game/typeChart';
import { GameHUDState, MenuTab } from '../game/types';
import { ARENAS, QUEST_MAP, WORLD_HALF_SIZE } from '../game/worldData';

function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function ExploreHUD({
  state,
  onOpenMenu,
  onOpenMap,
  onSave,
  onToggleSound,
  onInteract,
  onAdvanceDialogue,
  onCloseDialogue,
  onConfirmEvolution,
  onDismissVictory,
  onTouchMove,
  onJump,
}: {
  state: GameHUDState;
  onOpenMenu: (tab: MenuTab) => void;
  onOpenMap: () => void;
  onSave: () => void;
  onToggleSound: () => void;
  onInteract: () => void;
  onAdvanceDialogue: () => void;
  onCloseDialogue: () => void;
  onConfirmEvolution: () => void;
  onDismissVictory: () => void;
  onTouchMove: (x: number, y: number) => void;
  onJump: () => void;
}) {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const activeQuest = state.activeQuestIds
    .map((id) => QUEST_MAP[id])
    .find((q) => q && !state.completedQuests.includes(q.id));

  const isNight = state.timeOfDay < 6 || state.timeOfDay > 19;
  const WeatherIcon =
    state.weather === 'Rain'
      ? CloudRain
      : state.weather === 'Snow'
        ? Snowflake
        : state.weather === 'Fog'
          ? CloudFog
          : state.weather === 'Heatwave'
            ? Flame
            : isNight
              ? Moon
              : Sun;

  return (
    <>
      {/* Top-Left Compact Region & Active Goal Readout */}
      {state.mode === 'explore' && (
        <div className="fixed top-4 left-4 z-20 pointer-events-none flex flex-col gap-1.5 max-w-xs">
          <div className="hud-surface rounded-xl px-3.5 py-2 text-white">
            <div className="font-display font-bold text-base leading-tight">{state.region.name}</div>
            <div className="flex items-center gap-2 text-[11px] text-slate-300 mt-0.5 font-mono-num">
              <WeatherIcon className="w-3.5 h-3.5 text-amber-300" />
              <span>{state.weather}</span>
              <span aria-hidden="true">·</span>
              <span>{formatClock(state.timeOfDay)}</span>
              <span aria-hidden="true">·</span>
              <span>Crests {state.crests.length}/8</span>
            </div>
          </div>
          {activeQuest && (
            <div className="hud-surface rounded-lg px-3 py-1.5 text-[11px] text-slate-200">
              <span className="text-amber-300 font-semibold">Goal: </span>
              {activeQuest.targetText}
            </div>
          )}
        </div>
      )}

      {/* Top-Right Compact Radar Minimap (click to open World Map) */}
      {state.mode === 'explore' && (
        <button
          onClick={onOpenMap}
          className="fixed top-4 right-4 z-20 hud-surface rounded-xl p-1.5 w-28 h-28 cursor-pointer hover:border-amber-400 transition-colors"
          aria-label="Open World Map"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full rounded-lg bg-slate-900">
            <circle cx="50" cy="50" r="46" fill="#23372d" />
            {ARENAS.map((a) => {
              const mx = ((a.position.x + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
              const my = ((a.position.z + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
              return (
                <circle
                  key={a.id}
                  cx={mx}
                  cy={my}
                  r={state.crests.includes(a.id) ? 3.2 : 2.5}
                  fill={state.crests.includes(a.id) ? '#fde047' : `#${a.color.toString(16).padStart(6, '0')}`}
                />
              );
            })}
            {state.nearbyCreatures.slice(0, 14).map((cr) => {
              const mx = ((cr.x + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
              const my = ((cr.z + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
              return (
                <circle
                  key={cr.id}
                  cx={mx}
                  cy={my}
                  r={cr.isLegendary ? 3 : 1.7}
                  fill={cr.isLegendary ? '#f0abfc' : ELEMENT_META[cr.type].color}
                />
              );
            })}
            <circle
              cx={((state.playerPos.x + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100}
              cy={((state.playerPos.z + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100}
              r="3.2"
              fill="#ffffff"
              stroke="#ef4444"
              strokeWidth="1.4"
            />
          </svg>
          <span className="sr-only">Map</span>
        </button>
      )}

      {/* Floating Screen-Space Interaction Prompt */}
      {state.mode === 'explore' && state.prompt && (
        <button
          onClick={onInteract}
          style={{
            left: Math.max(90, Math.min(window.innerWidth - 90, state.prompt.screenX)),
            top: Math.max(70, Math.min(window.innerHeight - 130, state.prompt.screenY)),
          }}
          className="fixed z-20 -translate-x-1/2 -translate-y-full hud-surface rounded-xl px-3.5 py-2 text-left text-white hover:border-amber-400 cursor-pointer flex items-center gap-2.5"
        >
          <span className="w-6 h-6 rounded-md bg-amber-400 text-slate-950 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
            E
          </span>
          <div>
            <div className="font-display font-bold text-xs leading-tight whitespace-nowrap">
              {state.prompt.label}
            </div>
            {state.prompt.sublabel && (
              <div className="text-[10px] text-slate-300 leading-tight whitespace-nowrap">
                {state.prompt.sublabel}
              </div>
            )}
          </div>
        </button>
      )}

      {/* Toast Notification */}
      {state.toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none hud-surface rounded-xl px-4 py-2 text-xs sm:text-sm font-medium text-amber-200 max-w-md text-center">
          {state.toast}
        </div>
      )}

      {/* Collapsible Unified Bottom Action Dock */}
      {state.mode === 'explore' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[95vw]">
          <button
            onClick={() => setDockCollapsed(!dockCollapsed)}
            className="mb-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full hud-surface text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {dockCollapsed ? 'Show Controls' : 'Hide HUD'}
          </button>

          {!dockCollapsed && (
            <div className="hud-surface rounded-2xl px-2.5 py-2 flex items-center gap-1 overflow-x-auto max-w-full">
              {[
                { label: 'Party', icon: Users, action: () => onOpenMenu('party') },
                { label: 'Bag', icon: Backpack, action: () => onOpenMenu('bag') },
                { label: 'Codex', icon: BookOpen, action: () => onOpenMenu('codex') },
                { label: 'Quests', icon: ScrollText, action: () => onOpenMenu('quests') },
                { label: 'Map', icon: Compass, action: onOpenMap },
                { label: 'Save', icon: Save, action: onSave },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={btn.action}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-100 hover:bg-slate-800 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <btn.icon className="w-3.5 h-3.5 text-amber-300" />
                  {btn.label}
                </button>
              ))}
              <button
                onClick={onToggleSound}
                className="p-2 rounded-xl text-slate-200 hover:bg-slate-800 cursor-pointer"
                aria-label="Toggle sound"
              >
                {state.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-rose-300" />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Subtle Desktop Control Hint */}
      {state.mode === 'explore' && !dockCollapsed && (
        <div className="hidden lg:flex fixed bottom-5 left-4 z-10 pointer-events-none text-[11px] text-slate-200/85 drop-shadow-[0_2px_6px_rgba(2,6,23,0.9)] gap-3">
          <span>WASD Move</span>
          <span>Shift Sprint</span>
          <span>Space Jump</span>
          <span>Drag Orbit</span>
          <span>E Interact</span>
        </div>
      )}

      {/* Responsive Touch Controls (mobile/tablet only) */}
      {state.mode === 'explore' && (
        <div className="flex lg:hidden fixed bottom-20 inset-x-4 z-20 justify-between pointer-events-none">
          <div className="pointer-events-auto grid grid-cols-3 gap-1 w-28">
            <div />
            <button
              onPointerDown={() => onTouchMove(0, -1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface rounded-lg h-9 text-xs font-bold text-white"
            >
              ↑
            </button>
            <div />
            <button
              onPointerDown={() => onTouchMove(-1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface rounded-lg h-9 text-xs font-bold text-white"
            >
              ←
            </button>
            <button
              onPointerDown={() => onTouchMove(0, 1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface rounded-lg h-9 text-xs font-bold text-white"
            >
              ↓
            </button>
            <button
              onPointerDown={() => onTouchMove(1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface rounded-lg h-9 text-xs font-bold text-white"
            >
              →
            </button>
          </div>
          <div className="pointer-events-auto flex flex-col gap-2">
            <button
              onClick={onInteract}
              className="hud-surface rounded-xl px-4 py-2 text-xs font-bold text-amber-300"
            >
              Act
            </button>
            <button
              onClick={onJump}
              className="hud-surface rounded-xl px-4 py-2 text-xs font-bold text-white"
            >
              Jump
            </button>
          </div>
        </div>
      )}

      {/* Dialogue Overlay */}
      {state.mode === 'dialogue' && state.activeNpc && (
        <div className="fixed inset-x-4 bottom-6 z-30 flex justify-center">
          <div className="hud-surface rounded-2xl p-5 w-full max-w-2xl text-white">
            <div className="flex items-center justify-between mb-2">
              <div className="font-display font-bold text-lg text-amber-300">
                {state.activeNpc.name}
                <span className="text-xs text-slate-400 font-normal ml-2 capitalize">
                  {state.activeNpc.role}
                </span>
              </div>
              <button
                onClick={onCloseDialogue}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Skip
              </button>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed min-h-[44px]">
              {(state.defeatedNpcIds.includes(state.activeNpc.id) && state.activeNpc.postDefeatDialogue
                ? state.activeNpc.postDefeatDialogue
                : state.activeNpc.dialogue)[state.dialogueIndex] ?? ''}
            </p>
            <div className="flex justify-end mt-4">
              <button
                onClick={onAdvanceDialogue}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evolution Celebration Overlay */}
      {state.mode === 'evolution' && state.evolutionQueue.length > 0 && (
        <div className="fixed inset-x-4 bottom-8 z-30 flex justify-center">
          <div className="hud-surface rounded-2xl p-6 max-w-md w-full text-center text-white">
            <p className="text-xs text-amber-300 font-semibold uppercase tracking-widest">Evolution</p>
            <h2 className="font-display text-2xl font-bold mt-1">
              {CREATURE_MAP[state.evolutionQueue[0].fromId].name} → {CREATURE_MAP[state.evolutionQueue[0].toId].name}
            </h2>
            <p className="text-xs text-slate-300 mt-2">
              Your partner grew stronger and unlocked its next form!
            </p>
            <button
              onClick={onConfirmEvolution}
              className="mt-4 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Complete Evolution
            </button>
          </div>
        </div>
      )}

      {/* Grand Champion Victory Banner */}
      {state.mode === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75">
          <div className="hud-surface rounded-3xl p-8 max-w-lg w-full text-center text-white">
            <Trophy className="w-12 h-12 text-amber-300 mx-auto mb-3" />
            <h2 className="font-display text-4xl font-extrabold tracking-tight text-amber-300">
              Grand Champion of Solis
            </h2>
            <p className="text-sm text-slate-200 mt-3 leading-relaxed">
              Congratulations, {state.customization.name}! You conquered all 8 Elemental Arenas, stopped the Obsidian Syndicate, and won the Solis Crown Stadium Tournament.
            </p>
            <p className="font-mono-num text-xs text-slate-300 mt-4">
              Caught {state.caughtIds.length}/32 Creatures · Trainer Rank Lv.{state.playerLevel} · {state.gold} Coins
            </p>
            <button
              onClick={onDismissVictory}
              className="mt-6 px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Keep Exploring Solis
            </button>
          </div>
        </div>
      )}
    </>
  );
}
