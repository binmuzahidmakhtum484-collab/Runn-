import { RaceAudio } from './audio';
import { RaceRenderer, SceneryItem, SkidMark, ViewportMetrics, initSceneryPool } from './renderer';
import {
  CARS,
  CarEntity,
  CarId,
  GamePhase,
  HudSnapshot,
  InputState,
  TIRES,
  TRACK_LENGTH,
  TireId,
} from './types';

const STORAGE_BEST_KEY = 'prr_night_best_time_v1';
const STORAGE_WINS_KEY = 'prr_night_wins_v1';

function readStoredNumber(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

function writeStoredNumber(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export class RaceEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: RaceRenderer;
  private audio: RaceAudio;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private vp: ViewportMetrics;
  private rafId: number | null = null;
  private lastTs = 0;
  private lastHudPush = 0;

  private phase: GamePhase = 'MENU';
  private selectedCar: CarId = 0;
  private selectedTire: TireId = 1;
  private wear = 0;
  private nitro = 100;
  private countdown = 3.5;
  private lastCountdownStep = 4;
  private goTimer = 0;
  private raceTime = 0;
  private shake = 0;
  private mkAcc = 0;
  private maxSpeedReached = 0;
  private recoveries = 0;
  private isNewBest = false;
  private bestTime: number | null = readStoredNumber(STORAGE_BEST_KEY);
  private wins: number = readStoredNumber(STORAGE_WINS_KEY) ?? 0;

  private cars: CarEntity[] = [];
  private trees: SceneryItem[] = [];
  private marks: SkidMark[] = [];

  public input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    touchActive: false,
  };

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.renderer = new RaceRenderer();
    this.audio = new RaceAudio();
    this.onHudUpdate = onHudUpdate;
    this.vp = this.renderer.computeViewport(canvas.width || window.innerWidth, canvas.height || window.innerHeight);

    this.setupGrid(0, 'MENU');
    this.resize(window.innerWidth, window.innerHeight);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = 0;
    const tick = (ts: number) => {
      this.frame(ts);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.dispose();
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.canvas.width = w;
    this.canvas.height = h;
    this.vp = this.renderer.computeViewport(w, h);
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.pushHud(true);
  }

  public selectCarAndReset(carId: CarId, startImmediately = true): void {
    this.selectedCar = carId;
    if (startImmediately) {
      this.setupGrid(carId, 'COUNTDOWN');
    } else {
      this.setupGrid(carId, 'MENU');
    }
    this.pushHud(true);
  }

  public startRace(): void {
    this.audio.unlock();
    this.setupGrid(this.selectedCar, 'COUNTDOWN');
    this.pushHud(true);
  }

  public restartRace(): void {
    this.audio.unlock();
    this.setupGrid(this.selectedCar, 'COUNTDOWN');
    this.pushHud(true);
  }

  public setTire(tireId: TireId): void {
    if (this.selectedTire === tireId && this.phase === 'MENU') return;
    this.selectedTire = tireId;
    this.wear = 0;
    if (this.phase === 'RACING' || this.phase === 'PAUSED') {
      const player = this.getPlayer();
      if (player) player.v *= 0.7;
    }
    this.pushHud(true);
  }

  public cycleTire(): void {
    const next = ((this.selectedTire + 1) % 3) as TireId;
    this.setTire(next);
  }

  public togglePause(): void {
    if (this.phase === 'RACING') {
      this.phase = 'PAUSED';
      this.audio.silenceEngine();
      this.pushHud(true);
    } else if (this.phase === 'PAUSED') {
      this.phase = 'RACING';
      this.lastTs = performance.now();
      this.pushHud(true);
    }
  }

  public openMenu(): void {
    this.audio.silenceEngine();
    this.setupGrid(this.selectedCar, 'MENU');
    this.pushHud(true);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  private setupGrid(carId: CarId, targetPhase: GamePhase): void {
    this.selectedCar = carId;
    this.wear = 0;
    this.nitro = 100;
    this.phase = targetPhase;
    this.countdown = 3.5;
    this.lastCountdownStep = 4;
    this.goTimer = 0;
    this.raceTime = 0;
    this.shake = 0;
    this.mkAcc = 0;
    this.maxSpeedReached = 0;
    this.recoveries = 0;
    this.isNewBest = false;

    const opponents = ([0, 1, 2] as CarId[]).filter((k) => k !== carId);
    const aiTireColors = ['#e33', '#eee', '#4c4'];

    this.cars = [
      {
        k: carId,
        d: 0,
        v: 0,
        u: 0,
        sv: 0,
        hit: 0,
        fin: null,
        tc: '#fc3',
      },
      ...opponents.map((k, idx) => ({
        k,
        d: 0,
        v: 0,
        u: idx ? 0.65 : -0.65,
        sv: 0,
        tu: idx ? 0.65 : -0.65,
        tt: 2,
        hit: 0,
        fin: null,
        top: CARS[k].top * (0.94 + Math.random() * 0.05),
        tc: aiTireColors[k],
      })),
    ];

    this.trees = initSceneryPool();
    this.marks = [];
    this.renderer.clearParticles();
  }

  private getPlayer(): CarEntity {
    return this.cars.find((c) => c.k === this.selectedCar) ?? this.cars[0];
  }

  private frame(ts: number): void {
    const rawDt = this.lastTs ? (ts - this.lastTs) / 1000 : 0;
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.lastTs = ts;

    const P = this.getPlayer();
    const C = CARS[this.selectedCar];
    const TR = TIRES[this.selectedTire];

    if (this.phase === 'MENU') {
      this.audio.silenceEngine();
      this.renderer.render(this.ctx, this.vp, {
        ts,
        dt,
        cars: this.cars,
        player: P,
        tireSpec: TR,
        trees: this.trees,
        marks: this.marks,
        shake: 0,
        boost: false,
        skid: false,
        frozen: false,
      });
      if (ts - this.lastHudPush > 120) {
        this.pushHud(false, ts);
      }
      return;
    }

    if (this.phase === 'PAUSED') {
      this.audio.silenceEngine();
      this.renderer.render(this.ctx, this.vp, {
        ts,
        dt: 0,
        cars: this.cars,
        player: P,
        tireSpec: TR,
        trees: this.trees,
        marks: this.marks,
        shake: 0,
        boost: false,
        skid: false,
        frozen: true,
      });
      return;
    }

    const GR = C.grip * TR.grip * (1 - (0.4 * this.wear) / 100);

    if (this.phase === 'COUNTDOWN') {
      this.countdown -= dt;
      const step = Math.max(1, Math.ceil(this.countdown - 0.5));
      if (step < this.lastCountdownStep && this.countdown > 0.5) {
        this.lastCountdownStep = step;
        this.audio.playCountdownTick(false);
      }
      if (this.countdown <= 0.5) {
        this.phase = 'RACING';
        this.goTimer = 1;
        this.audio.playCountdownTick(true);
      }
    }

    this.goTimer = Math.max(0, this.goTimer - dt);

    const act = this.phase === 'RACING' && !P.fin;
    const up = (this.input.up || this.input.touchActive) && act;
    const dn = this.input.down && act;
    const sh = this.input.boost && act;
    const steer = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);

    const boost = sh && this.nitro > 0 && P.v > 20;
    if (boost) {
      this.nitro = Math.max(0, this.nitro - 30 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 8 * dt);
    }

    const max = C.top * (0.97 + 0.03 * TR.grip) + (boost ? 55 : 0);
    if (up) {
      P.v += (boost ? 110 : 60) * C.acc * dt * (1 - P.v / (max + 40));
    } else {
      P.v -= (act ? 22 : 55) * dt;
    }
    if (dn) P.v -= 130 * dt;
    if (P.v > max) P.v -= 80 * dt;
    P.v = Math.max(0, P.v);

    if (P.v > this.maxSpeedReached) {
      this.maxSpeedReached = P.v;
    }

    const off = Math.abs(P.u) > 1;
    if (off && P.v > 70) {
      P.v -= (C.grip > 1.2 ? 60 : 150) * dt;
    }

    const drT = act && steer && P.v > 95 ? steer * Math.min(1, (P.v - 95) / 70) : 0;
    const d0 = P.dr || 0;
    const ctr = !!(drT && Math.abs(d0) > 0.12 && Math.sign(drT) !== Math.sign(d0));
    P.dr = d0 + ((ctr ? 0 : drT) - d0) * Math.min(1, dt * (ctr ? 9 : drT ? 3.2 : 1.6));
    const dA = Math.abs(P.dr);

    if (ctr) P.cs = 0.4;
    P.cs = Math.max(0, (P.cs || 0) - dt);
    if (dA > 0.55) P.big = 1;
    if (P.big && dA < 0.15) {
      P.big = 0;
      if (P.cs > 0) {
        this.nitro = Math.min(100, this.nitro + 10);
        P.recT = 1.4;
        this.recoveries += 1;
        this.audio.playRecoveryChime();
      }
    }

    P.dd = dA > 0.6 ? (P.dd || 0) + dt : 0;
    if (P.dd > 2.2 && act) {
      P.v -= 45 * dt;
    }
    P.recT = Math.max(0, (P.recT || 0) - dt);

    const latMax =
      (1.9 - (0.7 * Math.min(P.v, 250)) / 250) *
      Math.min(1.25, GR) *
      (1 + 0.18 * dA);
    const tg = act ? steer * latMax * Math.min(1, P.v / 30) : 0;
    P.sv += (tg - P.sv) * Math.min(1, dt * (steer ? 10 : dA > 0.25 ? 4.5 : 16));
    P.u += P.sv * dt;

    if (dA > 0.3 && act) {
      P.v -= 16 * dA * dt;
      this.nitro = Math.min(100, this.nitro + 12 * dA * dt);
    }

    this.mkAcc += (P.v / 3.6) * dt;
    if (dA > 0.35 && P.v > 60 && act) {
      while (this.mkAcc > 0.8) {
        this.mkAcc -= 0.8;
        this.marks.push({ z: P.d, u: P.u - 0.13 }, { z: P.d, u: P.u + 0.13 });
        if (this.marks.length > 360) this.marks.splice(0, 2);
      }
    } else {
      this.mkAcc = 0;
    }

    if (P.u > 1.08) {
      P.u = 1.08;
      P.sv = -Math.abs(P.sv) * 0.3;
    }
    if (P.u < -1.08) {
      P.u = -1.08;
      P.sv = Math.abs(P.sv) * 0.3;
    }

    if (act) {
      this.wear = Math.min(
        100,
        this.wear + dt * TR.wearRate * (P.v / 200) * (0.5 + Math.abs(P.sv) * 0.8 + (off ? 1 : 0))
      );
    }

    // AI opponents
    for (const c of this.cars) {
      if (c === P) continue;
      c.tt = (c.tt ?? 0) - dt;
      if (c.tt <= 0) {
        c.tt = 2 + Math.random() * 3;
        c.tu = [-0.65, 0, 0.65][(Math.random() * 3) | 0];
      }
      for (const o of this.cars) {
        if (o === c) continue;
        const dd = o.d - c.d;
        if (dd > 0 && dd < 30 && Math.abs(o.u - (c.tu ?? 0)) < 0.45) {
          c.tu = o.u > 0.2 ? -0.65 : o.u < -0.2 ? 0.65 : c.u > 0 ? 0.65 : -0.65;
          c.tt = 1.5;
        }
      }
      const band = Math.max(-0.06, Math.min(0.08, (P.d - c.d) / 800));
      const vt = this.phase === 'COUNTDOWN' ? 0 : (c.top ?? CARS[c.k].top) * (1 + band);
      c.v += (vt - c.v) * Math.min(1, dt * 0.7);
      const targetSteer = Math.sign((c.tu ?? 0) - c.u) * Math.min(1, Math.abs((c.tu ?? 0) - c.u) * 3) * 1.1;
      c.sv += (targetSteer - c.sv) * Math.min(1, dt * 6);
      c.u += c.sv * dt;
      c.u = Math.max(-0.95, Math.min(0.95, c.u));
    }

    // Position integration & tire tracks
    for (const c of this.cars) {
      c.d += (c.v / 3.6) * dt;
      c.hit -= dt;
      if (!c.fin && c.d >= TRACK_LENGTH) {
        c.fin = this.raceTime;
      }
      c.tr = c.tr || [];
      c.ta = (c.ta || 0) + (c.v / 3.6) * dt;
      while (c.ta > 1.2) {
        c.ta -= 1.2;
        c.tr.push({ z: c.d, u: c.u });
        if (c.tr.length > 90) c.tr.shift();
      }
    }

    if (this.phase === 'RACING') {
      this.raceTime += dt;
      if (P.fin) {
        this.phase = 'FINISHED';
        const sorted = this.getSortedStandings();
        const playerRank = sorted.findIndex((s) => s.isPlayer) + 1;
        if (playerRank === 1) {
          this.wins += 1;
          writeStoredNumber(STORAGE_WINS_KEY, this.wins);
        }
        if (this.bestTime === null || P.fin < this.bestTime) {
          this.bestTime = P.fin;
          this.isNewBest = true;
          writeStoredNumber(STORAGE_BEST_KEY, P.fin);
        }
        this.audio.playFinishFanfare(playerRank);
      }
    }

    // Collisions
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        const a = this.cars[i];
        const b = this.cars[j];
        const dz = a.d - b.d;
        if (Math.abs(dz) < 6 && Math.abs(a.u - b.u) < 0.32) {
          const bk = dz < 0 ? a : b;
          const fr = dz < 0 ? b : a;
          const sg = a.u < b.u ? -1 : 1;
          if (bk.hit <= 0) {
            bk.v *= 0.85;
            bk.hit = 0.5;
            if (a === P || b === P) {
              this.shake = 0.3;
              this.audio.thump();
            }
          }
          bk.d = Math.min(bk.d, fr.d - 5.9);
          a.u += sg * 0.03;
          b.u -= sg * 0.03;
          a.sv = sg * 0.6;
          b.sv = -sg * 0.6;
        }
      }
    }

    this.shake = Math.max(0, this.shake - dt);
    const skid = P.v > 80 && (Math.abs(P.sv) > 1.2 || off || Math.abs(P.dr || 0) > 0.35);

    this.audio.updateDrive(P.v, act, up, boost, skid);

    this.renderer.render(this.ctx, this.vp, {
      ts,
      dt,
      cars: this.cars,
      player: P,
      tireSpec: TR,
      trees: this.trees,
      marks: this.marks,
      shake: this.shake,
      boost,
      skid,
      frozen: false,
    });

    if (ts - this.lastHudPush >= 40) {
      this.pushHud(false, ts);
    }
  }

  private getSortedStandings() {
    const P = this.getPlayer();
    return this.cars
      .slice()
      .sort((a, b) => (a.fin ?? 1e9) - (b.fin ?? 1e9) || b.d - a.d)
      .map((c) => ({
        k: c.k,
        name: CARS[c.k].name,
        color: CARS[c.k].dotColor,
        isPlayer: c === P,
        fin: c.fin,
        d: c.d,
      }));
  }

  private pushHud(force: boolean, ts = performance.now()): void {
    if (!force && ts - this.lastHudPush < 40) return;
    this.lastHudPush = ts;

    const P = this.getPlayer();
    const rank = 1 + this.cars.filter((c) => c !== P && c.d > P.d).length;
    const ahead = this.cars
      .filter((c) => c !== P && c.d > P.d)
      .map((c) => c.d - P.d)
      .sort((a, b) => a - b)[0];
    const behind = this.cars
      .filter((c) => c !== P && c.d <= P.d)
      .map((c) => P.d - c.d)
      .sort((a, b) => a - b)[0];

    const drAbs = Math.abs(P.dr || 0);
    const driftStatus: HudSnapshot['driftStatus'] =
      drAbs > 0.4 ? ((P.dd ?? 0) > 1.5 ? 'COUNTER_STEER' : 'DRIFT') : 'NONE';

    const countdownLabel =
      this.phase === 'COUNTDOWN'
        ? String(Math.max(1, Math.ceil(this.countdown - 0.5)))
        : this.goTimer > 0
          ? 'GO!'
          : null;

    this.onHudUpdate({
      phase: this.phase,
      countdownLabel,
      goBannerActive: this.goTimer > 0,
      selectedCar: this.selectedCar,
      selectedTire: this.selectedTire,
      speed: Math.round(P.v),
      gear: Math.min(6, 1 + Math.floor(P.v / 40)),
      rank,
      aheadMeters: ahead != null ? Math.round(ahead) : null,
      behindMeters: behind != null ? Math.round(behind) : null,
      raceTime: P.fin ?? this.raceTime,
      distance: P.d,
      remainingMeters: Math.max(0, Math.round(TRACK_LENGTH - P.d)),
      nitro: this.nitro,
      isBoosting: this.input.boost && this.phase === 'RACING' && !P.fin && this.nitro > 0 && P.v > 20,
      wear: this.wear,
      driftStatus,
      recoveredActive: (P.recT ?? 0) > 0,
      muted: this.audio.isMuted(),
      standings: this.getSortedStandings(),
      carMarkers: this.cars.map((c) => ({
        k: c.k,
        color: CARS[c.k].dotColor,
        progress: Math.min(1, c.d / TRACK_LENGTH),
        isPlayer: c === P,
      })),
      maxSpeedReached: Math.round(this.maxSpeedReached),
      recoveries: this.recoveries,
      bestTime: this.bestTime,
      isNewBest: this.isNewBest,
      wins: this.wins,
    });
  }
}
