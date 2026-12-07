import { ChevronLeft, ChevronRight, Flame, Octagon } from 'lucide-react';

interface TouchControlsProps {
  visible: boolean;
  onControlChange: (control: 'left' | 'right' | 'boost' | 'down', active: boolean) => void;
}

export function TouchControls({ visible, onControlChange }: TouchControlsProps) {
  if (!visible) return null;

  const bindTouch = (control: 'left' | 'right' | 'boost' | 'down') => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      onControlChange(control, true);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      onControlChange(control, false);
    },
    onTouchCancel: () => {
      onControlChange(control, false);
    },
  });

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex items-end justify-between px-3 sm:px-5">
      {/* Left / Right Steer */}
      <div className="pointer-events-auto flex gap-2.5">
        <button
          type="button"
          aria-label="Steer left"
          {...bindTouch('left')}
          className="w-16 h-16 rounded-lg bg-[#070b18]/70 active:bg-sky-500/40 border border-white/25 text-white flex items-center justify-center select-none"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          {...bindTouch('right')}
          className="w-16 h-16 rounded-lg bg-[#070b18]/70 active:bg-sky-500/40 border border-white/25 text-white flex items-center justify-center select-none"
        >
          <ChevronRight className="w-8 h-8" />
        </button>
      </div>

      {/* Brake + Nitro */}
      <div className="pointer-events-auto flex gap-2.5">
        <button
          type="button"
          aria-label="Brake"
          {...bindTouch('down')}
          className="w-16 h-16 rounded-lg bg-[#070b18]/70 active:bg-rose-500/40 border border-white/25 text-slate-200 flex flex-col items-center justify-center gap-0.5 select-none"
        >
          <Octagon className="w-5 h-5 text-rose-400" />
          <span className="font-mono text-[10px] font-bold uppercase">Brake</span>
        </button>
        <button
          type="button"
          aria-label="Nitro Boost"
          {...bindTouch('boost')}
          className="w-20 h-16 rounded-lg bg-orange-500/25 active:bg-orange-500/55 border border-orange-400/50 text-orange-100 flex flex-col items-center justify-center gap-0.5 select-none"
        >
          <Flame className="w-5 h-5 text-orange-400" />
          <span className="font-mono text-[11px] font-bold uppercase">Nitro</span>
        </button>
      </div>
    </div>
  );
}
