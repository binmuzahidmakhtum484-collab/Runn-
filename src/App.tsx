import { useCallback, useEffect, useRef, useState } from 'react';
import { GarageOverlay } from './components/GarageOverlay';
import { RaceHud } from './components/RaceHud';
import { TouchControls } from './components/TouchControls';
import { RaceEngine } from './game/engine';
import { CarId, HudSnapshot, TireId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'MENU',
  countdownLabel: null,
  goBannerActive: false,
  selectedCar: 0,
  selectedTire: 1,
  speed: 0,
  gear: 1,
  rank: 1,
  aheadMeters: null,
  behindMeters: null,
  raceTime: 0,
  distance: 0,
  remainingMeters: 6000,
  nitro: 100,
  isBoosting: false,
  wear: 0,
  driftStatus: 'NONE',
  recoveredActive: false,
  muted: false,
  standings: [],
  carMarkers: [],
  maxSpeedReached: 0,
  recoveries: 0,
  bestTime: null,
  isNewBest: false,
  wins: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [touchVisible, setTouchVisible] = useState(false);
  const [showControlsTip, setShowControlsTip] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RaceEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      engine.unlockAudio();

      if (e.code === 'ArrowUp' || e.code === 'KeyW') engine.input.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') engine.input.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.input.boost = true;

      if (!e.repeat) {
        const phase = engine.getPhase();
        if (e.code === 'Digit1') engine.selectCarAndReset(0, phase !== 'MENU');
        if (e.code === 'Digit2') engine.selectCarAndReset(1, phase !== 'MENU');
        if (e.code === 'Digit3') engine.selectCarAndReset(2, phase !== 'MENU');
        if (e.code === 'KeyT') engine.cycleTire();
        if (e.code === 'KeyM') engine.toggleMute();
        if (e.code === 'KeyP' || e.code === 'Escape') engine.togglePause();
        if (e.code === 'KeyR' && phase !== 'MENU') engine.restartRace();
        if ((e.code === 'Enter' || e.code === 'Space') && (phase === 'MENU' || phase === 'FINISHED')) {
          engine.startRace();
        }
      }

      if (e.code.startsWith('Arrow') || e.code === 'Space') {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') engine.input.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') engine.input.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.input.boost = false;
    };

    const handleBlur = () => {
      engine.input.up = false;
      engine.input.down = false;
      engine.input.left = false;
      engine.input.right = false;
      engine.input.boost = false;
    };

    const handleFirstTouch = () => {
      engine.unlockAudio();
      engine.input.touchActive = true;
      setTouchVisible(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('touchstart', handleFirstTouch, { once: true, passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('touchstart', handleFirstTouch);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Auto-hide transient controls tip 6 seconds after racing begins
  useEffect(() => {
    if (hud.phase === 'COUNTDOWN') {
      setShowControlsTip(true);
      return;
    }
    if (hud.phase === 'RACING') {
      const timer = window.setTimeout(() => setShowControlsTip(false), 6000);
      return () => window.clearTimeout(timer);
    }
  }, [hud.phase]);

  const handleSelectCar = useCallback((id: CarId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.unlockAudio();
    engine.selectCarAndReset(id, engine.getPhase() !== 'MENU');
  }, []);

  const handleSelectTire = useCallback((id: TireId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.unlockAudio();
    engine.setTire(id);
  }, []);

  const handleCycleTire = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.unlockAudio();
    engine.cycleTire();
  }, []);

  const handleStartRace = useCallback(() => {
    engineRef.current?.startRace();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restartRace();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleOpenMenu = useCallback(() => {
    engineRef.current?.openMenu();
  }, []);

  const handleCanvasPointerDown = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.unlockAudio();
    if (engine.getPhase() === 'FINISHED') {
      engine.restartRace();
    }
  }, []);

  const handleTouchControl = useCallback(
    (control: 'left' | 'right' | 'boost' | 'down', active: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.unlockAudio();
      engine.input.touchActive = true;
      engine.input[control] = active;
    },
    []
  );

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#030512] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        className="block w-full h-full"
      />

      {hud.phase === 'MENU' ? (
        <GarageOverlay
          selectedCar={hud.selectedCar}
          selectedTire={hud.selectedTire}
          bestTime={hud.bestTime}
          wins={hud.wins}
          muted={hud.muted}
          onSelectCar={handleSelectCar}
          onSelectTire={handleSelectTire}
          onStartRace={handleStartRace}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <>
          <RaceHud
            hud={hud}
            showControlsTip={showControlsTip}
            onSelectCar={handleSelectCar}
            onCycleTire={handleCycleTire}
            onToggleMute={handleToggleMute}
            onTogglePause={handleTogglePause}
            onRestart={handleRestart}
            onOpenMenu={handleOpenMenu}
          />
          <TouchControls
            visible={touchVisible && (hud.phase === 'COUNTDOWN' || hud.phase === 'RACING')}
            onControlChange={handleTouchControl}
          />
        </>
      )}
    </main>
  );
}
