import { Flag, Volume2, VolumeX } from 'lucide-react';
import { CAR_SPRITE_SRCS } from '../game/sprites';
import { CARS, CarId, TIRES, TireId } from '../game/types';

interface GarageOverlayProps {
  selectedCar: CarId;
  selectedTire: TireId;
  bestTime: number | null;
  wins: number;
  muted: boolean;
  onSelectCar: (id: CarId) => void;
  onSelectTire: (id: TireId) => void;
  onStartRace: () => void;
  onToggleMute: () => void;
}

export function formatRaceTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(1)}`;
}

export function GarageOverlay({
  selectedCar,
  selectedTire,
  bestTime,
  wins,
  muted,
  onSelectCar,
  onSelectTire,
  onStartRace,
  onToggleMute,
}: GarageOverlayProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#030512]/55 backdrop-blur-[2px]">
      <div className="w-full max-w-xl bg-[#070b18]/92 border border-slate-700/70 rounded-lg shadow-2xl p-5 sm:p-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sky-400 font-bold">
              6 KM Night Highway Sprint
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide italic text-white leading-none mt-1">
              Pixel Road Race: Night
            </h1>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="h-9 px-3 flex items-center gap-1.5 rounded bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
            <span>{muted ? 'Muted' : 'Audio'}</span>
          </button>
        </div>

        {/* Car Selection */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Car
            </span>
            {(bestTime !== null || wins > 0) && (
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {bestTime !== null ? `Best ${formatRaceTime(bestTime)}` : ''}
                {bestTime !== null && wins > 0 ? ' · ' : ''}
                {wins > 0 ? `${wins} ${wins === 1 ? 'Win' : 'Wins'}` : ''}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {CARS.map((car) => {
              const active = car.id === selectedCar;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => onSelectCar(car.id)}
                  className={`flex flex-col items-center p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800/90 border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.4)]'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="h-12 w-full flex items-center justify-center">
                    <img
                      src={CAR_SPRITE_SRCS[car.id]}
                      alt={car.name}
                      className="h-11 w-auto object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>
                  <div className="w-full mt-2 flex items-center justify-between">
                    <span className="font-display text-base font-bold uppercase tracking-wide text-white">
                      {car.name}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: car.dotColor }}
                    />
                  </div>
                  <span className="w-full text-[11px] text-slate-400">{car.archetype}</span>
                  <div className="w-full mt-2 space-y-1 font-mono text-[10px] text-slate-300 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-500">TOP</span>
                      <span>{car.top} km/h</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">ACC</span>
                      <span>{Math.round(car.acc * 100)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GRIP</span>
                      <span>{Math.round(car.grip * 100)}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tire Selection */}
        <div className="mt-4">
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Tire Compound
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {TIRES.map((tire) => {
              const active = tire.id === selectedTire;
              return (
                <button
                  key={tire.id}
                  type="button"
                  onClick={() => onSelectTire(tire.id)}
                  className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800/90 border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.35)]'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold uppercase tracking-wide text-white">
                      {tire.name}
                    </span>
                    <span
                      className="w-4 h-1.5 rounded-xs"
                      style={{ backgroundColor: tire.color }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">{tire.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls & Start */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-400 leading-relaxed">
            <div>
              <span className="font-mono text-slate-200">W/↑</span> Gas ·{' '}
              <span className="font-mono text-slate-200">A/D</span> Steer ·{' '}
              <span className="font-mono text-slate-200">S/↓</span> Brake ·{' '}
              <span className="font-mono text-slate-200">Shift</span> Nitro
            </div>
            <div className="text-slate-500">
              Steer fast to drift &amp; charge nitro · Counter-steer to recover (+10% nitro)
            </div>
          </div>
          <button
            type="button"
            onClick={onStartRace}
            className="h-11 px-6 rounded bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            <span>Start Race</span>
          </button>
        </div>
      </div>
    </div>
  );
}
