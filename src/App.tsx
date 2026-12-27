import { useEffect, useRef, useState } from 'react';
import { BattleHUD } from './components/BattleHUD';
import { ExploreHUD } from './components/ExploreHUD';
import { MenuModal } from './components/MenuModal';
import { CustomizeOverlay, TitleOverlay } from './components/TitleAndCustomize';
import { WorldMapModal } from './components/WorldMapModal';
import { GameEngine } from './game/GameEngine';
import { hasSaveGame } from './game/storage';
import { GameHUDState, MenuTab } from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameHUDState | null>(null);
  const [menuTab, setMenuTab] = useState<MenuTab>('party');
  const [saveExists, setSaveExists] = useState<boolean>(() => hasSaveGame());

  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;
    const engine = new GameEngine(el, (nextState) => {
      setGameState(nextState);
      if (nextState.lastSaveTime) setSaveExists(true);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openMenu = (tab: MenuTab) => {
    setMenuTab(tab);
    engineRef.current?.setMode('menu');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Dedicated isolated WebGL mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {!gameState && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950 text-white">
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight">Solis Chronicles</h1>
            <p className="text-xs text-slate-400 mt-2">Loading 3D world...</p>
          </div>
        </div>
      )}

      {gameState && gameState.mode === 'title' && (
        <TitleOverlay
          hasSave={saveExists}
          onNewJourney={() => engineRef.current?.startCustomize()}
          onContinue={() => engineRef.current?.continueGame()}
        />
      )}

      {gameState && gameState.mode === 'customize' && (
        <CustomizeOverlay
          initial={gameState.customization}
          onChange={(c) => engineRef.current?.updateCustomization(c)}
          onSelectStarterPreview={(id) => engineRef.current?.setStarterPreview(id)}
          onBack={() => engineRef.current?.setMode('title')}
          onConfirm={(c, starterId) => engineRef.current?.startNewGame(c, starterId)}
        />
      )}

      {gameState &&
        (gameState.mode === 'explore' ||
          gameState.mode === 'dialogue' ||
          gameState.mode === 'evolution' ||
          gameState.mode === 'victory') && (
          <ExploreHUD
            state={gameState}
            onOpenMenu={openMenu}
            onOpenMap={() => engineRef.current?.setMode('map')}
            onSave={() => engineRef.current?.saveNow()}
            onToggleSound={() => engineRef.current?.toggleSound()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onAdvanceDialogue={() => engineRef.current?.advanceDialogue()}
            onCloseDialogue={() => engineRef.current?.closeDialogue()}
            onConfirmEvolution={() => engineRef.current?.confirmEvolution()}
            onDismissVictory={() => engineRef.current?.setMode('explore')}
            onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
            onJump={() => engineRef.current?.triggerJump()}
          />
        )}

      {gameState && gameState.mode === 'battle' && (
        <BattleHUD
          state={gameState}
          onSelectMove={(i) => engineRef.current?.battleSelectMove(i)}
          onThrowSphere={(id) => engineRef.current?.battleThrowSphere(id)}
          onUseItem={(id) => engineRef.current?.battleUseItem(id)}
          onSwitch={(idx) => engineRef.current?.battleSwitchCreature(idx)}
          onRun={() => engineRef.current?.battleRun()}
          onFinish={() => engineRef.current?.finishBattle()}
        />
      )}

      {gameState && gameState.mode === 'menu' && (
        <MenuModal
          state={gameState}
          initialTab={menuTab}
          onClose={() => engineRef.current?.setMode('explore')}
          onSetLead={(uid) => engineRef.current?.setLeadCreature(uid)}
          onPartyToBox={(uid) => engineRef.current?.movePartyToBox(uid)}
          onBoxToParty={(uid) => engineRef.current?.moveBoxToParty(uid)}
          onUseItem={(itemId, uid) => engineRef.current?.useItemOutOfBattle(itemId, uid)}
          onBuyItem={(itemId) => engineRef.current?.buyItem(itemId)}
          onSave={() => engineRef.current?.saveNow()}
          onToggleSound={() => engineRef.current?.toggleSound()}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
        />
      )}

      {gameState && gameState.mode === 'map' && (
        <WorldMapModal
          state={gameState}
          onFastTravel={(id) => engineRef.current?.fastTravel(id)}
          onClose={() => engineRef.current?.setMode('explore')}
        />
      )}
    </div>
  );
}
