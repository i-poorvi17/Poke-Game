import { useState } from 'react';
import { X, Award, Volume2, VolumeX, Save } from 'lucide-react';
import { CREATURE_MAP, CREATURES } from '../game/creatures';
import { ELEMENT_META } from '../game/typeChart';
import { GameHUDState, ItemId, MenuTab, WeatherType } from '../game/types';
import { ARENAS, ITEM_MAP, ITEMS, QUESTS } from '../game/worldData';

export function MenuModal({
  state,
  initialTab,
  onClose,
  onSetLead,
  onPartyToBox,
  onBoxToParty,
  onUseItem,
  onBuyItem,
  onSave,
  onToggleSound,
  onSetWeather,
  onSetTime,
}: {
  state: GameHUDState;
  initialTab: MenuTab;
  onClose: () => void;
  onSetLead: (uid: string) => void;
  onPartyToBox: (uid: string) => void;
  onBoxToParty: (uid: string) => void;
  onUseItem: (itemId: ItemId, creatureUid: string) => void;
  onBuyItem: (itemId: ItemId) => void;
  onSave: () => void;
  onToggleSound: () => void;
  onSetWeather: (w: WeatherType | 'auto') => void;
  onSetTime: (h: number | 'auto') => void;
}) {
  const [tab, setTab] = useState<MenuTab>(initialTab);
  const [selectedItem, setSelectedItem] = useState<ItemId | null>(null);

  const tabs: Array<{ id: MenuTab; label: string }> = [
    { id: 'party', label: 'Party' },
    { id: 'bag', label: 'Bag & Shop' },
    { id: 'codex', label: `Codex (${state.caughtIds.length}/32)` },
    { id: 'quests', label: `Quests & Crests (${state.crests.length}/8)` },
    { id: 'settings', label: 'World' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65">
      <div className="hud-surface rounded-2xl w-full max-w-4xl max-h-[86vh] flex flex-col text-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-700/70">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  tab === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono-num text-xs text-amber-300">{state.gold} Coins</span>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto solis-scroll flex-1">
          {tab === 'party' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-3">
                  Active Party ({state.party.length}/6)
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {state.party.map((c, idx) => {
                    const sp = CREATURE_MAP[c.speciesId];
                    const meta = ELEMENT_META[sp.type];
                    const pct = Math.max(0, Math.min(100, (c.hp / Math.max(1, c.maxHp)) * 100));
                    return (
                      <div key={c.uid} className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5">
                        <div className="flex items-baseline justify-between">
                          <span className="font-display font-bold text-base">
                            {c.shiny ? '★ ' : ''}{sp.name}
                          </span>
                          <span className="font-mono-num text-xs text-slate-300">Lv.{c.level}</span>
                        </div>
                        <div className="text-xs mt-0.5 flex items-center gap-1.5 text-slate-300">
                          <span style={{ color: meta.color }}>{sp.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sp.personality}</span>
                          {idx === 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300 font-semibold">Lead</span>
                            </>
                          )}
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex justify-between text-[11px] font-mono-num text-slate-300 mt-1">
                          <span>HP {c.hp}/{c.maxHp}</span>
                          <span>ATK {c.attack} · DEF {c.defense} · SPD {c.speed}</span>
                        </div>
                        <div className="flex gap-2 mt-3">
                          {idx > 0 && (
                            <button
                              onClick={() => onSetLead(c.uid)}
                              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-amber-400/90 text-slate-950 hover:bg-amber-300 cursor-pointer"
                            >
                              Set Lead
                            </button>
                          )}
                          {state.party.length > 1 && (
                            <button
                              onClick={() => onPartyToBox(c.uid)}
                              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                            >
                              Store
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2">
                  Sanctuary Box ({state.box.length})
                </h3>
                {state.box.length === 0 ? (
                  <p className="text-xs text-slate-400">Extra caught creatures are kept safe here.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {state.box.map((c) => {
                      const sp = CREATURE_MAP[c.speciesId];
                      return (
                        <div key={c.uid} className="rounded-xl bg-slate-900/75 border border-slate-700/70 p-3">
                          <div className="font-display font-bold text-sm">{sp.name}</div>
                          <div className="text-xs text-slate-300 font-mono-num">
                            Lv.{c.level} · {sp.type}
                          </div>
                          <button
                            onClick={() => onBoxToParty(c.uid)}
                            className="mt-2 w-full py-1.5 text-xs font-semibold rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                          >
                            Add to Party
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'bag' && (
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-3">Your Pack</h3>
                <div className="space-y-2">
                  {ITEMS.map((item) => {
                    const qty = state.inventory[item.id] ?? 0;
                    const usable = item.category !== 'Capture' && qty > 0;
                    return (
                      <div key={item.id} className="rounded-xl bg-slate-900/85 border border-slate-700/70 p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.name}
                            <span className="font-mono-num text-xs text-slate-400">×{qty}</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                        </div>
                        {usable && (
                          <button
                            onClick={() => setSelectedItem(selectedItem === item.id ? null : item.id)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer shrink-0"
                          >
                            Use
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {selectedItem && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-800 border border-amber-400/50">
                    <div className="text-xs font-semibold text-amber-300 mb-2">
                      Select creature for {ITEM_MAP[selectedItem].name}:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {state.party.map((c) => (
                        <button
                          key={c.uid}
                          onClick={() => {
                            onUseItem(selectedItem, c.uid);
                            setSelectedItem(null);
                          }}
                          className="px-3 py-1.5 text-xs rounded-lg bg-slate-900 hover:bg-slate-700 text-white cursor-pointer"
                        >
                          {CREATURE_MAP[c.speciesId].name} ({c.hp}/{c.maxHp})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-3">Solis Supply Shop</h3>
                <div className="space-y-2">
                  {ITEMS.map((item) => (
                    <div key={`shop_${item.id}`} className="rounded-xl bg-slate-900/75 border border-slate-700/70 p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">{item.name}</div>
                        <div className="text-xs text-slate-400 font-mono-num">{item.price} Coins · {item.category}</div>
                      </div>
                      <button
                        disabled={state.gold < item.price}
                        onClick={() => onBuyItem(item.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        Buy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'codex' && (
            <div>
              <p className="text-xs text-slate-300 mb-4 font-mono-num">
                Seen {state.seenIds.length}/32 · Caught {state.caughtIds.length}/32
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {CREATURES.map((sp) => {
                  const caught = state.caughtIds.includes(sp.id);
                  const seen = state.seenIds.includes(sp.id);
                  const meta = ELEMENT_META[sp.type];
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-xl p-3 border ${
                        caught
                          ? 'bg-slate-900/90 border-slate-600'
                          : seen
                            ? 'bg-slate-900/60 border-slate-700/70'
                            : 'bg-slate-950/50 border-slate-800/70 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
                        <span>#{String(sp.dexNumber).padStart(2, '0')}</span>
                        <span className={caught ? 'text-emerald-300' : seen ? 'text-sky-300' : ''}>
                          {caught ? 'Caught' : seen ? 'Seen' : 'Undiscovered'}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm mt-1">
                        {seen || caught ? sp.name : 'Unknown'}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: meta.color }}>
                        {sp.type}{sp.secondaryType ? ` / ${sp.secondaryType}` : ''} · {sp.rarity}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-300" />
                  Elemental Arena Crests ({state.crests.length}/8)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ARENAS.map((a) => {
                    const earned = state.crests.includes(a.id);
                    const meta = ELEMENT_META[a.element];
                    return (
                      <div
                        key={a.id}
                        className={`rounded-xl p-3 border ${
                          earned ? 'bg-slate-800/95 border-amber-400/70' : 'bg-slate-900/60 border-slate-700/60 opacity-75'
                        }`}
                      >
                        <div className="text-xs font-semibold" style={{ color: meta.color }}>
                          {a.element} · Lv.{a.recommendedLevel}
                        </div>
                        <div className="font-display font-bold text-sm mt-0.5">{a.crestName}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Leader {a.leaderName} · {earned ? 'Earned' : 'Unclaimed'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-3">Storyline & Side Quests</h3>
                <div className="space-y-2.5">
                  {QUESTS.map((q) => {
                    const done = state.completedQuests.includes(q.id);
                    const active = state.activeQuestIds.includes(q.id);
                    return (
                      <div key={q.id} className="rounded-xl bg-slate-900/80 border border-slate-700/70 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm">{q.title}</span>
                          <span className={`text-xs font-semibold ${done ? 'text-emerald-300' : active ? 'text-amber-300' : 'text-slate-400'}`}>
                            {q.type} · {done ? 'Completed' : active ? 'Active' : 'Upcoming'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{q.summary}</p>
                        <p className="text-[11px] text-slate-400 mt-1.5 font-mono-num">
                          Goal: {q.targetText} · Reward: {q.rewardGold} Coins
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="max-w-lg space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold mb-2">Audio & Save</h3>
                <div className="flex gap-3">
                  <button
                    onClick={onToggleSound}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium cursor-pointer"
                  >
                    {state.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-rose-300" />}
                    {state.soundEnabled ? 'Audio On' : 'Audio Muted'}
                  </button>
                  <button
                    onClick={onSave}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Save Progress
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2">Weather Override</h3>
                <div className="flex flex-wrap gap-2">
                  {(['auto', 'Clear', 'Rain', 'Fog', 'Snow', 'Heatwave'] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => onSetWeather(w)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        (w === 'auto' && state.autoWeather) || (!state.autoWeather && state.weather === w)
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {w === 'auto' ? 'Auto by Region' : w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2">Time of Day</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Auto Cycle', val: 'auto' as const },
                    { label: 'Dawn (06:30)', val: 6.5 },
                    { label: 'Noon (12:00)', val: 12 },
                    { label: 'Sunset (18:15)', val: 18.25 },
                    { label: 'Night (22:30)', val: 22.5 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => onSetTime(opt.val)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        (opt.val === 'auto' && state.autoDayNight)
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
