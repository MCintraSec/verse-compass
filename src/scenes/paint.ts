/** Small drawing tools shared by the scenes. */
export type Ctx = CanvasRenderingContext2D;

export interface Stage {
  w: number;
  h: number;
  /** One hundredth of the height, so things keep their proportions on any screen. */
  u: number;
  /** Device pixels per CSS pixel on the canvas. */
  ratio: number;
  dark: boolean;
}

/** The layers of a scene, from back to front. Only `frame` and `top` are redrawn as time passes. */
export interface Layers {
  back(ctx: Ctx): void;
  frame?(ctx: Ctx, seconds: number): void;
  front?(ctx: Ctx): void;
  top?(ctx: Ctx, seconds: number): void;
}

/** Prepares a drawing for one screen size and theme. */
export type Scene = (stage: Stage) => Layers;

/** Half the width of the note under the verse (.note in globals.css). Bright things stay out of it. */
export const NOTE_HALF = 272;

export const TAU = Math.PI * 2;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, at: number) => from + (to - from) * at;
export const ease = (at: number) => at * at * (3 - 2 * at);

/** The same numbers every time, so a scene never changes shape between two visits. */
export function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function many<T>(count: number, make: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => make(index));
}

/** "#rrggbb" with an opacity. */
export function fade(color: string, opacity: number): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return `rgb(${r} ${g} ${b} / ${clamp(opacity)})`;
}

/** On a tall screen the words reach further down, so the bright part of the sky starts lower. */
export function sky(ctx: Ctx, { w, h }: Stage, stops: [number, string][]) {
  const push = w < h ? 0.55 : 1;
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) gradient.addColorStop(Math.pow(at, push), color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, opacity: number, flat = 1) {
  if (opacity <= 0) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * clamp(opacity);
  ctx.drawImage(softDisc(color), x - radius, y - radius * flat, radius * 2, radius * 2 * flat);
  ctx.globalAlpha = before;
}

const SOFT_SIZE = 256;
const softDiscs = new Map<string, HTMLCanvasElement>();

/** Painting a gradient is slow and clouds need dozens per frame, so each color is painted once. */
function softDisc(color: string): HTMLCanvasElement {
  const known = softDiscs.get(color);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SOFT_SIZE;
  const ctx = canvas.getContext("2d")!;
  const half = SOFT_SIZE / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.35, fade(color, 0.45));
  gradient.addColorStop(1, fade(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SOFT_SIZE, SOFT_SIZE);
  softDiscs.set(color, canvas);
  return canvas;
}

export function disc(ctx: Ctx, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

/** A soft rolling outline: the height of the land at each x. */
export function rolling(seed: number, stage: Stage, base: number, height: number, stretch = 1): (x: number) => number {
  const random = randomFrom(seed);
  const waves = [0.7, 1.7, 3.9].map((speed, i) => ({
    speed: (speed * (0.8 + random() * 0.4)) / stretch,
    phase: random() * TAU,
    size: [0.62, 0.28, 0.1][i]!,
  }));
  return (x) => {
    const at = ((x - stage.w / 2) / stage.h) * TAU * 0.5;
    const wave = waves.reduce((sum, { speed, phase, size }) => sum + Math.sin(at * speed + phase) * size, 0);
    return base - wave * height;
  };
}

/** A thin moon, lit from the lower right. */
export function crescent(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.45);
  ctx.fillStyle = "#f6f0dc";
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
  ctx.ellipse(0, 0, radius * 0.5, radius, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.fill();
  ctx.restore();
}

/** Fills the land under an outline, optionally melting into mist towards its foot. */
export function land(ctx: Ctx, { w, h }: Stage, outline: (x: number) => number, color: string, foot?: string) {
  ctx.beginPath();
  ctx.moveTo(0, h);
  let highest = h;
  for (let x = 0; x <= w + 4; x += 4) {
    const y = outline(x);
    highest = Math.min(highest, y);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w + 4, h);
  ctx.closePath();
  if (foot) {
    const gradient = ctx.createLinearGradient(0, highest, 0, Math.min(h, highest + h * 0.22));
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, foot);
    ctx.fillStyle = gradient;
  } else ctx.fillStyle = color;
  ctx.fill();
}

export interface Star {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

export function starField(seed: number, { w, h, u }: Stage, count: number, lowest: number): Star[] {
  const random = randomFrom(seed);
  const amount = Math.round(count * clamp(w / h, 0.55, 1.8));
  return many(amount, () => ({
    x: random() * w,
    y: Math.pow(random(), 1.25) * lowest * h,
    size: (0.05 + Math.pow(random(), 4) * 0.13) * u + 0.35,
    phase: random() * TAU,
    speed: 0.35 + random() * 0.9,
  }));
}

export function twinkle(ctx: Ctx, stars: Star[], seconds: number, color = "#ffffff", strength = 1) {
  ctx.fillStyle = color;
  for (const { x, y, size, phase, speed } of stars) {
    ctx.globalAlpha = strength * (0.5 + 0.38 * Math.sin(seconds * speed + phase));
    ctx.beginPath();
    ctx.arc(x, y, size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The four-pointed star of the logo. */
export function morningStar(ctx: Ctx, x: number, y: number, size: number, color: string) {
  const waist = size * 0.13;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const reach = i % 2 === 0 ? size : waist * 1.35;
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  ctx.closePath();
  ctx.fill();
}

/** A soft cloud made of overlapping puffs, with a flat foot. */
export interface Cloud {
  x: number;
  y: number;
  size: number;
  speed: number;
  puffs: { x: number; y: number; r: number }[];
}

export function cloud(random: () => number, x: number, y: number, size: number, speed: number): Cloud {
  const count = 7;
  return {
    x,
    y,
    size,
    speed,
    puffs: many(count, (i) => {
      const across = (i / (count - 1)) * 2 - 1;
      return { x: across * 1.5, y: -(1 - across * across) * 0.32 * (0.6 + random() * 0.6), r: 0.42 + (1 - Math.abs(across)) * 0.38 + random() * 0.12 };
    }),
  };
}

export function drawCloud(ctx: Ctx, stage: Stage, { x, y, size, speed, puffs }: Cloud, seconds: number, color: string, opacity: number) {
  const span = stage.w + size * 5;
  const left = ((((x + seconds * speed + size * 2.5) % span) + span) % span) - size * 2.5;
  const wide = size * CLOUD_REACH;
  ctx.globalAlpha = clamp(opacity / CLOUD_OPACITY);
  ctx.drawImage(cloudPicture(puffs, color), left - wide, y - wide / 2, wide * 2, wide);
  ctx.globalAlpha = 1;
}

/** How far a cloud reaches from its middle, in cloud sizes. */
const CLOUD_REACH = 2.8;
const CLOUD_OPACITY = 0.7;
const CLOUD_PIXELS = 320;
const cloudPictures = new WeakMap<Cloud["puffs"], HTMLCanvasElement>();

/** Each cloud is painted once and then only moved. */
function cloudPicture(puffs: Cloud["puffs"], color: string): HTMLCanvasElement {
  const known = cloudPictures.get(puffs);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = CLOUD_PIXELS;
  canvas.height = CLOUD_PIXELS / 2;
  const ctx = canvas.getContext("2d")!;
  const size = CLOUD_PIXELS / 2 / CLOUD_REACH;
  for (const { x, y, r } of puffs)
    glow(ctx, canvas.width / 2 + x * size, canvas.height / 2 + y * size, r * size * 1.5, color, CLOUD_OPACITY * 0.8, 0.62);
  cloudPictures.set(puffs, canvas);
  return canvas;
}

/** A bird seen from afar: two curved wings. `lift` goes from -1 to 1 as it flaps. */
export function bird(ctx: Ctx, x: number, y: number, wing: number, lift: number, color: string, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(0, wing * 0.1);
    ctx.quadraticCurveTo(side * wing * 0.45, -wing * (0.16 + 0.3 * lift), side * wing, -wing * 0.32 * lift);
    ctx.quadraticCurveTo(side * wing * 0.45, -wing * (0.02 + 0.22 * lift), 0, wing * 0.1);
  }
  ctx.fill();
  ctx.restore();
}

/** Blades of grass along the bottom, bending together like a breeze passing. */
export function grass(seed: number, { w, h, u }: Stage, outline: (x: number) => number, height: number) {
  const random = randomFrom(seed);
  const blades = many(Math.round(w / 7), () => {
    const x = random() * w;
    return { x, y: outline(x) + random() * u * 3, tall: height * (0.45 + random() * 0.75), lean: random() - 0.5 };
  });
  return (ctx: Ctx, seconds: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, u * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const { x, y, tall, lean } of blades) {
      if (y - tall > h) continue;
      const bend = (lean * 0.6 + 0.32 * Math.sin(seconds * 0.9 + (x / h) * 5)) * tall * 0.55;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x, y - tall * 0.6, x + bend, y - tall);
    }
    ctx.stroke();
  };
}
