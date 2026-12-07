export type GamePhase = 'MENU' | 'COUNTDOWN' | 'RACING' | 'PAUSED' | 'FINISHED';

export type CarId = 0 | 1 | 2;
export type TireId = 0 | 1 | 2;

export interface CarSpec {
  id: CarId;
  name: string;
  top: number;
  acc: number;
  grip: number;
  dotColor: string;
  archetype: string;
}

export interface TireSpec {
  id: TireId;
  name: string;
  grip: number;
  wearRate: number;
  color: string;
  summary: string;
}

export const CARS: readonly CarSpec[] = [
  { id: 0, name: 'Red', top: 235, acc: 1.15, grip: 1.0, dotColor: '#e33', archetype: 'Top Speed' },
  { id: 1, name: 'Blue', top: 220, acc: 1.0, grip: 1.15, dotColor: '#39f', archetype: 'Balanced' },
  { id: 2, name: 'Blue B', top: 205, acc: 0.95, grip: 1.3, dotColor: '#6cf', archetype: 'High Grip' },
];

export const TIRES: readonly TireSpec[] = [
  { id: 0, name: 'Soft', grip: 1.15, wearRate: 1.6, color: '#e33', summary: 'Max grip · Fast wear' },
  { id: 1, name: 'Medium', grip: 1.0, wearRate: 1.0, color: '#fc3', summary: 'Balanced endurance' },
  { id: 2, name: 'Hard', grip: 0.88, wearRate: 0.55, color: '#eee', summary: 'Long-stint durability' },
];

export const TRACK_LENGTH = 6000;

export interface TrackPoint {
  z: number;
  u: number;
}

export interface CarEntity {
  k: CarId;
  d: number;
  v: number;
  u: number;
  sv: number;
  hit: number;
  fin: number | null;
  tc: string;
  tu?: number;
  tt?: number;
  top?: number;
  dr?: number;
  cs?: number;
  big?: number;
  dd?: number;
  recT?: number;
  tr?: TrackPoint[];
  ta?: number;
}

export interface StandingEntry {
  k: CarId;
  name: string;
  color: string;
  isPlayer: boolean;
  fin: number | null;
  d: number;
}

export interface CarProgressMarker {
  k: CarId;
  color: string;
  progress: number;
  isPlayer: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  countdownLabel: string | null;
  goBannerActive: boolean;
  selectedCar: CarId;
  selectedTire: TireId;
  speed: number;
  gear: number;
  rank: number;
  aheadMeters: number | null;
  behindMeters: number | null;
  raceTime: number;
  distance: number;
  remainingMeters: number;
  nitro: number;
  isBoosting: boolean;
  wear: number;
  driftStatus: 'NONE' | 'DRIFT' | 'COUNTER_STEER';
  recoveredActive: boolean;
  muted: boolean;
  standings: StandingEntry[];
  carMarkers: CarProgressMarker[];
  maxSpeedReached: number;
  recoveries: number;
  bestTime: number | null;
  isNewBest: boolean;
  wins: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
  touchActive: boolean;
}
