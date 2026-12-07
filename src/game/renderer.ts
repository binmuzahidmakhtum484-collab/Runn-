import {
  BG_HORIZON_SRC,
  CAR_SPRITE_SRCS,
  LAMP_SPRITE_SRC,
  TREE_DIST_SRCS,
  TREE_NEAR_SRCS,
} from './sprites';
import { CarEntity, TRACK_LENGTH, TireSpec } from './types';

export interface Star {
  x: number;
  y: number;
  s: number;
  p: number;
  sp: number;
}

export interface Cloud {
  im: HTMLCanvasElement;
  w: number;
  h: number;
  x: number;
  y: number;
  vx: number;
  a: number;
  ph: number;
}

export interface SceneryItem {
  z: number;
  side: number;
  row: number;
  off: number;
  sc: number;
  sp: number;
  ph: number;
}

export interface SkidMark {
  z: number;
  u: number;
}

export interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  k: number;
  age: number;
  life: number;
  b: boolean;
}

export interface ViewportMetrics {
  W: number;
  H: number;
  s: number;
  ox: number;
  oy: number;
  yp: number;
  f: number;
  pw0: number;
}

const SKY_STOPS = [
  'rgb(3,5,18)',
  'rgb(6,10,32)',
  'rgb(10,18,52)',
  'rgb(18,30,78)',
  'rgb(32,46,104)',
  'rgb(58,66,130)',
];

const Z0 = 12;
const YH = 650;
const CX = 514;
const GH = 258;
const TH = 500;
const LH = 0.273;
const NT = [34, 54, 80, 30];
export const SCENERY_SPAN = 450;

function hwI(y: number): number {
  return Math.max(8, 22 + 2.17 * (y - 650));
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createSeededRandom(seed: number): () => number {
  let sd = seed;
  return () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
}

function binarizeAlpha(c: HTMLCanvasElement): HTMLCanvasElement {
  const x = c.getContext('2d');
  if (!x) return c;
  const img = x.getImageData(0, 0, c.width, c.height);
  const a = img.data;
  for (let i = 3; i < a.length; i += 4) {
    a[i] = a[i] > 110 ? 255 : 0;
  }
  x.putImageData(img, 0, 0);
  return c;
}

function buildMoonCanvas(): HTMLCanvasElement {
  const n = 40;
  const c = makeCanvas(n, n);
  const x = c.getContext('2d');
  if (!x) return c;
  const r = 17.5;
  const craters: [number, number, number][] = [
    [12, 13, 4],
    [24, 11, 3],
    [22, 25, 5],
    [11, 27, 2.5],
    [29, 19, 2],
    [17, 20, 2],
  ];

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const dx = i - 19.5;
      const dy = j - 19.5;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      let col = d > r - 1.6 ? '#fffbe6' : dx * 0.5 + dy * 0.5 > 7 ? '#d6d1b0' : '#f2eed0';
      for (const [a, b, rr] of craters) {
        if (Math.hypot(i - a, j - b) < rr) {
          col = i - a + (j - b) > 0 ? '#e9e5c4' : '#bcb897';
        }
      }
      x.fillStyle = col;
      x.fillRect(i, j, 1, 1);
    }
  }
  return c;
}

function buildCloudSprite(seed: number, wl: number, hl: number): HTMLCanvasElement {
  const r = createSeededRandom(seed);
  const c = makeCanvas(wl, hl);
  const x = c.getContext('2d');
  if (!x) return c;

  x.save();
  x.beginPath();
  x.rect(0, 0, wl, hl * 0.86);
  x.clip();

  const n = 4 + ((r() * 3) | 0);
  const cs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    cs.push([
      wl * (0.16 + (0.68 * i) / (n - 1)),
      hl * (0.55 - r() * 0.18),
      hl * (0.22 + 0.2 * r()) * (i === 0 || i === n - 1 ? 0.8 : 1),
    ]);
  }

  const layers: [string, number, number, number][] = [
    ['#1a2347', 0, 3, 1],
    ['#34457a', 0, 0, 0.94],
    ['#7d90c4', 1.5, -2.5, 0.62],
  ];

  for (const [col, dx, dy, sc] of layers) {
    x.fillStyle = col;
    for (const [cx, cy, cr] of cs) {
      x.beginPath();
      x.arc(cx + dx, cy + dy, cr * sc, 0, Math.PI * 2);
      x.fill();
    }
  }
  x.restore();
  return binarizeAlpha(c);
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function createSceneryItem(z: number, side: number, row: number): SceneryItem {
  const R = Math.random;
  const sc = row === 0 ? 0.9 + R() * 0.4 : row === 1 ? 0.75 + R() * 0.4 : 0.55 + R() * 0.4;
  const off = row === 0 ? 0.1 + R() * 0.6 : row === 1 ? 1 + R() * 2 : 3 + R() * 6;
  return {
    z,
    side,
    row,
    off,
    sc,
    sp: R() < 0.5 ? 0 : 1,
    ph: R() * 6.28,
  };
}

export function initSceneryPool(): SceneryItem[] {
  const list: SceneryItem[] = [];
  NT.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      list.push(
        createSceneryItem(
          row === 3 ? (i >> 1) * 30 + 8 : ((i + Math.random() * 0.6) * SCENERY_SPAN) / n,
          i % 2 ? 1 : -1,
          row
        )
      );
    }
  });
  return list;
}

export class RaceRenderer {
  private bgImg: HTMLImageElement;
  private carImgs: HTMLImageElement[];
  private nearTrees: HTMLImageElement[];
  private distTrees: HTMLImageElement[];
  private lampImg: HTMLImageElement;

  private moonCanvas: HTMLCanvasElement;
  private stars: Star[];
  private clouds: Cloud[];
  private tintCache = new Map<HTMLImageElement, HTMLCanvasElement>();
  private groundTile: HTMLCanvasElement | null = null;
  private groundPattern: CanvasPattern | null = null;
  private smoke: SmokeParticle[] = [];

  constructor() {
    this.bgImg = loadImage(BG_HORIZON_SRC);
    this.carImgs = CAR_SPRITE_SRCS.map(loadImage);
    this.nearTrees = TREE_NEAR_SRCS.map(loadImage);
    this.distTrees = TREE_DIST_SRCS.map(loadImage);
    this.lampImg = loadImage(LAMP_SPRITE_SRC);
    this.moonCanvas = buildMoonCanvas();

    this.stars = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: Math.random() < 0.2 ? 3 : 2,
      p: Math.random() * 6.28,
      sp: 0.8 + Math.random() * 2,
    }));

    this.clouds = [];
    const r = createSeededRandom(77);
    for (let i = 0; i < 11; i++) {
      const px = 3 + ((r() * 2) | 0);
      const wl = 40 + ((r() * 40) | 0);
      const hl = 18 + ((r() * 10) | 0);
      const y = 30 + r() * 370;
      const sc = 1 - (y / 700) * 0.7;
      this.clouds.push({
        im: buildCloudSprite(100 + i, wl, hl),
        w: Math.round(wl * px * sc),
        h: Math.round(hl * px * sc),
        x: r() * 1100 - 100,
        y,
        vx: 7 + (1 - y / 420) * 14 + r() * 4,
        a: Math.max(0.5, 1 - y / 520),
        ph: r() * 6.28,
      });
    }
  }

  public clearParticles(): void {
    this.smoke.length = 0;
  }

  public computeViewport(width: number, height: number): ViewportMetrics {
    const W = Math.max(1, width);
    const H = Math.max(1, height);
    const s = Math.max(W, H) / 1024;
    const ox = (W - 1024 * s) / 2;
    const oy = Math.min(0, Math.max(H - 1024 * s, 0.42 * H - 650 * s));
    const yp = (H * 0.93 - oy) / s;
    const f = Math.min(0.8, ((W / 2 / s) * 0.85) / 695);
    const pw0 = f * 695 * 0.36;
    return { W, H, s, ox, oy, yp, f, pw0 };
  }

  private tinted(im: HTMLImageElement, color: string): HTMLImageElement | HTMLCanvasElement {
    if (!im.complete || !im.width) return im;
    let cached = this.tintCache.get(im);
    if (!cached) {
      cached = makeCanvas(im.width, im.height);
      const x = cached.getContext('2d');
      if (x) {
        x.drawImage(im, 0, 0);
        x.globalCompositeOperation = 'multiply';
        x.fillStyle = color;
        x.fillRect(0, 0, cached.width, cached.height);
        x.globalCompositeOperation = 'destination-in';
        x.drawImage(im, 0, 0);
      }
      this.tintCache.set(im, cached);
    }
    return cached;
  }

  private emitExhaust(
    x1: number,
    x2: number,
    ey: number,
    k: number,
    car: CarEntity,
    isPlayer: boolean,
    dt: number,
    boost: boolean,
    wind: number
  ): void {
    const rawCount = ((isPlayer ? 20 : 8) + car.v * (isPlayer ? 0.2 : 0.1)) * dt;
    const n = Math.floor(rawCount) + (Math.random() < rawCount % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      this.smoke.push({
        x: (i & 1 ? x1 : x2) + (Math.random() - 0.5) * 3 * k,
        y: ey,
        vx: (Math.random() - 0.5) * 16 * k + wind * 10 * k,
        vy: (-12 + car.v * 0.5) * k * (0.7 + Math.random() * 0.6),
        k,
        age: 0,
        life: 0.6 + Math.random() * 0.6,
        b: boost,
      });
    }
    if (this.smoke.length > 260) {
      this.smoke.splice(0, this.smoke.length - 260);
    }
  }

  private updateAndDrawSmoke(g: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i];
      p.age += dt;
      if (p.age > p.life) {
        this.smoke.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;

      const a = p.age / p.life;
      const gz = Math.max(2, Math.round(4 * p.k));
      const sz = Math.max(gz, Math.round(((3 + a * 18) * p.k) / gz) * gz);
      const x = Math.round(p.x / gz) * gz;
      const y = Math.round(p.y / gz) * gz;
      const v = (110 + a * 110) | 0;
      const col = p.b && a < 0.3 ? '255,160,60' : `${v},${v},${v + 8}`;
      g.fillStyle = `rgba(${col},${(0.6 * (1 - a)).toFixed(2)})`;
      g.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
  }

  public render(
    g: CanvasRenderingContext2D,
    vp: ViewportMetrics,
    params: {
      ts: number;
      dt: number;
      cars: CarEntity[];
      player: CarEntity;
      tireSpec: TireSpec;
      trees: SceneryItem[];
      marks: SkidMark[];
      shake: number;
      boost: boolean;
      skid: boolean;
      frozen?: boolean;
    }
  ): void {
    const { W, H, s, ox, oy, yp, f, pw0 } = vp;
    const { ts, dt, cars, player: P, tireSpec, trees, marks, shake, boost, skid, frozen } = params;

    g.fillStyle = '#1d2a1f';
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(ox + (shake > 0 ? (Math.random() - 0.5) * 10 : 0), oy);
    g.scale(s, s);
    g.imageSmoothingEnabled = false;

    const tt = ts / 1000;
    const wind = Math.sin(tt * 0.7) * 0.5 + Math.sin(tt * 1.9) * 0.3;
    const yTop = -oy / s;
    const xL = -ox / s;
    const vw = W / s;

    // Sky gradient
    const sg = g.createLinearGradient(0, yTop, 0, 650);
    SKY_STOPS.forEach((c, i) => sg.addColorStop(i / (SKY_STOPS.length - 1), c));
    g.fillStyle = sg;
    g.fillRect(0, 0, 1024, 700);

    // Stars
    for (const st of this.stars) {
      const sy = yTop + st.y * (630 - yTop);
      g.globalAlpha = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tt * st.sp + st.p))) * (1 - st.y * 0.75);
      g.fillStyle = st.s === 3 ? '#cfe0ff' : '#fff';
      g.fillRect(Math.round(xL + st.x * vw), Math.round(sy), st.s, st.s);
    }
    g.globalAlpha = 1;

    // Moon + Glow
    {
      const mx = xL + vw * 0.76;
      const my = yTop + (650 - yTop) * 0.3;
      const mr = Math.max(80, Math.min(160, Math.round((Math.min(vw, 650 - yTop) * 0.5) / 40) * 40));
      const hg = g.createRadialGradient(mx, my, 0, mx, my, mr * 2.2);
      hg.addColorStop(0, 'rgba(190,210,255,.28)');
      hg.addColorStop(1, 'rgba(190,210,255,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = hg;
      g.fillRect(mx - mr * 2.2, my - mr * 2.2, mr * 4.4, mr * 4.4);
      g.globalCompositeOperation = 'source-over';
      g.imageSmoothingEnabled = false;
      g.drawImage(this.moonCanvas, Math.round(mx - mr / 2), Math.round(my - mr / 2), mr, mr);
    }

    // Clouds
    for (const cl of this.clouds) {
      if (!frozen) {
        cl.x += cl.vx * (1 + 0.25 * Math.sin(tt * 0.3 + cl.ph)) * dt;
        if (cl.x > 1060) cl.x = -cl.w - Math.random() * 150;
      }
      g.globalAlpha = cl.a;
      g.drawImage(
        cl.im,
        Math.round(cl.x),
        Math.round(yTop + ((cl.y - 30) / 370) * (560 - yTop) + Math.sin(tt * 0.2 + cl.ph) * 3),
        cl.w,
        cl.h
      );
    }
    g.globalAlpha = 1;

    // Horizon backdrop + ground scanlines
    if (this.bgImg.complete && this.bgImg.width) {
      g.imageSmoothingEnabled = true;
      const gI = this.tinted(this.bgImg, 'rgb(62,92,120)');
      g.drawImage(gI, 0, 650 - GH * 0.7442, 1024, 768 * 0.7442);
      g.imageSmoothingEnabled = false;

      if (!this.groundPattern) {
        const gt = makeCanvas(1376, TH);
        const gtCtx = gt.getContext('2d');
        if (gtCtx) {
          gtCtx.drawImage(gI, 0, -(GH + 6));
          this.groundTile = gt;
          this.groundPattern = g.createPattern(this.groundTile, 'repeat');
        }
      }

      if (this.groundPattern) {
        const TW = 1376;
        const pxm = TW / 30;
        const rpm = 8.5;
        for (let y = YH + 6; y < 1030; y++) {
          const kk = (y - YH) / (yp - YH);
          const wz = P.d + Z0 / kk - Z0;
          const tr = Math.floor(wz * rpm) % TH;
          const sx = hwI(y) / 5 / pxm;
          this.groundPattern.setTransform(new DOMMatrix([sx, 0, 0, 1, CX - (TW / 2) * sx, y - tr]));
          g.globalAlpha = Math.min(1, (y - YH - 6) / 60);
          g.fillStyle = this.groundPattern;
          g.fillRect(0, y, 1024, 1.3);
        }
        g.globalAlpha = 1;
      }
    }

    // Asphalt, curbs, lane boundaries
    for (let y = YH + 1; y < 1030; y++) {
      const kk = (y - YH) / (yp - YH);
      const wz = P.d + Z0 / kk - Z0;
      const h = hwI(y);
      const st = Math.floor(wz / 5) & 1;
      const e = Math.max(1, h * 0.012);

      g.globalAlpha = Math.min(1, (y - YH) / 20);
      g.fillStyle = st ? '#1b1d25' : '#1f212a';
      g.fillRect(CX - h, y, 2 * h, 1.3);

      g.fillStyle = st ? '#8d92a0' : '#7d2c34';
      g.fillRect(CX - h, y, h * 0.07, 1.3);
      g.fillRect(CX + h * 0.93, y, h * 0.07, 1.3);

      g.fillStyle = '#aeb2c0';
      g.fillRect(CX - h * 0.88, y, e, 1.3);
      g.fillRect(CX + h * 0.88 - e, y, e, 1.3);

      g.fillStyle = 'rgba(0,0,0,.55)';
      g.fillRect(CX - h - e * 1.6, y, e * 1.6, 1.3);
      g.fillRect(CX + h, y, e * 1.6, 1.3);
    }
    g.globalAlpha = 1;

    // Dashed centerline
    {
      const dj = Math.floor((P.d - Z0 * 0.5) / 12);
      g.fillStyle = '#c9ccd8';
      for (let j = dj; j < dj + 40; j++) {
        const s0 = j * 12;
        const Za = Math.max(Z0 * 0.5, s0 - P.d + Z0);
        const Zb = s0 + 6 - P.d + Z0;
        if (Zb <= Z0 * 0.5) continue;
        const ya = YH + ((yp - YH) * Z0) / Za;
        const yb = YH + ((yp - YH) * Z0) / Zb;
        const ha = Math.max(0.4, (13 * Z0) / Za);
        const hb = Math.max(0.4, (13 * Z0) / Zb);
        g.beginPath();
        g.moveTo(CX - ha, ya);
        g.lineTo(CX + ha, ya);
        g.lineTo(CX + hb, yb);
        g.lineTo(CX - hb, yb);
        g.fill();
      }
    }

    // Tire trails
    for (const c of cars) {
      const tr = c.tr;
      if (!tr || tr.length < 2) continue;
      g.fillStyle = c === P && Math.abs(P.dr || 0) > 0.35 ? 'rgba(8,8,12,.4)' : 'rgba(8,8,12,.22)';
      for (const sd of [-0.13, 0.13]) {
        for (let i = 1; i < tr.length; i++) {
          const a = tr[i - 1];
          const b = tr[i];
          const Za = a.z - P.d + Z0;
          const Zb = b.z - P.d + Z0;
          if (Za < Z0 * 0.4 || Zb < Z0 * 0.4 || Zb > Z0 + 400) continue;
          const ka = Z0 / Za;
          const kb = Z0 / Zb;
          const ya = YH + (yp - YH) * ka;
          const yb = YH + (yp - YH) * kb;
          const xa = CX + (a.u + sd) * f * hwI(ya);
          const xb = CX + (b.u + sd) * f * hwI(yb);
          const wa = Math.max(0.8, 4 * ka);
          const wb = Math.max(0.8, 4 * kb);
          g.beginPath();
          g.moveTo(xa - wa, ya);
          g.lineTo(xa + wa, ya);
          g.lineTo(xb + wb, yb);
          g.lineTo(xb - wb, yb);
          g.fill();
        }
      }
    }

    // Drift skid marks
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      if (m.z < P.d - 6) {
        marks.splice(i, 1);
        continue;
      }
      const Z = m.z - P.d + Z0;
      if (Z > Z0 + 300) continue;
      const k = Z0 / Z;
      const y = YH + (yp - YH) * k;
      const x = CX + m.u * f * hwI(y);
      g.fillStyle = 'rgba(20,20,24,.55)';
      g.fillRect(x - Math.max(1, 5 * k), y - Math.max(0.8, 3 * k), Math.max(2, 10 * k), Math.max(1.6, 6 * k));
    }

    // Finish line
    const fl = TRACK_LENGTH - P.d;
    if (fl > 0 && fl < 400) {
      const Z = fl + Z0;
      const y = YH + ((yp - YH) * Z0) / Z;
      const h = hwI(y) * 0.97;
      g.fillStyle = '#fff';
      g.fillRect(CX - h, y - Math.max(2, (10 * Z0) / Z), 2 * h, Math.max(3, (12 * Z0) / Z));
    }

    // Recycle and sort scenery
    for (const t of trees) {
      if (t.z < P.d - 10) {
        Object.assign(t, createSceneryItem(t.z + SCENERY_SPAN, t.side, t.row));
      }
    }
    trees.sort((a, b) => b.z - a.z);

    const drawLamp = (t: SceneryItem, d: number) => {
      const k = Z0 / (Z0 + d);
      const y = YH + (yp - YH) * k;
      const h = 520 * k;
      if (!this.lampImg.complete || !this.lampImg.width || h < 3) return;

      const w = (h * this.lampImg.width) / this.lampImg.height;
      const x = CX + t.side * (hwI(y) * 1.1 + w * 0.4);
      if (x < -w || x > 1024 + w) return;

      g.globalAlpha = Math.min(1, (440 - d) / 100);
      g.imageSmoothingEnabled = h < 200;
      g.save();
      g.translate(x, y);
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath();
      g.ellipse(0, 0, w * 0.5, Math.max(1, h * 0.02), 0, 0, Math.PI * 2);
      g.fill();
      g.drawImage(this.lampImg, -w / 2, -h, w, h);
      g.restore();

      const gl = h * 0.9;
      const gy = y - h * (1 - LH);
      const rg = g.createRadialGradient(x, gy, 0, x, gy, gl);
      rg.addColorStop(0, `rgba(255,214,140,${(0.62 + 0.08 * Math.sin(tt * 5 + t.z)).toFixed(2)})`);
      rg.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = rg;
      g.globalCompositeOperation = 'lighter';
      g.fillRect(x - gl, gy - gl, gl * 2, gl * 2);

      g.save();
      g.translate(x - t.side * hwI(y) * 0.5, y);
      g.scale(1, 0.14);
      const pr = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.6);
      pr.addColorStop(0, 'rgba(255,214,140,.42)');
      pr.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = pr;
      g.beginPath();
      g.arc(0, 0, h * 0.6, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.globalCompositeOperation = 'source-over';
    };

    const drawScenery = (t: SceneryItem) => {
      const d = t.z - P.d;
      if (d < -10 || d > 440) return;
      if (t.row === 3) {
        drawLamp(t, d);
        return;
      }
      const k = Z0 / (Z0 + d);
      const y = YH + (yp - YH) * k;
      const raw = (t.row === 2 ? this.distTrees : this.nearTrees)[t.sp];
      const sp = this.tinted(raw, 'rgb(84,108,150)');
      const h = 640 * k * t.sc;
      if (!sp.width || h < 3) return;

      const w = (h * sp.width) / sp.height;
      const x = CX + t.side * (hwI(y) * (1.05 + t.off) + w * 0.45);
      if (x < -w || x > 1024 + w) return;

      g.globalAlpha = Math.min(1, (440 - d) / 100);
      g.imageSmoothingEnabled = h < 260;
      g.save();
      g.translate(x, y);
      g.fillStyle = 'rgba(0,0,0,.22)';
      g.beginPath();
      g.ellipse(0, 0, w * 0.42, Math.max(1, h * 0.025), 0, 0, Math.PI * 2);
      g.fill();
      g.transform(1, 0, 0.004 + 0.008 * wind + 0.005 * Math.sin(tt * 1.5 + t.ph + t.z * 0.02), 1, 0, 0);
      g.drawImage(sp, -w / 2, -h, w, h);
      g.restore();
    };

    for (const t of trees) {
      if (t.z - P.d > 100) drawScenery(t);
    }

    // Horizon atmospheric glow
    g.globalAlpha = 1;
    const fg = g.createRadialGradient(CX, YH, 0, CX, YH, 380);
    fg.addColorStop(0, 'rgba(70,90,150,.55)');
    fg.addColorStop(0.5, 'rgba(40,60,115,.25)');
    fg.addColorStop(1, 'rgba(30,50,100,0)');
    g.fillStyle = fg;
    g.fillRect(0, 250, 1024, 560);

    for (const t of trees) {
      if (t.z - P.d <= 100) drawScenery(t);
    }

    // Cars
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    for (const c of cars.slice().sort((a, b) => b.d - a.d)) {
      const d = c.d - P.d;
      if (d < -6 || d > 420) continue;
      const k = Z0 / (Z0 + d);
      const y = YH + (yp - YH) * k;
      const x = CX + c.u * f * hwI(y);
      const w = pw0 * k;
      const im = this.carImgs[c.k];
      if (!im.complete || !im.width) continue;

      const h = (w * im.height) / im.width;
      const pl = c === P;

      g.save();
      g.translate(x, y - (pl && P.v > 5 && !frozen ? Math.random() * 2 : 0));
      g.rotate(c.sv * 0.05 + (pl ? (P.dr || 0) * 0.38 : 0));

      if (pl && skid && !frozen) {
        g.fillStyle = '#e6e6e6';
        for (let q = 0; q < 6; q++) {
          g.globalAlpha = 0.15 + Math.random() * 0.25;
          g.beginPath();
          g.arc(
            (Math.random() < 0.5 ? -1 : 1) * w * 0.35 + (Math.random() - 0.5) * 20,
            -Math.random() * 30,
            6 + Math.random() * 10,
            0,
            Math.PI * 2
          );
          g.fill();
        }
        g.globalAlpha = 1;
      }

      if (pl && boost && !frozen) {
        g.fillStyle = '#ff7a1a';
        g.globalAlpha = 0.85;
        for (let q = -1; q <= 1; q += 2) {
          g.beginPath();
          g.ellipse(q * w * 0.25, -8, w * 0.05, w * 0.16 * (0.7 + Math.random() * 0.5), 0, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
      }

      g.fillStyle = '#0007';
      g.beginPath();
      g.ellipse(0, 0, w * 0.55, Math.max(3, 10 * k), 0, 0, Math.PI * 2);
      g.fill();

      for (const q of [-1, 1]) {
        g.fillStyle = '#111';
        g.fillRect(q * w * 0.5 - w * 0.07, -h * 0.42, w * 0.14, h * 0.42);
        g.fillStyle = pl ? tireSpec.color : c.tc;
        g.fillRect(q * w * 0.5 - w * 0.07, -h * 0.42, w * 0.14, h * 0.07);
      }

      g.drawImage(im, -w / 2, -h, w, h);
      g.restore();

      if (!frozen) {
        this.emitExhaust(x - w / 2 + w * 0.29, x - w / 2 + w * 0.36, y - h * 0.1, k, c, pl, dt, pl && boost, wind);
      }
    }

    if (!frozen) {
      this.updateAndDrawSmoke(g, dt);
    }

    g.restore();
  }
}
