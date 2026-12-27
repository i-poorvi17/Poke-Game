import { X, Compass, Award } from 'lucide-react';
import { GameHUDState, RegionId } from '../game/types';
import { ARENAS, REGIONS, WORLD_HALF_SIZE } from '../game/worldData';

function toMapCoord(x: number, z: number): { mx: number; my: number } {
  const mx = ((x + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
  const my = ((z + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 100;
  return { mx, my };
}

export function WorldMapModal({
  state,
  onFastTravel,
  onClose,
}: {
  state: GameHUDState;
  onFastTravel: (id: RegionId) => void;
  onClose: () => void;
}) {
  const p = toMapCoord(state.playerPos.x, state.playerPos.z);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70">
      <div className="hud-surface rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col text-white overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/70">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold">Atlas of Solis</h2>
            <span className="text-xs text-slate-400">Click any region to fast travel</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-[1.4fr_1fr] gap-4 p-5 overflow-y-auto solis-scroll">
          {/* Interactive Illustrated Continent SVG */}
          <div className="relative aspect-square w-full rounded-xl bg-slate-900 border border-slate-700 overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Background ocean */}
              <rect width="100" height="100" fill="#17253d" />
              <ellipse cx="50" cy="48" rx="44" ry="44" fill="#2a4337" />

              {/* Biome discs */}
              {REGIONS.map((r) => {
                const c = toMapCoord(r.center.x, r.center.z);
                const rad = (r.radius / (WORLD_HALF_SIZE * 2)) * 100;
                return (
                  <circle
                    key={r.id}
                    cx={c.mx}
                    cy={c.my}
                    r={rad * 1.1}
                    fill={`#${r.groundColor.toString(16).padStart(6, '0')}`}
                    opacity={0.78}
                    className="cursor-pointer hover:opacity-100 transition-opacity"
                    onClick={() => onFastTravel(r.id)}
                  />
                );
              })}

              {/* Main road guides */}
              <g stroke="#e7e5e4" strokeWidth="1.1" strokeOpacity="0.6" strokeDasharray="2 1">
                <line x1="50" y1="69" x2="50" y2="47" />
                <line x1="50" y1="47" x2="50" y2="16" />
                <line x1="50" y1="66" x2="26" y2="59" />
                <line x1="50" y1="66" x2="74" y2="61" />
                <line x1="45" y1="47" x2="24" y2="35" />
                <line x1="55" y1="47" x2="76" y2="35" />
                <line x1="31" y1="16" x2="71" y2="16" />
              </g>

              {/* Arena markers */}
              {ARENAS.map((a) => {
                const pos = toMapCoord(a.position.x, a.position.z);
                const won = state.crests.includes(a.id);
                return (
                  <g key={a.id}>
                    <circle
                      cx={pos.mx}
                      cy={pos.my}
                      r={won ? 2.4 : 1.9}
                      fill={won ? '#fde047' : `#${a.color.toString(16).padStart(6, '0')}`}
                      stroke="#0f172a"
                      strokeWidth="0.6"
                    />
                  </g>
                );
              })}

              {/* Player beacon */}
              <circle cx={p.mx} cy={p.my} r="2.6" fill="#ffffff" stroke="#ef4444" strokeWidth="1.2" />
            </svg>
          </div>

          {/* Fast Travel Directory */}
          <div className="space-y-2">
            {REGIONS.map((r) => {
              const isCurrent = state.region.id === r.id;
              const visited = state.visitedRegions.includes(r.id);
              const lockedStadium = r.id === 'champion_stadium' && state.crests.length < 8;
              return (
                <button
                  key={r.id}
                  onClick={() => onFastTravel(r.id)}
                  className={`w-full rounded-xl p-3 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isCurrent ? 'bg-slate-800 border-amber-400' : 'bg-slate-900/80 border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="font-display font-bold text-sm flex items-center gap-1.5">
                      {r.name}
                      {r.id === 'champion_stadium' && <Award className="w-3.5 h-3.5 text-amber-300" />}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {r.subtitle} · Lv.{r.levelRange[0]}–{r.levelRange[1]}
                      {lockedStadium ? ` · Needs 8 Crests` : visited ? ' · Visited' : ''}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber-300 shrink-0">
                    {isCurrent ? 'Here' : 'Travel'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
