import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { CARS, CarId, HudSnapshot, TIRES } from '../game/types';
import { formatRaceTime } from './GarageOverlay';

interface RaceHudProps {
  hud: HudSnapshot;
  showControlsTip: boolean;
  onSelectCar: (id: CarId) => void;
  onCycleTire: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onOpenMenu: () => void;
}

export function RaceHud({
  hud,
  showControlsTip,
  onSelectCar,
  onCycleTire,
  onToggleMute,
  onTogglePause,
  onRestart,
  onOpenMenu,
}: RaceHudProps) {
  const car = CARS[hud.selectedCar];
  const tire = TIRES[hud.selectedTire];
  const tireLife = Math.max(0, Math.round(100 - hud.wear));
  const tireDanger = hud.wear > 70;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-3">
      {/* Top Row: Telemetry (left) + Quick Controls (right) */}
      <div className="flex items-start justify-between gap-2">
        {/* Telemetry Cluster */}
        <div className="w-[216px] sm:w-[238px] bg-[#070b18]/84 border border-slate-700/65 rounded-md p-2.5 text-slate-100 shadow-lg">
          {/* Speed + Gear + Car */}
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-extrabold leading-none tracking-tight text-white tabular-nums">
                {hud.speed}
              </span>
              <span className="text-[11px] font-semibold uppercase text-slate-400">km/h</span>
            </div>
            <div className="font-mono text-xs font-bold text-slate-200 tabular-nums">
              G{hud.gear} · {car.name}
            </div>
          </div>

          {/* Position & Time */}
          <div className="mt-1.5 flex items-center justify-between text-xs font-medium text-slate-300 tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-amber-300">P{hud.rank}/3</span>
              <span className="text-slate-400 truncate max-w-[105px]">
                {hud.aheadMeters !== null
                  ? `+${hud.aheadMeters}m`
                  : 'leading'}
                {hud.behindMeters !== null ? ` · -${hud.behindMeters}m` : ''}
              </span>
            </div>
            <span className="font-mono text-slate-100">{formatRaceTime(hud.raceTime)}</span>
          </div>

          {/* Nitro Gauge */}
          <div className="mt-2">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase mb-0.5 tabular-nums">
              <span className={hud.isBoosting ? 'text-orange-400' : 'text-sky-300'}>
                {hud.isBoosting ? 'NITRO BOOST' : 'NITRO'}
              </span>
              <span className="text-slate-200">{Math.round(hud.nitro)}%</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-xs overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.nitro))}%`,
                  backgroundColor: hud.isBoosting ? '#ff7a1a' : '#35c0ff',
                }}
              />
            </div>
          </div>

          {/* Tire Wear Gauge */}
          <div className="mt-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase mb-0.5 tabular-nums">
              <span className="text-slate-300">
                Tires: <span style={{ color: tire.color }}>{tire.name}</span>
              </span>
              <span className={tireDanger ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                {tireLife}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${tireLife}%`,
                  backgroundColor: tireDanger ? '#e33' : '#7c4',
                }}
              />
            </div>
          </div>

          {/* Mini Track Progress */}
          <div className="mt-2.5 pt-1.5 border-t border-slate-800/80">
            <div className="relative h-3 flex items-center">
              <div className="w-full h-[3px] bg-slate-700" />
              <div className="absolute right-0 w-[3px] h-3 bg-white" />
              {hud.carMarkers.map((m) => (
                <div
                  key={m.k}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                  style={{
                    left: `${m.progress * 100}%`,
                    width: m.isPlayer ? 10 : 7,
                    height: m.isPlayer ? 10 : 7,
                    backgroundColor: m.color,
                    border: m.isPlayer ? '1.5px solid #ffffff' : 'none',
                    zIndex: m.isPlayer ? 2 : 1,
                  }}
                />
              ))}
            </div>
            <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-slate-300 tabular-nums">
              <span>{hud.remainingMeters} m to finish</span>
              {hud.driftStatus !== 'NONE' && (
                <span
                  className={`font-bold ${
                    hud.driftStatus === 'COUNTER_STEER' ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {hud.driftStatus === 'COUNTER_STEER' ? 'COUNTER-STEER!' : 'DRIFT +NITRO'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right Action Strip */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap justify-end gap-1">
            {CARS.map((c, idx) => {
              const active = c.id === hud.selectedCar;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCar(c.id)}
                  className={`h-8 px-2.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-950 border-white font-bold'
                      : 'bg-[#070b18]/85 text-slate-200 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  {idx + 1} {c.name}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-end gap-1">
            <button
              type="button"
              onClick={onCycleTire}
              title="Swap tire compound (T)"
              className="h-8 px-2.5 rounded border bg-[#070b18]/85 border-slate-700/80 hover:border-slate-500 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              T: {tire.name}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              title={hud.phase === 'PAUSED' ? 'Resume (P)' : 'Pause (P)'}
              aria-label={hud.phase === 'PAUSED' ? 'Resume race' : 'Pause race'}
              className="h-8 w-8 flex items-center justify-center rounded border bg-[#070b18]/85 border-slate-700/80 hover:border-slate-500 text-slate-200 transition-colors cursor-pointer"
            >
              {hud.phase === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onRestart}
              title="Restart race (R)"
              aria-label="Restart race"
              className="h-8 w-8 flex items-center justify-center rounded border bg-[#070b18]/85 border-slate-700/80 hover:border-slate-500 text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title="Toggle audio (M)"
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="h-8 w-8 flex items-center justify-center rounded border bg-[#070b18]/85 border-slate-700/80 hover:border-slate-500 text-slate-200 transition-colors cursor-pointer"
            >
              {hud.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-sky-400" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Center Banners: Countdown, Controls Tip, Recovery Flash */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {hud.countdownLabel && (
          <div
            className="font-display italic font-extrabold uppercase tracking-tight text-white select-none drop-shadow-[0_6px_0_rgba(0,0,0,0.9)]"
            style={{ fontSize: 'clamp(4.5rem, 16vw, 9rem)', lineHeight: 1 }}
          >
            {hud.countdownLabel}
          </div>
        )}

        {hud.phase === 'RACING' && !hud.countdownLabel && showControlsTip && (
          <div className="absolute top-3 bg-[#070b18]/82 border border-slate-700/70 rounded px-4 py-2 text-center text-xs sm:text-sm text-slate-200">
            <div className="font-medium">
              ↑/W gas · ←→/A D steer · ↓/S brake · 6 km race
            </div>
            <div className="text-slate-400 text-[11px] sm:text-xs mt-0.5">
              SHIFT nitro · steer fast = drift · steer opposite = recover
            </div>
          </div>
        )}

        {hud.recoveredActive && hud.phase === 'RACING' && (
          <div className="mt-4 font-display italic font-extrabold text-2xl sm:text-3xl tracking-wide text-emerald-400 drop-shadow-[0_3px_0_rgba(0,0,0,0.95)]">
            RECOVERED! +10% NITRO
          </div>
        )}

        {/* Pause Modal */}
        {hud.phase === 'PAUSED' && (
          <div className="pointer-events-auto w-full max-w-xs bg-[#070b18]/94 border border-slate-700 rounded-lg p-5 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide italic text-white">
              Race Paused
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {hud.remainingMeters} m remaining · P{hud.rank}/3
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="h-10 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Resume (P)
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="h-10 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
              >
                Restart Race
              </button>
              <button
                type="button"
                onClick={onOpenMenu}
                className="h-10 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-sm cursor-pointer"
              >
                Garage / Car Select
              </button>
            </div>
          </div>
        )}

        {/* Finish Results Modal */}
        {hud.phase === 'FINISHED' && (
          <div className="pointer-events-auto w-full max-w-sm bg-[#070b18]/94 border border-slate-700 rounded-lg p-5 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-sky-400 font-bold">
                  Checkered Flag
                </p>
                <h2 className="font-display text-3xl font-extrabold uppercase italic text-white leading-none mt-0.5">
                  Finished P{hud.rank} of 3
                </h2>
              </div>
              {hud.rank === 1 && <Trophy className="w-7 h-7 text-amber-400 shrink-0" />}
            </div>

            {/* Standings */}
            <div className="mt-3 space-y-1.5">
              {hud.standings.map((entry, idx) => (
                <div
                  key={entry.k}
                  className={`flex items-center justify-between px-3 py-2 rounded border text-sm ${
                    entry.isPlayer
                      ? 'bg-slate-800/90 border-sky-500/60 text-white font-semibold'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400 w-4">{idx + 1}.</span>
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span>
                      {entry.name}
                      {entry.isPlayer ? ' (you)' : ''}
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums">
                    {entry.fin !== null ? `${entry.fin.toFixed(1)}s` : 'racing…'}
                  </span>
                </div>
              ))}
            </div>

            {/* Race Stats */}
            <div className="mt-3 grid grid-cols-3 gap-2 text-center bg-slate-900/75 border border-slate-800 rounded p-2.5 font-mono tabular-nums">
              <div>
                <div className="text-[10px] uppercase text-slate-400">Time</div>
                <div className="text-sm font-bold text-white">
                  {formatRaceTime(hud.raceTime)}
                </div>
                {hud.isNewBest && (
                  <div className="text-[10px] font-bold text-emerald-400">NEW BEST</div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Top Speed</div>
                <div className="text-sm font-bold text-white">{hud.maxSpeedReached} km/h</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Recoveries</div>
                <div className="text-sm font-bold text-white">{hud.recoveries}</div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="flex-1 h-10 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Race Again
              </button>
              <button
                type="button"
                onClick={onOpenMenu}
                className="h-10 px-4 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Garage
              </button>
            </div>
            <p className="text-center text-[11px] text-slate-400 mt-2">
              Press Enter, Space, or tap track to race again
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
