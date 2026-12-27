import { useState } from 'react';
import { Play, RotateCcw, ArrowRight, ChevronLeft } from 'lucide-react';
import { CREATURE_MAP, STARTER_IDS } from '../game/creatures';
import { ELEMENT_META } from '../game/typeChart';
import { PlayerCustomization } from '../game/types';

const SKIN_SWATCHES = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
const HAIR_SWATCHES = ['#1e293b', '#7c2d12', '#b45309', '#f59e0b', '#e11d48', '#4f46e5'];
const OUTFIT_SWATCHES = ['#e11d48', '#0284c7', '#16a34a', '#7c3aed', '#f59e0b', '#0f172a'];

export function TitleOverlay({
  hasSave,
  onNewJourney,
  onContinue,
}: {
  hasSave: boolean;
  onNewJourney: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between py-12 px-6">
      <div className="flex flex-col items-center text-center mt-6">
        <p className="text-xs font-semibold tracking-[0.26em] uppercase text-amber-300 drop-shadow">
          Open-World 3D Creature RPG
        </p>
        <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(2,6,23,0.75)] mt-2 text-balance">
          Solis Chronicles
        </h1>
        <p className="text-sm sm:text-base text-slate-100/95 max-w-md mt-3 drop-shadow-[0_2px_12px_rgba(2,6,23,0.85)]">
          Explore 10 interconnected regions, capture 32 original creatures, conquer 8 elemental arenas, and claim the Solis Crown.
        </p>
      </div>

      <div className="pointer-events-auto flex flex-col sm:flex-row items-center gap-3 mb-4">
        <button
          onClick={onNewJourney}
          className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base shadow-[0_10px_28px_rgba(245,158,11,0.45)] transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          New Journey
        </button>
        {hasSave && (
          <button
            onClick={onContinue}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl hud-surface text-white hover:bg-slate-800/95 font-display font-semibold text-base transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Continue Save
          </button>
        )}
      </div>
    </div>
  );
}

export function CustomizeOverlay({
  initial,
  onChange,
  onSelectStarterPreview,
  onBack,
  onConfirm,
}: {
  initial: PlayerCustomization;
  onChange: (c: PlayerCustomization) => void;
  onSelectStarterPreview: (id: string) => void;
  onBack: () => void;
  onConfirm: (c: PlayerCustomization, starterId: string) => void;
}) {
  const [custom, setCustom] = useState<PlayerCustomization>(initial);
  const [starterId, setStarterId] = useState<string>('pyrofox');

  const update = (patch: Partial<PlayerCustomization>) => {
    const next = { ...custom, ...patch };
    setCustom(next);
    onChange(next);
  };

  const pickStarter = (id: string) => {
    setStarterId(id);
    onSelectStarterPreview(id);
  };

  const starter = CREATURE_MAP[starterId];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex items-end md:items-center justify-end p-4 md:p-8">
      <div className="pointer-events-auto hud-surface rounded-2xl p-5 md:p-6 w-full max-w-md max-h-[88vh] overflow-y-auto solis-scroll text-slate-50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Create Your Trainer</h2>
            <p className="text-xs text-slate-300 mt-0.5">Customize your look and choose your first partner.</p>
          </div>
          <button
            onClick={onBack}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Back to title"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        <label className="block mb-4">
          <span className="text-xs font-medium text-slate-300">Trainer Name</span>
          <input
            type="text"
            maxLength={14}
            value={custom.name}
            onChange={(e) => update({ name: e.target.value })}
            className="mt-1 w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
            placeholder="Alex"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-1.5">Hair Style</span>
            <div className="flex gap-1 bg-slate-900/80 p-1 rounded-lg">
              {(['spiky', 'short', 'long'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => update({ hairStyle: s })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    custom.hairStyle === s ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-1.5">Trainer Cap</span>
            <div className="flex gap-1 bg-slate-900/80 p-1 rounded-lg">
              <button
                onClick={() => update({ hat: true })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  custom.hat ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                On
              </button>
              <button
                onClick={() => update({ hat: false })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  !custom.hat ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Off
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-3 mb-5">
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-1.5">Skin Tone</span>
            <div className="flex gap-2">
              {SKIN_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => update({ skinTone: c })}
                  className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                    custom.skinTone === c ? 'border-amber-400 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Skin tone ${c}`}
                />
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-1.5">Hair Color</span>
            <div className="flex gap-2">
              {HAIR_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => update({ hairColor: c })}
                  className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                    custom.hairColor === c ? 'border-amber-400 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Hair color ${c}`}
                />
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-1.5">Jacket Color</span>
            <div className="flex gap-2">
              {OUTFIT_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => update({ outfitColor: c })}
                  className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                    custom.outfitColor === c ? 'border-amber-400 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Jacket color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-700/70 pt-4 mb-5">
          <span className="text-xs font-medium text-slate-300 block mb-2">Choose Partner Creature</span>
          <div className="grid grid-cols-3 gap-2">
            {STARTER_IDS.map((id) => {
              const sp = CREATURE_MAP[id];
              const meta = ELEMENT_META[sp.type];
              const active = starterId === id;
              return (
                <button
                  key={id}
                  onClick={() => pickStarter(id)}
                  className={`rounded-xl p-2.5 text-left transition-colors cursor-pointer border ${
                    active ? 'bg-slate-800 border-amber-400' : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-display font-bold text-white">{sp.name}</div>
                  <div className="text-xs mt-0.5 font-medium" style={{ color: meta.color }}>
                    {sp.type}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
            {starter.description}
          </p>
        </div>

        <button
          onClick={() => onConfirm({ ...custom, name: custom.name.trim() || 'Alex' }, starterId)}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-transform active:scale-98 cursor-pointer"
        >
          Begin Adventure
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
