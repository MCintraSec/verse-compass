import { bird, clamp, cloud, crescent, disc, drawCloud, fade, glow, grass, land, many, mix, morningStar, randomFrom, rolling, type Scene, sky, starField, TAU, twinkle } from "./paint";

/** Before anyone writes: the sky at the visitor's own hour. */
export const lateNight: Scene = (stage) => {
  const { w, h, u } = stage;
  const stars = starField(4, stage, 230, 0.8);
  const random = randomFrom(9);
  const milky = many(26, (i) => ({ at: i / 25, off: (random() - 0.5) * 9 * u, r: (9 + random() * 11) * u }));
  const moon = { x: w * 0.84, y: h * (w < h ? 0.8 : 0.6), r: 3.6 * u };
  const far = rolling(12, stage, h * 0.86, 5 * u);
  const near = rolling(31, stage, h * 0.94, 3.5 * u);
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#040b18"], [0.5, "#0a1a33"], [0.82, "#1a3553"], [1, "#24486a"]]);
      for (const { at, off, r } of milky) glow(ctx, mix(-0.05, 0.85, at) * w, mix(0.78, -0.05, at) * h + off, r, "#8fa9d8", 0.055);
      glow(ctx, moon.x, moon.y, 22 * u, "#cfe0f5", 0.22);
      crescent(ctx, moon.x, moon.y, moon.r);
    },
    frame(ctx, t) {
      twinkle(ctx, stars, t, "#e8f0ff");
      // One shooting star now and then, never two alike.
      const turn = Math.floor(t / 11);
      const at = (t - turn * 11 - 4) / 1.1;
      if (at > 0 && at < 1) {
        const pick = randomFrom(turn + 77);
        const x = mix(0.25, 0.8, pick()) * w - at * 26 * u;
        const y = mix(0.48, 0.6, pick()) * h + at * 11 * u;
        const tail = ctx.createLinearGradient(x, y, x + 13 * u, y - 5.5 * u);
        tail.addColorStop(0, fade("#ffffff", Math.sin(at * Math.PI) * 0.9));
        tail.addColorStop(1, fade("#ffffff", 0));
        ctx.strokeStyle = tail;
        ctx.lineWidth = 0.22 * u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 13 * u, y - 5.5 * u);
        ctx.stroke();
      }
    },
    front(ctx) {
      land(ctx, stage, far, "#112843");
      land(ctx, stage, near, "#071425");
    },
  };
};

export const morning: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(3);
  const clouds = many(5, (i) => cloud(random, (i / 5) * w * 1.2, h * mix(0.6, 0.74, random()), (6 + random() * 5) * u, (0.35 + random() * 0.4) * u));
  const flock = many(6, (i) => ({ x: i * 4.2 * u, y: Math.abs(i - 2) * 1.5 * u + random() * u, phase: random() * TAU }));
  const p = dark
    ? { sky: [[0, "#091a2e"], [0.5, "#17395a"], [0.8, "#434a63"], [0.89, "#a97f77"]], sun: "#ffc79a", cloud: "#c89a90", hills: ["#4d5169", "#23405b", "#0a1a2a"], bird: "#0a1a2a" }
    : { sky: [[0, "#a9d2ea"], [0.42, "#d5e9f2"], [0.7, "#fdebd3"], [0.86, "#ffcf9f"]], sun: "#fff3cf", cloud: "#ffffff", hills: ["#c6b9bd", "#7f9db0", "#3f6b80"], bird: "#4a6478" };
  const sun = { x: w * 0.68, y: h * 0.83 };
  return {
    back(ctx) {
      sky(ctx, stage, p.sky as [number, string][]);
    },
    frame(ctx, t) {
      const y = sun.y - clamp(t / 40) * 3.5 * u;
      const breath = 1 + 0.03 * Math.sin(t * 0.5);
      glow(ctx, sun.x, y, 46 * u * breath, p.sun, dark ? 0.4 : 0.75);
      disc(ctx, sun.x, y, 4.4 * u, dark ? "#ffd9b4" : "#fffaf0");
      for (const one of clouds) drawCloud(ctx, stage, one, t, p.cloud, dark ? 0.16 : 0.42);
      const cross = ((t * 2.1 * u + w * 0.2) % (w + 60 * u)) - 40 * u;
      for (const { x, y: up, phase } of flock)
        bird(ctx, cross + x, h * 0.67 + up - cross * 0.03, 1.35 * u, Math.sin(t * 4.4 + phase), fade(p.bird, 0.7));
    },
    front(ctx) {
      land(ctx, stage, rolling(21, stage, h * 0.84, 4.5 * u), p.hills[0]!);
      land(ctx, stage, rolling(8, stage, h * 0.9, 4 * u), p.hills[1]!);
      land(ctx, stage, rolling(5, stage, h * 0.96, 3 * u), p.hills[2]!);
    },
  };
};

export const afternoon: Scene = (stage) => {
  const { w, h, u, dark } = stage;
  const random = randomFrom(14);
  const clouds = many(6, (i) => cloud(random, (i / 6) * w * 1.25, h * mix(0.58, 0.76, random()), (7 + random() * 8) * u, (0.5 + random() * 0.6) * u));
  const p = dark
    ? { sky: [[0, "#0b2136"], [0.6, "#1a3f59"], [0.88, "#41667a"]], cloud: "#8fb0bd", hills: ["#2f5a66", "#1d4350", "#0c2530"], grass: "#1b4146" }
    : { sky: [[0, "#8fc6e8"], [0.55, "#c5e3f1"], [0.88, "#eef6ee"]], cloud: "#ffffff", hills: ["#a9ccc6", "#79aea0", "#4b8a78"], grass: "#3d7a68" };
  const near = rolling(17, stage, h * 0.95, 3 * u);
  const blades = grass(6, stage, near, 4 * u);
  // Cloud shadows cross the hills, as they do on a windy afternoon.
  const shadows = many(3, (i) => ({ x: (i / 3) * w * 1.3, r: (16 + random() * 10) * u }));
  return {
    back(ctx) {
      sky(ctx, stage, p.sky as [number, string][]);
      glow(ctx, w * 0.12, h * 0.02, 60 * u, "#fff6d8", dark ? 0.08 : 0.6);
    },
    frame(ctx, t) {
      for (const one of clouds) drawCloud(ctx, stage, one, t, p.cloud, dark ? 0.2 : 0.6);
    },
    front(ctx) {
      land(ctx, stage, rolling(2, stage, h * 0.84, 5 * u), p.hills[0]!);
      land(ctx, stage, rolling(28, stage, h * 0.9, 4 * u), p.hills[1]!);
      land(ctx, stage, near, p.hills[2]!);
    },
    top(ctx, t) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, h * 0.89, w, h);
      ctx.clip();
      for (const { x, r } of shadows) glow(ctx, ((x + t * 1.1 * u) % (w + r * 2)) - r, h * 0.95, r, "#0c2530", 0.22, 0.3);
      ctx.restore();
      blades(ctx, t, p.grass);
    },
  };
};

export const evening: Scene = (stage) => {
  const { w, h, u } = stage;
  const stars = starField(40, stage, 80, 0.62);
  const random = randomFrom(51);
  const clouds = many(5, (i) => cloud(random, (i / 5) * w * 1.2, h * mix(0.74, 0.82, random()), (8 + random() * 7) * u, 0.25 * u));
  const flock = many(4, (i) => ({ x: i * 4.6 * u, y: Math.abs(i - 1) * 1.7 * u, phase: random() * TAU }));
  return {
    back(ctx) {
      sky(ctx, stage, [[0, "#081a2c"], [0.42, "#12395a"], [0.67, "#2f5876"], [0.81, "#c98f7c"], [0.88, "#f3b48c"]]);
      glow(ctx, w * 0.62, h * 0.88, 42 * u, "#ffd9b0", 0.75, 0.5);
    },
    frame(ctx, t) {
      twinkle(ctx, stars, t, "#f4f7ff", 0.35 + 0.5 * clamp(t / 12));
      const shine = 1.9 * u * (1 + 0.12 * Math.sin(t * 1.1));
      const starAt = h * (w < h ? 0.775 : 0.6);
      glow(ctx, w * 0.17, starAt, 7 * u, "#ffffff", 0.3 + 0.08 * Math.sin(t * 1.1));
      morningStar(ctx, w * 0.17, starAt, shine, "#fffaf0");
      for (const one of clouds) drawCloud(ctx, stage, one, t, "#e79c86", 0.17);
      const cross = w + 20 * u - ((t * 1.7 * u + w * 0.3) % (w + 60 * u));
      for (const { x, y, phase } of flock) bird(ctx, cross + x, h * 0.72 + y, 1.4 * u, Math.sin(t * 3.6 + phase), fade("#12263a", 0.75));
    },
    front(ctx) {
      land(ctx, stage, rolling(19, stage, h * 0.84, 5 * u), "#94737c");
      land(ctx, stage, rolling(33, stage, h * 0.9, 4 * u), "#2a4c68");
      land(ctx, stage, rolling(6, stage, h * 0.96, 3 * u), "#0a1a2a");
    },
  };
};
