import { bird, clamp, cloud, type Ctx, disc, drawCloud, ease, fade, glow, grass, land, many, mix, morningStar, NOTE_HALF, randomFrom, rolling, type Scene, sky, starField, TAU, twinkle } from "./paint";

type Stops = [number, string][];

/** "Joy comes in the morning" (Psalm 30:5): the usual scene, when no feeling stands out. */
export const dawn: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(61);
  const clouds = many(5, (i) => cloud(random, (i / 5) * w * 1.2, h * mix(0.68, 0.8, random()), (8 + random() * 7) * u, 0.3 * u));
  const stars = starField(8, stage, 70, 0.5);
  const skyStops: Stops = dark
    ? [[0, "#081a2c"], [0.5, "#123a5a"], [0.76, "#5f5a6c"], [0.9, "#b98a78"]]
    : [[0, "#a9cfe6"], [0.4, "#d3e7f1"], [0.7, "#fbe9d6"], [0.88, "#ffc9a0"]];
  return {
    back(ctx) {
      sky(ctx, stage, skyStops);
      glow(ctx, w * 0.6, h * 0.88, 44 * u, dark ? "#f0a477" : "#fff0d2", dark ? 0.4 : 0.9, 0.55);
    },
    frame(ctx, t) {
      if (dark) twinkle(ctx, stars, t, "#ffffff", 0.7);
      const x = w * 0.2;
      const y = h * (w < h ? 0.76 : 0.66);
      const pulse = Math.sin(t * 0.9);
      glow(ctx, x, y, (dark ? 7 : 11) * u, "#ffffff", (dark ? 0.4 : 0.75) + 0.12 * pulse);
      morningStar(ctx, x, y, u * (3 + 0.3 * pulse), dark ? "#fff3df" : "#ffffff");
      for (const one of clouds) drawCloud(ctx, stage, one, t, dark ? "#c98f7c" : "#ffffff", dark ? 0.15 : 0.4);
    },
    front(ctx) {
      const colors = dark ? ["#4d5169", "#23405b", "#0a1a2a"] : ["#d6b3aa", "#8296a8", "#3d5f78"];
      land(ctx, stage, rolling(19, stage, h * 0.84, 5 * u), colors[0]!);
      land(ctx, stage, rolling(33, stage, h * 0.9, 4 * u), colors[1]!);
      land(ctx, stage, rolling(6, stage, h * 0.96, 3 * u), colors[2]!);
    },
  };
};

/** "He leads me beside still waters" (Psalm 23:2). */
export const calm: Scene = (stage) => {
  const { w, h, u, ratio, dark } = stage;
  const shore = h * 0.76;
  const random = randomFrom(23);
  const p = dark
    ? { sky: [[0, "#0a2230"], [0.45, "#174556"], [0.76, "#4f7f86"]] as Stops, hills: ["#3c6a73", "#26505b", "#173b46"], water: "#0c2c38", light: "#bfe6e2", reed: "#081d26" }
    : { sky: [[0, "#a6d3da"], [0.42, "#d2e9e8"], [0.76, "#f6f3e4"]] as Stops, hills: ["#b9d3d1", "#8fb7b6", "#639595"], water: "#7fb0b3", light: "#ffffff", reed: "#2f6265" };
  const glints = many(70, () => {
    const depth = Math.pow(random(), 1.4);
    return { x: random() * w, depth, y: shore + 1.2 * u + depth * (h - shore), long: (1.5 + depth * 8) * u, phase: random() * TAU, speed: 0.3 + random() * 0.5 };
  });
  const mist = many(5, (i) => cloud(random, (i / 5) * w * 1.2, shore + (random() - 0.6) * 3 * u, (10 + random() * 8) * u, (0.25 + random() * 0.3) * u));
  const reeds = many(26, (i) => ({ x: (i % 2 ? w - Math.pow(random(), 1.6) * 24 * u : Math.pow(random(), 1.6) * 24 * u), tall: (6 + random() * 11) * u, lean: random() - 0.5, head: random() > 0.45 }));
  return {
    back(ctx) {
      sky(ctx, stage, p.sky);
      glow(ctx, w * 0.5, shore, 40 * u, dark ? "#9fd0cc" : "#fffbe8", dark ? 0.3 : 0.8, 0.5);
      const hills = [rolling(41, stage, h * 0.69, 5 * u), rolling(13, stage, h * 0.725, 3.6 * u), rolling(27, stage, h * 0.752, 2 * u)];
      hills.forEach((outline, i) => land(ctx, stage, outline, p.hills[i]!));
      // The water is the shore upside down, a little squashed.
      const deep = h - shore;
      ctx.save();
      ctx.translate(0, shore);
      ctx.scale(1, -1);
      const from = Math.min(shore, deep * 1.5);
      ctx.drawImage(ctx.canvas, 0, (shore - from) * ratio, w * ratio, from * ratio, 0, 0, w, -deep);
      ctx.restore();
      ctx.save();
      ctx.translate(0, shore);
      const water = ctx.createLinearGradient(0, 0, 0, deep);
      water.addColorStop(0, fade(p.water, 0.25));
      water.addColorStop(1, fade(p.water, 0.88));
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, w, deep);
      ctx.restore();
    },
    frame(ctx, t) {
      ctx.lineCap = "round";
      for (const { x, y, long, depth, phase, speed } of glints) {
        const shine = Math.max(0, Math.sin(t * speed + phase));
        ctx.strokeStyle = fade(p.light, shine * (dark ? 0.32 : 0.7));
        ctx.lineWidth = (0.1 + depth * 0.22) * u;
        const at = x + Math.sin(t * 0.25 + phase) * 1.5 * u;
        ctx.beginPath();
        ctx.moveTo(at - long / 2, y);
        ctx.lineTo(at + long / 2, y);
        ctx.stroke();
      }
      // A drop falls now and then and its rings open slowly.
      for (const [i, place] of [0.3, 0.74, 0.5].entries()) {
        const age = ((t + i * 3.3) % 10) / 7;
        if (age > 1) continue;
        for (const lag of [0, 0.16, 0.32]) {
          const grown = age - lag;
          if (grown <= 0) continue;
          ctx.strokeStyle = fade(p.light, (1 - age) * 0.75);
          ctx.lineWidth = 0.18 * u;
          ctx.beginPath();
          ctx.ellipse(w * place, h * (0.86 + i * 0.035), grown * 15 * u, grown * 3 * u, 0, 0, TAU);
          ctx.stroke();
        }
      }
      for (const one of mist) drawCloud(ctx, stage, one, t, dark ? "#a9cccb" : "#ffffff", dark ? 0.1 : 0.34);
    },
    top(ctx, t) {
      ctx.strokeStyle = p.reed;
      ctx.lineCap = "round";
      for (const { x, tall, lean, head } of reeds) {
        const sway = (lean * 0.5 + 0.12 * Math.sin(t * 0.7 + x / (8 * u))) * tall;
        ctx.lineWidth = 0.28 * u;
        ctx.beginPath();
        ctx.moveTo(x, h + u);
        ctx.quadraticCurveTo(x, h - tall * 0.5, x + sway, h - tall);
        ctx.stroke();
        if (!head) continue;
        ctx.lineWidth = 0.95 * u;
        ctx.beginPath();
        ctx.moveTo(x + sway * 0.98, h - tall);
        ctx.lineTo(x + sway * 1.06, h - tall - 2 * u);
        ctx.stroke();
      }
    },
  };
};

function peak(ctx: Ctx, seed: number, x: number, foot: number, tall: number, half: number, colors: { lit: string; shade: string; snow: string; snowShade: string }) {
  const random = randomFrom(seed);
  const steps = 7;
  const side = (way: number) => many(steps + 1, (i) => {
    const down = i / steps;
    return [x + way * half * (down + (i % steps ? (random() - 0.5) * 0.09 : 0)), foot - tall * (1 - down)] as const;
  });
  const left = side(-1);
  const right = side(1);
  const spine = many(steps + 1, (i) => [x + half * ((i / steps) * 0.12 + (i ? (random() - 0.5) * 0.16 : 0)), foot - tall * (1 - i / steps)] as const);
  const fill = (points: (readonly [number, number])[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [px, py] of points) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();
  };
  fill([...left, ...[...spine].reverse()], colors.shade);
  fill([...right, ...[...spine].reverse()], colors.lit);
  // Snow reaches down in uneven tongues.
  const tongue = (edge: readonly (readonly [number, number])[], color: string) => {
    const [a, b] = [edge[2]!, spine[2]!];
    const teeth = many(5, (i) => [mix(a[0], b[0], i / 4), mix(a[1], b[1], i / 4) + (i % 2 ? 0.08 + random() * 0.14 : random() * 0.05 - 0.02) * tall] as const);
    fill([...edge.slice(0, 3), ...teeth, ...spine.slice(0, 3).reverse()], color);
  };
  tongue(left, colors.snowShade);
  tongue(right, colors.snow);
}

/** "They will mount up with wings like eagles" (Isaiah 40:31). */
export const strength: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(71);
  const p = dark
    ? { sky: [[0, "#1a1730"], [0.42, "#3d2a47"], [0.72, "#824a4e"], [0.9, "#d98a5a"]] as Stops, sun: "#ffc27c", cloud: "#d99a7e", eagle: "#120f1e",
        far: { lit: "#8a5660", shade: "#64435a", snow: "#a8717a", snowShade: "#7f5a6b" }, near: { lit: "#70424f", shade: "#3c2a42", snow: "#d79a86", snowShade: "#7d566c" } }
    : { sky: [[0, "#f7dcae"], [0.4, "#fdeccd"], [0.7, "#ffdcae"], [0.88, "#ffbe85"]] as Stops, sun: "#fffbe6", cloud: "#fff6e8", eagle: "#4a2f2a",
        far: { lit: "#e2a988", shade: "#c78f82", snow: "#fff3e2", snowShade: "#edc9b6" }, near: { lit: "#c07a62", shade: "#8c5a5d", snow: "#fffaf0", snowShade: "#e0b7aa" } };
  const seas = many(3, (row) => many(5, (i) => cloud(random, (i / 5) * w * 1.3, h * (0.93 + row * 0.04), (9 + row * 3 + random() * 7) * u, (0.5 + row * 0.35) * u)));
  const wide = Math.max(w * 0.5, 40 * u);
  const at = (across: number) => w / 2 + across * wide;
  return {
    back(ctx) {
      sky(ctx, stage, p.sky);
      // Between two peaks and beside the note, so it never shines through the words.
      const sun = w < h ? { x: at(0.42), y: h * 0.84 } : { x: Math.max(at(0.42), w / 2 + NOTE_HALF + 7 * u), y: h * 0.78 };
      glow(ctx, sun.x, sun.y, (dark ? 44 : 60) * u, p.sun, dark ? 0.4 : 0.95);
      disc(ctx, sun.x, sun.y, 5 * u, dark ? "#ffdca6" : "#fffdf2");
      // The high ones stand at the sides, where no words are.
      for (const [i, [across, tall]] of ([[-0.98, 0.45], [-0.3, 0.26], [0.16, 0.3], [0.98, 0.41]] as const).entries()) peak(ctx, 80 + i, at(across), h * 1.04, h * tall, tall * 105 * u, p.far);
      for (const [i, [across, tall]] of ([[-0.66, 0.39], [0.74, 0.35]] as const).entries()) peak(ctx, 90 + i, at(across), h * 1.08, h * tall, tall * 100 * u, p.near);
    },
    frame(ctx, t) {
      // The eagle circles wide and rarely flaps.
      const turn = t * 0.2 + 2.4;
      const x = w / 2 + Math.cos(turn) * w * 0.36;
      const y = h * 0.66 + Math.sin(turn * 2) * 5 * u;
      const flapping = clamp(Math.sin(t * 0.5) * 5 - 3.6);
      const near = 1 + 0.2 * Math.sin(turn);
      eagle(ctx, x, y, 4.6 * u * near, 0.5 + flapping * 0.55 * Math.sin(t * 5), p.eagle, -Math.sin(turn) * 0.12 * Math.sign(w));
    },
    top(ctx, t) {
      seas.forEach((row, i) => row.forEach((one) => drawCloud(ctx, stage, one, t, p.cloud, dark ? 0.3 : 0.55 + i * 0.1)));
      glow(ctx, w / 2, h * 1.03, Math.max(w * 0.7, 40 * u), p.cloud, dark ? 0.35 : 0.7, 0.1);
    },
  };
};

function eagle(ctx: Ctx, x: number, y: number, wing: number, lift: number, color: string, tilt: number) {
  bird(ctx, x, y, wing, lift, color, tilt);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, wing * 0.02, wing * 0.085, wing * 0.2, 0, 0, TAU);
  ctx.moveTo(-wing * 0.05, wing * 0.14);
  ctx.lineTo(-wing * 0.12, wing * 0.36);
  ctx.lineTo(wing * 0.12, wing * 0.36);
  ctx.lineTo(wing * 0.05, wing * 0.14);
  // Open feathers at the tips.
  for (const side of [-1, 1])
    for (const feather of [0, 1, 2]) {
      const tipX = side * wing * (0.92 + feather * 0.045);
      const tipY = -wing * 0.32 * lift + (feather - 1) * wing * 0.05;
      ctx.moveTo(side * wing * 0.8, -wing * 0.29 * lift);
      ctx.lineTo(tipX + side * wing * 0.1, tipY - wing * 0.03);
      ctx.lineTo(tipX, tipY + wing * 0.03);
    }
  ctx.fill();
  ctx.restore();
}

/** The site's name and the language buttons live up there. */
const HEADER_HEIGHT = 80;

/** "They shall be as white as snow" (Isaiah 1:18). */
export const mercy: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(37);
  const p = dark
    ? { sky: [[0, "#141f38"], [0.5, "#25355a"], [0.85, "#465781"]] as Stops, trees: ["#4d5f82", "#33456a", "#1c2a48"], snow: ["#4c5d86", "#7587ab"], flake: "#e8eefb" }
    : { sky: [[0, "#b9cde2"], [0.45, "#d3dfec"], [0.85, "#eee9ee"]] as Stops, trees: ["#b4c6d8", "#8aa3bb", "#5b7892"], snow: ["#e3ebf3", "#ffffff"], flake: "#ffffff" };
  const flakes = many(Math.round(130 * clamp(w / h, 0.6, 1.6)), () => {
    const near = random();
    return { x: random() * w, y: random() * h * 1.1, size: (0.14 + near * near * 0.42) * u, fall: (1.6 + near * 3.2) * u, sway: (0.6 + random() * 1.6) * u, phase: random() * TAU, near };
  });
  return {
    back(ctx) {
      sky(ctx, stage, p.sky);
      glow(ctx, w * 0.5, h * 0.7, 50 * u, dark ? "#aebfe0" : "#ffffff", dark ? 0.1 : 0.75, 0.6);
      const rows = [[0.82, 5], [0.87, 9], [0.93, 17]] as const;
      rows.forEach(([base, tall], row) => {
        const ground = rolling(50 + row, stage, h * base, 2.5 * u);
        land(ctx, stage, ground, row < 2 ? p.trees[row]! : p.snow[0]!, row < 2 ? p.snow[0]! : undefined);
        const count = Math.round((w / (tall * u)) * [1.7, 1.1, 0.75][row]!);
        for (let i = 0; i < count; i++) {
          const x = ((i + random()) / count) * w;
          // The nearest trees frame the scene and leave the middle open.
          if (row === 2 && Math.abs(x / w - 0.5) < 0.24) continue;
          pine(ctx, x, ground(x) + u, tall * u * (0.55 + random() * 0.75), p.trees[row]!, fade(p.snow[1]!, dark ? 0.35 : 0.8));
        }
      });
      land(ctx, stage, rolling(57, stage, h * 0.965, 2 * u), p.snow[1]!);
    },
    top(ctx, t) {
      ctx.fillStyle = p.flake;
      for (const { x, y, size, fall, sway, phase, near } of flakes) {
        const down = (y + t * fall) % (h * 1.1);
        const across = (((x + Math.sin(t * 0.6 + phase) * sway + t * 0.5 * u) % w) + w) % w;
        // Fainter where the words are, so no flake sits on a letter.
        const overVerse = down < h * (w < h ? 0.88 : 0.72) && Math.abs(across - w / 2) < Math.max(w * 0.3, 40 * u);
        const overWords = overVerse || down - h * 0.05 < HEADER_HEIGHT;
        ctx.globalAlpha = (0.45 + near * 0.5) * (overWords ? (dark ? 0.1 : 0.3) : 1);
        ctx.beginPath();
        ctx.arc(across, down - h * 0.05, size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
};

function pine(ctx: Ctx, x: number, foot: number, tall: number, color: string, snow: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x - tall * 0.02, foot - tall * 0.12, tall * 0.04, tall * 0.14);
  // From the lowest boughs up, so each layer rests its snow on the one below.
  for (let level = 4; level >= 0; level--) {
    const top = foot - tall * (1 - level * 0.17);
    const low = top + tall * (0.2 + level * 0.018);
    const half = tall * (0.075 + level * 0.045);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + half, low);
    ctx.quadraticCurveTo(x + half * 0.5, low - tall * 0.02, x, low + tall * 0.012);
    ctx.quadraticCurveTo(x - half * 0.5, low - tall * 0.02, x - half, low);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - half, low);
    ctx.quadraticCurveTo(x - half * 0.45, low - tall * 0.05, x - half * 0.1, top + tall * 0.09);
    ctx.closePath();
    ctx.fill();
  }
}

/** "Let the field and all that is in it exult" (Psalm 96:12). */
export const joy: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(19);
  const p = dark
    ? { sky: [[0, "#2a1c3a"], [0.45, "#57304f"], [0.72, "#96494d"], [0.9, "#f0a25c"]] as Stops, ray: "#ffd08a", hills: ["#8f5a4c", "#5e4438", "#2f2b26"], stem: "#29301f", petals: ["#ff9a76", "#ffd166", "#f7e3d0", "#e8738a"] }
    : { sky: [[0, "#ffe7a3"], [0.4, "#fff2c9"], [0.7, "#ffe3a6"], [0.86, "#ffd07a"]] as Stops, ray: "#ffffff", hills: ["#d6cf82", "#a4bd6a", "#6f9f58"], stem: "#4a7d43", petals: ["#ff7f5c", "#ffc02e", "#ffffff", "#ef6f8f"] };
  const sun = { x: w * 0.5, y: h * (w < h ? 0.86 : 0.82) };
  const near = rolling(11, stage, h * 0.93, 2.5 * u);
  const blades = grass(15, stage, near, 7 * u);
  const flowers = many(Math.round((w / u) * 0.62), () => {
    const depth = random();
    return { x: random() * w, depth, tall: (4 + depth * 8) * u, size: (0.5 + depth * 0.75) * u, color: p.petals[Math.floor(random() * 4)]!, phase: random() * TAU, lean: random() - 0.5 };
  }).sort((a, b) => a.depth - b.depth);
  const loose = many(20, () => ({ x: random() * w, y: random(), rise: (1.2 + random() * 1.8) * u, size: (0.35 + random() * 0.4) * u, color: p.petals[Math.floor(random() * 4)]!, phase: random() * TAU }));
  const flock = many(7, (i) => ({ x: (i % 4) * 4 * u + random() * 2 * u, y: (i % 3) * 2.2 * u, phase: random() * TAU }));
  return {
    back(ctx) {
      sky(ctx, stage, p.sky);
    },
    frame(ctx, t) {
      // Rays turn slowly around the sun.
      ctx.save();
      ctx.translate(sun.x, sun.y);
      ctx.rotate(t * 0.025);
      const reach = Math.hypot(w, h);
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, reach * 0.8);
      light.addColorStop(0, fade(p.ray, dark ? 0.2 : 0.75));
      light.addColorStop(1, fade(p.ray, 0));
      ctx.fillStyle = light;
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * TAU;
        const half = 0.085 + 0.03 * Math.sin(t * 0.4 + i * 1.9);
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle - half) * reach, Math.sin(angle - half) * reach);
        ctx.lineTo(Math.cos(angle + half) * reach, Math.sin(angle + half) * reach);
      }
      ctx.fill();
      ctx.restore();
      glow(ctx, sun.x, sun.y, (dark ? 26 : 38) * u, dark ? "#ffc879" : "#fffdf0", dark ? 0.55 : 1);
      disc(ctx, sun.x, sun.y, 7.5 * u, dark ? "#ffe0a3" : "#fffef6");
      const cross = ((t * 2.8 * u + w * 0.15) % (w + 50 * u)) - 25 * u;
      for (const { x, y, phase } of flock) bird(ctx, cross + x, h * 0.66 + y - cross * 0.04, 1.4 * u, Math.sin(t * 5.4 + phase), fade(dark ? "#2a1c3a" : "#7a5a2e", 0.75));
    },
    front(ctx) {
      land(ctx, stage, rolling(44, stage, h * 0.84, 3.5 * u), p.hills[0]!);
      land(ctx, stage, rolling(16, stage, h * 0.885, 3 * u), p.hills[1]!);
      land(ctx, stage, near, p.hills[2]!);
    },
    top(ctx, t) {
      blades(ctx, t, p.stem);
      for (const { x, depth, tall, size, color, phase, lean } of flowers) {
        const foot = Math.min(h + u, near(x) + (1 + depth * 7) * u);
        const sway = (lean * 0.35 + 0.14 * Math.sin(t * 1.1 + (x / h) * 4 + phase * 0.2)) * tall;
        ctx.strokeStyle = p.stem;
        ctx.lineWidth = 0.18 * u;
        ctx.beginPath();
        ctx.moveTo(x, foot);
        ctx.quadraticCurveTo(x, foot - tall * 0.6, x + sway, foot - tall);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * TAU + phase;
          ctx.moveTo(x + sway, foot - tall);
          ctx.arc(x + sway + Math.cos(angle) * size * 0.62, foot - tall + Math.sin(angle) * size * 0.55, size * 0.5, 0, TAU);
        }
        ctx.fill();
        disc(ctx, x + sway, foot - tall, size * 0.32, dark ? "#5e3a22" : "#f5a51c");
      }
      for (const { x, y, rise, size, color, phase } of loose) {
        const travel = (y + (t * rise) / (h * 0.5)) % 1;
        ctx.save();
        ctx.translate((x + t * 1.4 * u + Math.sin(t * 0.8 + phase) * 3 * u) % w, h * (0.95 - travel * 0.42));
        ctx.rotate(t * 0.7 + phase);
        ctx.globalAlpha = Math.sin(travel * Math.PI) * 0.9;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * (0.35 + 0.25 * Math.sin(t * 1.7 + phase)), 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    },
  };
};

/** "The wind ceased and there was a great calm" (Mark 4:39): rough at first, it settles as you read. */
export const gentleness: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(83);
  const p = dark
    ? { sky: [[0, "#13202b"], [0.45, "#2b4350"], [0.72, "#526565"], [0.8, "#b08d6f"]] as Stops, sun: "#f7d2a0", cloud: "#3a4f5b", waves: ["#4c6a72", "#0f2530"], foam: "#d5e4e1", boat: "#0b151c", sail: "#e9d3b4" }
    : { sky: [[0, "#b7cdd0"], [0.42, "#dbe5e0"], [0.72, "#fbeccf"], [0.8, "#ffdcae"]] as Stops, sun: "#fff8e0", cloud: "#96adb4", waves: ["#a9c9c6", "#3e7580"], foam: "#ffffff", boat: "#4d3a34", sail: "#fff9ec" };
  const line = h * 0.77;
  const clouds = many(7, (i) => cloud(random, (i / 7) * w * 1.2, h * mix(0.62, 0.71, random()), (9 + random() * 8) * u, (0.4 + random() * 0.4) * u));
  const rows = many(8, (i) => ({ at: i / 7, phase: random() * TAU, color: blend(p.waves[0]!, p.waves[1]!, i / 7) }));
  const heightOf = (row: { at: number; phase: number }, x: number, t: number, rough: number) => {
    const size = mix(0.35, 2.4, row.at) * u * mix(0.3, 1, rough);
    const along = (x / h) * mix(26, 7, row.at);
    return line + Math.pow(row.at, 1.25) * (h - line) * 0.9 + 0.6 * u - size * (Math.sin(along + t * mix(0.5, 0.9, row.at) + row.phase) * 0.7 + Math.sin(along * 1.9 - t * 0.6 + row.phase * 2) * 0.3);
  };
  return {
    back(ctx) {
      sky(ctx, stage, p.sky);
      ctx.fillStyle = p.waves[0]!;
      ctx.fillRect(0, line, w, h - line);
    },
    frame(ctx, t) {
      const settled = ease(clamp(t / 16));
      glow(ctx, w * 0.36, line - 3 * u, 46 * u, p.sun, mix(0.2, dark ? 0.42 : 0.95, settled));
      disc(ctx, w * 0.36, line - 2.5 * u, 4 * u, fade(p.sun, settled));
      for (const one of clouds) drawCloud(ctx, stage, one, t, p.cloud, mix(dark ? 0.6 : 0.42, dark ? 0.18 : 0.1, settled));
      const rough = 1 - settled;
      for (const [i, row] of rows.entries()) {
        land(ctx, stage, (x) => heightOf(row, x, t, rough), row.color);
        if (i === 0) glow(ctx, w * 0.36, line + 2 * u, 24 * u, p.sun, settled * 0.6, 0.14);
        ctx.strokeStyle = fade(p.foam, mix(0.32, 0.6, rough) * (0.35 + row.at * 0.65));
        ctx.lineWidth = mix(0.08, 0.2, row.at) * u;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 5) {
          const crest = Math.sin((x / h) * mix(26, 7, row.at) * 0.8 + row.phase * 3 + t * 0.3) > 0.25;
          const y = heightOf(row, x, t, rough);
          if (crest) ctx.lineTo(x, y);
          else ctx.moveTo(x + 5, heightOf(row, x + 5, t, rough));
        }
        ctx.stroke();
        if (i === 3) {
          const x = (w < h ? w * 0.66 : w / 2 + Math.max(w * 0.2, NOTE_HALF + 9 * u)) + Math.sin(t * 0.08) * 3 * u;
          const slope = (heightOf(row, x + 2 * u, t, rough) - heightOf(row, x - 2 * u, t, rough)) / (4 * u);
          boat(ctx, x, heightOf(row, x, t, rough), 5 * u, slope * 0.8 + Math.sin(t * 0.7) * mix(0.03, 0.1, rough), p.boat, p.sail);
        }
      }
    },
  };
};

function blend(from: string, to: string, at: number): string {
  const part = (i: number) => Math.round(mix(parseInt(from.slice(i, i + 2), 16), parseInt(to.slice(i, i + 2), 16), at)).toString(16).padStart(2, "0");
  return `#${part(1)}${part(3)}${part(5)}`;
}

function boat(ctx: Ctx, x: number, y: number, size: number, tilt: number, hull: string, sail: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = hull;
  ctx.fillRect(-size * 0.03, -size * 1.75, size * 0.06, size * 1.6);
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.28);
  ctx.quadraticCurveTo(-size * 0.75, size * 0.3, 0, size * 0.3);
  ctx.quadraticCurveTo(size * 0.8, size * 0.3, size * 1.05, -size * 0.36);
  ctx.quadraticCurveTo(0, -size * 0.12, -size, -size * 0.28);
  ctx.fill();
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(size * 0.09, -size * 1.68);
  ctx.quadraticCurveTo(size * 0.85, -size * 0.95, size * 0.8, -size * 0.42);
  ctx.quadraticCurveTo(size * 0.4, -size * 0.34, size * 0.09, -size * 0.38);
  ctx.closePath();
  ctx.moveTo(-size * 0.09, -size * 1.5);
  ctx.quadraticCurveTo(-size * 0.5, -size * 0.8, -size * 0.6, -size * 0.42);
  ctx.lineTo(-size * 0.09, -size * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

