import { clamp, cloud, type Ctx, disc, drawCloud, ease, fade, glow, grass, land, many, mix, NOTE_HALF, randomFrom, rolling, type Scene, sky, starField, TAU, twinkle } from "./paint";

/** "He will come to us like the rain" (Hosea 6:3): a soft rain, and light growing behind it. */
export const comfort: Scene = (stage) => {
  const { w, h, u } = stage;
  const random = randomFrom(29);
  const clouds = many(6, (i) => cloud(random, (i / 6) * w * 1.2, h * mix(0.6, 0.72, random()), (10 + random() * 9) * u, (0.3 + random() * 0.3) * u));
  const drops = many(Math.round(120 * clamp(w / h, 0.6, 1.6)), () => {
    const near = random();
    return { x: random(), y: random(), near, long: (1.6 + near * 3) * u, fall: (24 + near * 26) * u };
  });
  const splashes = many(16, () => ({ x: random(), y: random(), phase: random() * 3, every: 2.2 + random() * 1.6 }));
  const pool = h * 0.9;
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#1b2338"], [0.42, "#333d5a"], [0.7, "#626783"], [0.86, "#a08a96"]]);
    },
    frame(ctx, t) {
      const warm = ease(clamp(t / 20));
      glow(ctx, w * 0.5, h * 0.84, 58 * u, "#f6c4a0", mix(0.25, 0.75, warm), 0.5);
      for (const one of clouds) drawCloud(ctx, stage, one, t, "#2a3350", mix(0.5, 0.3, warm));
    },
    front(ctx) {
      land(ctx, stage, rolling(24, stage, h * 0.8, 4.5 * u), "#5d6280", "#8a7f90");
      land(ctx, stage, rolling(38, stage, h * 0.855, 3 * u), "#3d4563", "#5d5f7c");
      const water = ctx.createLinearGradient(0, pool, 0, h);
      water.addColorStop(0, "#8c7f92");
      water.addColorStop(1, "#262f4a");
      ctx.fillStyle = water;
      ctx.fillRect(0, pool, w, h - pool);
    },
    top(ctx, t) {
      const warm = ease(clamp(t / 20));
      glow(ctx, w * 0.5, pool + u, 34 * u, "#f6c4a0", warm * 0.5, 0.18);
      for (const { x, y, phase, every } of splashes) {
        const age = ((t + phase) % every) / every;
        ctx.strokeStyle = fade("#e6e9f5", (1 - age) * 0.55);
        ctx.lineWidth = 0.14 * u;
        ctx.beginPath();
        const deep = 0.12 + y * 0.8;
        ctx.ellipse(x * w, mix(pool, h, deep), age * (2 + deep * 5) * u, age * (0.4 + deep * 1.1) * u, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.lineCap = "round";
      for (const { x, y, near, long, fall } of drops) {
        const down = ((y * h * 1.2 + t * fall) % (h * 1.2)) - h * 0.1;
        const across = ((x * w * 1.1 - down * 0.06 + w * 1.1) % (w * 1.1)) - w * 0.02;
        ctx.strokeStyle = fade("#d7def0", mix(0.1, 0.34, near) * mix(1, 0.7, warm));
        ctx.lineWidth = mix(0.08, 0.17, near) * u;
        ctx.beginPath();
        ctx.moveTo(across, down);
        ctx.lineTo(across - long * 0.06, down + long);
        ctx.stroke();
      }
    },
  };
};

/** "In peace I will both lay myself down and sleep" (Psalm 4:8). */
export const rest: Scene = (stage) => {
  const { w, h, u } = stage;
  const random = randomFrom(47);
  const stars = starField(22, stage, 120, 0.66);
  const near = rolling(26, stage, h * 0.92, 3 * u);
  const tree = { x: w / 2 + Math.min(w * 0.3, 52 * u), tall: 24 * u };
  const blades = grass(33, stage, near, 5.5 * u);
  const flies = many(26, () => ({ x: random() * w, y: h * mix(0.7, 0.97, random()), reach: (3 + random() * 6) * u, phase: random() * TAU, speed: 0.12 + random() * 0.16, blink: 0.7 + random() * 0.8 }));
  const leaves = many(34, () => {
    const angle = random() * TAU;
    const out = Math.sqrt(random());
    return { x: Math.cos(angle) * out * 11 * u, y: Math.sin(angle) * out * 6.4 * u, r: (2.4 + random() * 2.2) * u };
  });
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#071c22"], [0.45, "#0f343a"], [0.75, "#2a5f5c"], [0.92, "#5f8f7e"]]);
      // It rises from behind the hills, below the verse and, where there is room, beside the note.
      const moon = { x: w < h ? tree.x - 17 * u : w / 2 + Math.max(39 * u, NOTE_HALF + 8 * u), y: h * 0.81 };
      glow(ctx, moon.x, moon.y, 44 * u, "#e7efc9", 0.5);
      disc(ctx, moon.x, moon.y, 6.4 * u, "#f7f3d6");
      for (const [x, y, r] of [[-2, -1.6, 1.3], [1.8, 1, 1.7], [0.6, -3.4, 0.7], [-1.4, 2.8, 0.9]] as const) disc(ctx, moon.x + x * u, moon.y + y * u, r * u, "#ebe5bf");
    },
    frame(ctx, t) {
      twinkle(ctx, stars, t, "#eafff4", 0.85);
    },
    front(ctx) {
      land(ctx, stage, rolling(42, stage, h * 0.84, 4 * u), "#23504f", "#3a6c64");
      land(ctx, stage, rolling(7, stage, h * 0.885, 3 * u), "#143a3c");
      land(ctx, stage, near, "#08201f");
    },
    top(ctx, t) {
      const foot = near(tree.x) + u;
      const breath = Math.sin(t * 0.5) * 0.012;
      ctx.save();
      ctx.translate(tree.x, foot);
      ctx.rotate(breath);
      ctx.fillStyle = "#08201f";
      ctx.beginPath();
      ctx.moveTo(-1.5 * u, 0.5 * u);
      ctx.quadraticCurveTo(-0.5 * u, -tree.tall * 0.3, -0.9 * u, -tree.tall * 0.72);
      ctx.lineTo(0.8 * u, -tree.tall * 0.72);
      ctx.quadraticCurveTo(0.5 * u, -tree.tall * 0.3, 1.8 * u, 0.5 * u);
      ctx.fill();
      ctx.beginPath();
      for (const { x, y, r } of leaves) {
        const stir = Math.sin(t * 0.8 + x / u) * 0.18 * u;
        ctx.moveTo(x + stir + r, y - tree.tall * 0.82);
        ctx.arc(x + stir, y - tree.tall * 0.82, r, 0, TAU);
      }
      ctx.fill();
      ctx.restore();
      blades(ctx, t, "#0a2a27");
      for (const { x, y, reach, phase, speed, blink } of flies) {
        const lit = Math.pow(Math.max(0, Math.sin(t * blink + phase)), 1.5);
        const fx = x + Math.cos(t * speed * 2 + phase) * reach;
        const fy = y + Math.sin(t * speed * 3.1 + phase * 2) * reach * 0.5;
        glow(ctx, fx, fy, 2.2 * u, "#e6f59a", lit * 0.75);
        disc(ctx, fx, fy, 0.22 * u, fade("#fbffd2", lit));
      }
    },
  };
};

interface House {
  x: number;
  y: number;
  size: number;
  roof: number;
  windows: { x: number; y: number }[];
  lights: number;
  smoke: boolean;
}

/** "God sets the lonely in families" (Psalm 68:6): the windows of a village light up one by one. */
export const company: Scene = (stage) => {
  const { w, h, u } = stage;
  const random = randomFrom(65);
  const stars = starField(70, stage, 130, 0.68);
  const slopes = [rolling(30, stage, h * 0.86, 3 * u), rolling(52, stage, h * 0.94, 2.6 * u)];
  const rowOf = (row: number, step: number, size: number): House[] =>
    many(Math.ceil(w / (step * u)) + 1, (i) => {
      const x = (i + (random() - 0.5) * 0.5) * step * u;
      const own = size * (0.85 + random() * 0.35) * u;
      return {
        x,
        y: slopes[row]!(x) + 0.8 * u,
        size: own,
        roof: 0.55 + random() * 0.25,
        windows: random() > 0.45 ? [{ x: -0.42, y: 0.5 }, { x: 0.22, y: 0.5 }] : [{ x: -0.1, y: 0.52 }],
        lights: 0.6 + random() * 13,
        smoke: row === 1 && random() > 0.5,
      };
    });
  const rows = [rowOf(0, 9, 3), rowOf(1, 15, 5.4)];
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#12132c"], [0.45, "#25264d"], [0.75, "#4b4270"], [0.9, "#7d5a78"]]);
      glow(ctx, w * 0.5, h * 0.92, 60 * u, "#e59a7c", 0.35, 0.4);
    },
    frame(ctx, t) {
      twinkle(ctx, stars, t, "#f1ecff", 0.9);
    },
    front(ctx) {
      land(ctx, stage, rolling(18, stage, h * 0.79, 4 * u), "#3b3562");
      land(ctx, stage, slopes[0]!, "#272548");
      for (const house of rows[0]!) walls(ctx, house, "#1c1b38", "#15142c");
    },
    top(ctx, t) {
      for (const house of rows[0]!) windows(ctx, house, t);
      land(ctx, stage, slopes[1]!, "#131229");
      for (const house of rows[1]!) {
        if (house.smoke) smoke(ctx, house, t, u);
        walls(ctx, house, "#0f0e22", "#0a0918");
        windows(ctx, house, t);
      }
    },
  };
};

function walls(ctx: Ctx, { x, y, size, roof }: House, wall: string, top: string) {
  ctx.fillStyle = wall;
  ctx.fillRect(x - size * 0.75, y - size, size * 1.5, size * 1.4);
  ctx.fillStyle = top;
  ctx.fillRect(x + size * 0.3, y - size * (1.05 + roof), size * 0.2, size * roof);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.92, y - size * 0.96);
  ctx.lineTo(x, y - size * (1 + roof));
  ctx.lineTo(x + size * 0.92, y - size * 0.96);
  ctx.closePath();
  ctx.fill();
}

function windows(ctx: Ctx, { x, y, size, windows: panes, lights }: House, t: number) {
  const lit = ease(clamp((t - lights) / 1.4));
  if (lit === 0) return;
  const flicker = lit * (0.93 + 0.07 * Math.sin(t * 2.1 + lights * 9));
  for (const pane of panes) {
    const px = x + pane.x * size;
    const py = y - size + pane.y * size * 0.7;
    glow(ctx, px + size * 0.12, py + size * 0.15, size * 1.5, "#ffb45e", flicker * 0.5);
    ctx.fillStyle = fade("#ffd894", flicker);
    ctx.fillRect(px, py, size * 0.25, size * 0.32);
  }
}

function smoke(ctx: Ctx, { x, y, size, roof, lights }: House, t: number, u: number) {
  const started = clamp((t - lights - 1) / 4);
  for (let i = 0; i < 7; i++) {
    const age = (t * 0.09 + i / 7) % 1;
    const drift = Math.sin(age * 5 + t * 0.2 + lights) * 1.4 * u * age + age * 4 * u;
    glow(ctx, x + size * 0.4 + drift, y - size * (1.1 + roof) - age * 13 * u, (0.8 + age * 3) * u, "#b9aed3", started * Math.sin(age * Math.PI) * 0.36);
  }
}

/** "Your word is a lamp to my feet, and a light for my path" (Psalm 119:105): lamps light up ahead. */
export const guidance: Scene = (stage) => {
  const { w, h, u } = stage;
  const stars = starField(90, stage, 110, 0.62);
  const start = h * 0.725;
  const middle = (deep: number) => w * 0.5 + Math.sin(deep * 5.6 + 0.4) * mix(2, 34, deep) * u * (1 - deep * 0.35);
  const half = (deep: number) => mix(0.35, 11, Math.pow(deep, 1.6)) * u;
  const yOf = (deep: number) => start + deep * (h - start) * 1.04;
  const lamps = many(9, (i) => {
    const deep = Math.pow(1 - i / 9, 1.55) * 0.88 + 0.02;
    const side = i % 2 ? 1 : -1;
    return { x: middle(deep) + side * (half(deep) + mix(0.5, 3, deep) * u), y: yOf(deep), tall: mix(1.3, 12, deep) * u, deep, side, lights: 0.5 + i * 1.15 };
  }).reverse();
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#0d1430"], [0.45, "#1d2a55"], [0.64, "#4a4a7c"], [0.74, "#a07488"]]);
    },
    frame(ctx, t) {
      const ahead = ease(clamp((t - 6) / 10));
      glow(ctx, middle(0), start, 40 * u, "#ffce93", mix(0.25, 0.85, ahead), 0.6);
      twinkle(ctx, stars, t, "#eef1ff", 0.85);
    },
    front(ctx) {
      land(ctx, stage, rolling(63, stage, start - 1.5 * u, 3.5 * u), "#4d4a74");
      land(ctx, stage, () => start + 0.4 * u, "#2a2f58", "#111735");
      ctx.beginPath();
      for (let deep = 0; deep <= 1; deep += 0.02) ctx.lineTo(middle(deep) - half(deep), yOf(deep));
      for (let deep = 1; deep >= 0; deep -= 0.02) ctx.lineTo(middle(deep) + half(deep), yOf(deep));
      ctx.closePath();
      const road = ctx.createLinearGradient(0, start, 0, h);
      road.addColorStop(0, "#9a7f8f");
      road.addColorStop(1, "#3b3d66");
      ctx.fillStyle = road;
      ctx.fill();
    },
    top(ctx, t) {
      for (const { x, y, tall, deep, side, lights } of lamps) {
        const lit = ease(clamp((t - lights) / 1.6)) * (0.94 + 0.06 * Math.sin(t * 1.9 + lights * 4));
        glow(ctx, x - side * tall * 0.5, y, tall * 1.7, "#ffb765", lit * 0.55, 0.28);
        ctx.strokeStyle = "#0a0e22";
        ctx.lineWidth = Math.max(1, tall * 0.045);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - tall);
        ctx.quadraticCurveTo(x, y - tall * 1.12, x - side * tall * 0.2, y - tall * 1.1);
        ctx.stroke();
        const lx = x - side * tall * 0.22;
        const swing = Math.sin(t * 0.9 + lights) * tall * 0.012;
        const ly = y - tall * 0.95;
        glow(ctx, lx + swing, ly, tall * 0.95, "#ffbf70", lit * 0.8);
        ctx.fillStyle = lit > 0.02 ? fade("#ffe6ad", 0.25 + lit * 0.75) : "#1d2347";
        ctx.fillRect(lx + swing - tall * 0.05, ly - tall * 0.08, tall * 0.1, tall * 0.16);
        ctx.fillStyle = "#0a0e22";
        ctx.fillRect(lx + swing - tall * 0.075, ly - tall * 0.12, tall * 0.15, tall * 0.045);
        if (deep > 0.3) ctx.fillRect(lx + swing - tall * 0.065, ly + tall * 0.07, tall * 0.13, tall * 0.03);
      }
    },
  };
};
