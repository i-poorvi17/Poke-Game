import { useState } from 'react';
import { Backpack, Repeat, ShieldAlert, LogOut, CircleDot } from 'lucide-react';
import { CREATURE_MAP } from '../game/creatures';
import { ELEMENT_META, getTypeMultiplier } from '../game/typeChart';
import { GameHUDState, ItemId } from '../game/types';
import { ITEM_MAP } from '../game/worldData';

function hpBarColor(pct: number): string {
  if (pct > 55) return '#22c55e';
  if (pct > 25) return '#f59e0b';
  return '#ef4444';
}

export function BattleHUD({
  state,
  onSelectMove,
  onThrowSphere,
  onUseItem,
  onSwitch,
  onRun,
  onFinish,
}: {
  state: GameHUDState;
  onSelectMove: (idx: number) => void;
  onThrowSphere: (id: ItemId) => void;
  onUseItem: (id: ItemId) => void;
  onSwitch: (partyIdx: number) => void;
  onRun: () => void;
  onFinish: () => void;
}) {
  const [subMenu, setSubMenu] = useState<'moves' | 'catch' | 'bag' | 'party'>('moves');
  const battle = state.battle;
  if (!battle) return null;

  const player = state.party[battle.playerPartyIndex];
  const enemy = battle.opponentTeam[battle.opponentIndex];
  if (!player || !enemy) return null;

  const pSp = CREATURE_MAP[player.speciesId];
  const eSp = CREATURE_MAP[enemy.speciesId];
  const pPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const ePct = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (player.xp / Math.max(1, player.xpToNext)) * 100));

  const effectiveMenu = battle.phase === 'forcedSwitch' ? 'party' : subMenu;
  const captureItems = (['sphere_basic', 'sphere_great', 'sphere_ultra'] as ItemId[]).filter(
    (id) => (state.inventory[id] ?? 0) > 0
  );
  const healItems = (['tonic', 'super_tonic', 'elixir', 'pure_drop', 'sun_berry'] as ItemId[]).filter(
    (id) => (state.inventory[id] ?? 0) > 0
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Row: Opponent Plate (top-right) & Battle Title (top-left) */}
      <div className="flex items-start justify-between gap-4">
        <div className="hud-surface rounded-xl px-4 py-2.5 text-white">
          <div className="text-xs text-amber-300 font-medium">{battle.opponentTitle}</div>
          <div className="font-display font-bold text-lg leading-tight">{battle.opponentName}</div>
          {battle.opponentTeam.length > 1 && (
            <div className="text-xs text-slate-300 font-mono-num mt-0.5">
              Team {battle.opponentTeam.length - battle.opponentIndex} / {battle.opponentTeam.length} left
            </div>
          )}
        </div>

        <div className="hud-surface rounded-xl px-4 py-3 w-64 sm:w-72 text-white">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display font-bold text-base truncate">
              {enemy.shiny ? '★ ' : ''}{eSp.name}
            </span>
            <span className="font-mono-num text-xs text-slate-300">Lv.{enemy.level}</span>
          </div>
          <div className="flex items-center gap-2 text-xs mt-0.5 text-slate-300">
            <span style={{ color: ELEMENT_META[eSp.type].color }}>{eSp.type}</span>
            {eSp.secondaryType && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: ELEMENT_META[eSp.secondaryType].color }}>{eSp.secondaryType}</span>
              </>
            )}
            {enemy.status !== 'None' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-semibold">{enemy.status}</span>
              </>
            )}
          </div>
          <div className="mt-2 h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${ePct}%`, backgroundColor: hpBarColor(ePct) }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono-num text-slate-300 mt-1">
            <span>HP</span>
            <span>{enemy.hp} / {enemy.maxHp}</span>
          </div>
        </div>
      </div>

      {/* Bottom Area: Player Plate + Combat Log + Command Tray */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3 pointer-events-auto">
        {/* Left: Player Creature Plate + Log */}
        <div className="flex flex-col gap-2 w-full lg:w-[340px]">
          <div className="hud-surface rounded-xl px-4 py-3 text-white">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display font-bold text-base truncate">
                {player.shiny ? '★ ' : ''}{pSp.name}
              </span>
              <span className="font-mono-num text-xs text-slate-300">Lv.{player.level}</span>
            </div>
            <div className="flex items-center gap-2 text-xs mt-0.5 text-slate-300">
              <span style={{ color: ELEMENT_META[pSp.type].color }}>{pSp.type}</span>
              {pSp.secondaryType && (
                <>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: ELEMENT_META[pSp.secondaryType].color }}>{pSp.secondaryType}</span>
                </>
              )}
              {player.status !== 'None' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-semibold">{player.status}</span>
                </>
              )}
            </div>
            <div className="mt-2 h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pPct}%`, backgroundColor: hpBarColor(pPct) }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono-num text-slate-300 mt-1">
              <span>HP</span>
              <span>{player.hp} / {player.maxHp}</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-sky-400 transition-all duration-300" style={{ width: `${xpPct}%` }} />
            </div>
          </div>

          <div className="hud-surface rounded-xl px-3.5 py-2.5 text-xs text-slate-100 space-y-1 min-h-[68px]">
            {battle.log.map((line, i) => (
              <p key={i} className={i === battle.log.length - 1 ? 'text-white font-medium' : 'text-slate-400'}>
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Right: Command / Move Tray */}
        <div className="hud-surface rounded-2xl p-3.5 w-full lg:w-[520px] text-white">
          {battle.phase === 'result' ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2">
              <div>
                <h3 className="font-display text-2xl font-bold text-amber-300">
                  {battle.outcome === 'caught'
                    ? 'Creature Captured!'
                    : battle.outcome === 'win'
                      ? 'Victory!'
                      : battle.outcome === 'fled'
                        ? 'Escaped Safely'
                        : 'Defeated'}
                </h3>
                <p className="text-xs text-slate-200 mt-1 font-mono-num">
                  {battle.xpEarned ? `+${battle.xpEarned} XP  ` : ''}
                  {battle.goldEarned ? `· +${battle.goldEarned} Coins  ` : ''}
                  {battle.crestEarned ? `· Earned ${battle.crestEarned}` : ''}
                </p>
              </div>
              <button
                onClick={onFinish}
                className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              {/* Action Tabs */}
              {battle.phase !== 'forcedSwitch' && (
                <div className="flex items-center gap-1.5 mb-2.5">
                  <button
                    onClick={() => setSubMenu('moves')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                      effectiveMenu === 'moves' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Moves
                  </button>
                  {battle.canCatch && (
                    <button
                      onClick={() => setSubMenu('catch')}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                        effectiveMenu === 'catch' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <CircleDot className="w-3.5 h-3.5" />
                      Catch
                    </button>
                  )}
                  <button
                    onClick={() => setSubMenu('bag')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                      effectiveMenu === 'bag' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    Bag
                  </button>
                  <button
                    onClick={() => setSubMenu('party')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                      effectiveMenu === 'party' ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Switch
                  </button>
                  {battle.canRun && (
                    <button
                      onClick={onRun}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
                      aria-label="Run from battle"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {effectiveMenu === 'moves' && (
                <div className="grid grid-cols-2 gap-2">
                  {player.moves.map((m, idx) => {
                    const meta = ELEMENT_META[m.type];
                    const mult = m.power > 0 ? getTypeMultiplier(m.type, eSp.type, eSp.secondaryType) : 1;
                    const disabled = battle.phase !== 'choose' || m.currentPp <= 0;
                    return (
                      <button
                        key={m.id}
                        disabled={disabled}
                        onClick={() => onSelectMove(idx)}
                        className="rounded-xl p-2.5 text-left border transition-transform active:scale-98 disabled:opacity-45 cursor-pointer"
                        style={{
                          backgroundColor: meta.bg,
                          borderColor: meta.border,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-white truncate">{m.name}</span>
                          <span className="font-mono-num text-[11px] text-slate-200">{m.currentPp}/{m.pp}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] mt-1">
                          <span style={{ color: meta.color }}>
                            {m.type} · {m.power > 0 ? `Pwr ${m.power}` : m.category}
                          </span>
                          {mult > 1.2 && <span className="text-amber-300 font-semibold">Super</span>}
                          {mult < 0.85 && <span className="text-slate-400">Weak</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {effectiveMenu === 'catch' && (
                <div className="grid grid-cols-3 gap-2">
                  {captureItems.length === 0 ? (
                    <div className="col-span-3 text-center text-xs text-slate-300 py-5">
                      No Capture Spheres left. Visit a merchant in Meadowbrook or Solis Capital.
                    </div>
                  ) : (
                    captureItems.map((id) => {
                      const def = ITEM_MAP[id];
                      return (
                        <button
                          key={id}
                          disabled={battle.phase !== 'choose'}
                          onClick={() => {
                            setSubMenu('moves');
                            onThrowSphere(id);
                          }}
                          className="rounded-xl p-3 bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-left cursor-pointer disabled:opacity-45"
                        >
                          <div className="w-4 h-4 rounded-full mb-1.5" style={{ backgroundColor: def.color }} />
                          <div className="font-display font-bold text-xs">{def.name}</div>
                          <div className="text-[11px] text-slate-300 font-mono-num">
                            ×{state.inventory[id]} · {def.catchBonus}×
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {effectiveMenu === 'bag' && (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto solis-scroll">
                  {healItems.length === 0 ? (
                    <div className="col-span-2 text-center text-xs text-slate-300 py-5">
                      No healing items left.
                    </div>
                  ) : (
                    healItems.map((id) => {
                      const def = ITEM_MAP[id];
                      return (
                        <button
                          key={id}
                          disabled={battle.phase !== 'choose'}
                          onClick={() => {
                            setSubMenu('moves');
                            onUseItem(id);
                          }}
                          className="rounded-xl p-2.5 bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-left cursor-pointer"
                        >
                          <div className="flex justify-between text-xs font-bold">
                            <span>{def.name}</span>
                            <span className="font-mono-num text-emerald-300">×{state.inventory[id]}</span>
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5 truncate">{def.description}</div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {effectiveMenu === 'party' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {state.party.map((c, idx) => {
                    const sp = CREATURE_MAP[c.speciesId];
                    const active = idx === battle.playerPartyIndex;
                    const fainted = c.hp <= 0;
                    return (
                      <button
                        key={c.uid}
                        disabled={active || fainted}
                        onClick={() => {
                          setSubMenu('moves');
                          onSwitch(idx);
                        }}
                        className={`rounded-xl p-2.5 text-left border cursor-pointer disabled:opacity-45 ${
                          active ? 'bg-slate-800 border-amber-400' : 'bg-slate-800/80 border-slate-700 hover:border-sky-400'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{sp.name}</div>
                        <div className="text-[11px] font-mono-num text-slate-300">
                          Lv.{c.level} · {c.hp}/{c.maxHp}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
