// Islamillion background: a crisp pixel-art desert at sunset, painted with flat colours.
// Uses only ctx.fillStyle + ctx.fillRect so it can also be rendered headless (see preview.mjs).
// Loaded by index.html as a classic script; exposes paintDesert / paintSky / DESERT.
(function (root) {
  "use strict";
  const DESERT = { W: 320, H: 180, HORIZON: 112, ROAD_END: { x: 206, y: 112 } };

  function rng(seed) {
    return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  const SKY = ["#140c2e", "#1b0f3c", "#241249", "#311557", "#431966", "#5a1d72", "#742279", "#902a7c", "#ad3479", "#c84271", "#de5466", "#ee6c5a", "#f78a52", "#fcaa55"];

  /** Static sky: dithered bands, stars, striped sun. */
  function paintSky(ctx) {
    const { W, HORIZON } = DESERT;
    const bh = Math.ceil((HORIZON - 14) / SKY.length);
    SKY.forEach((c, i) => px(ctx, c, 0, i * bh, W, bh));
    px(ctx, SKY[SKY.length - 1], 0, SKY.length * bh, W, HORIZON - SKY.length * bh);
    // checker dither on each band edge
    for (let i = 1; i < SKY.length; i++) {
      const y = i * bh;
      for (let x = 0; x < W; x += 2) { px(ctx, SKY[i], x + (i % 2), y - 1); px(ctx, SKY[i - 1], x + ((i + 1) % 2), y); }
    }
    // sun: retro stripes, sitting behind the mountains
    const sx = 78, sy = 64, r = 24;
    const SUN = ["#fff3a6", "#ffe27a", "#ffcf5a", "#ffb547", "#ff9a3d"];
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      const band = Math.min(SUN.length - 1, Math.floor((y + r) / (2 * r) * SUN.length));
      const gap = y > -12 && ((y + 60) % 5 < Math.min(3, 1 + Math.floor((y + 12) / 9)));
      if (!gap) px(ctx, SUN[band], sx - half, sy + y, half * 2 + 1, 1);
    }
  }

  /** Twinkling stars + drifting clouds, drawn each frame over the static sky. */
  const starRand = rng(11), STARS = [];
  for (let i = 0; i < 70; i++) STARS.push({ x: starRand() * DESERT.W | 0, y: starRand() * 46 | 0, p: starRand() * 6.28, big: starRand() < 0.1 });
  const CLOUDS = [
    { x: 28, y: 14, w: 26, s: 0.05 }, { x: 150, y: 24, w: 20, s: 0.035 }, { x: 250, y: 10, w: 30, s: 0.06 }, { x: 205, y: 44, w: 16, s: 0.03 }
  ];
  function paintSkyLife(ctx, t) {
    for (const s of STARS) {
      const tw = (Math.sin(t / 650 + s.p) + 1) / 2;
      const c = tw > 0.65 ? "#fff6dc" : tw > 0.3 ? "#c7b8ec" : null;
      if (!c) continue;
      px(ctx, c, s.x, s.y);
      if (s.big && tw > 0.75) { px(ctx, c, s.x - 1, s.y); px(ctx, c, s.x + 1, s.y); px(ctx, c, s.x, s.y - 1); px(ctx, c, s.x, s.y + 1); }
    }
    for (const c of CLOUDS) {
      const x = Math.round(((c.x + t / 1000 * c.s * 60) % (DESERT.W + 60)) - 30), y = c.y, w = c.w;
      px(ctx, "#7fe3f2", x + 4, y, w - 8, 2);
      px(ctx, "#7fe3f2", x, y + 2, w, 3);
      px(ctx, "#43b4d6", x + 2, y + 5, w - 4, 1);
    }
  }

  /** Static land: mountains, mesas, sand, winding road, scrub, palms. */
  function paintLand(ctx) {
    const { W, H, HORIZON } = DESERT;
    const r = rng(7);
    // two mountain ridges with lit left faces
    const ridge = (base, minH, maxH, step, col, lit, seed) => {
      const rr = rng(seed), pts = [];
      for (let x = -20; x <= W + 20; x += step + (rr() * step | 0)) pts.push({ x, y: base - (minH + rr() * (maxH - minH)) });
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], peakLeft = a.y < b.y;
        for (let x = a.x; x < b.x; x++) {
          const y = Math.round(a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x));
          px(ctx, col, x, y, 1, base - y + 1);
          // light catches faces that slope down to the right (sun is on the left)
          if (peakLeft) px(ctx, lit, x, y, 1, Math.max(1, Math.round((base - y) * 0.45)));
          else px(ctx, lit, x, y, 1, 1);
        }
      }
    };
    ridge(HORIZON - 4, 14, 44, 11, "#5b2a86", "#7a3ab0", 3);
    ridge(HORIZON, 6, 26, 9, "#3d1c66", "#56288a", 5);

    // sand, banded darker toward the horizon
    const SAND = ["#b9773f", "#c98747", "#d69650", "#e0a45a", "#e8b064"];
    const sandH = H - HORIZON;
    for (let y = HORIZON; y < H; y++) {
      const band = Math.min(SAND.length - 1, Math.floor(Math.pow((y - HORIZON) / sandH, 0.7) * SAND.length));
      px(ctx, SAND[band], 0, y, W, 1);
    }
    // mesas: layered red rock on the right and a small one on the left
    const mesa = (x0, x1, top, bottom, step) => {
      for (let layer = 0; top + layer * step < bottom; layer++) {
        const y = top + layer * step, inset = layer * 6;
        const xa = x0 - inset, xb = x1 + inset;
        px(ctx, "#8f3a2c", xa, y, xb - xa, step);
        px(ctx, "#b8533a", xa, y, xb - xa, 1);              // lit top edge
        px(ctx, "#6a2a22", xa, y + step - 1, xb - xa, 1);   // shadow line
        px(ctx, "#6a2a22", xb - 3, y, 3, step);             // shaded right side
      }
    };
    mesa(232, 300, HORIZON - 6, HORIZON + 22, 5);
    mesa(254, 330, HORIZON + 14, HORIZON + 34, 5);
    mesa(-10, 34, HORIZON - 2, HORIZON + 10, 4);

    // speckles in the sand
    for (let i = 0; i < 260; i++) {
      const y = HORIZON + 4 + (r() * (H - HORIZON - 4) | 0), x = r() * W | 0;
      px(ctx, r() < 0.5 ? "#a86a36" : "#f0bd75", x, y, r() < 0.3 ? 2 : 1, 1);
    }

    // winding road (cubic bezier from the bottom to the horizon)
    const P = [{ x: 132, y: H + 6 }, { x: 20, y: 150 }, { x: 262, y: 128 }, DESERT.ROAD_END];
    const bez = (t, k) => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k];
    const rowX = {};
    for (let i = 0; i <= 2000; i++) { const t = i / 2000, y = Math.round(bez(t, "y")); if (rowX[y] === undefined) rowX[y] = bez(t, "x"); }
    for (let y = DESERT.ROAD_END.y; y < H; y++) {
      if (rowX[y] === undefined) continue;
      const depth = (y - HORIZON) / (H - HORIZON), half = Math.round(1 + depth * 22);
      const cx = Math.round(rowX[y]);
      px(ctx, "#a98f6c", cx - half - 1, y, half * 2 + 3, 1);   // edge
      px(ctx, "#e6d6b2", cx - half, y, half * 2 + 1, 1);       // surface
      if (depth > 0.25 && y % 6 < 3) px(ctx, "#fff1cf", cx, y, 1, 1); // centre dashes
    }

    // scrub bushes and rocks
    const bush = (x, y, s) => { px(ctx, "#2f7a3e", x, y, 3 * s, 2 * s); px(ctx, "#4fae58", x + s, y - s, s * 2, s); px(ctx, "#1f5a2c", x, y + 2 * s - 1, 3 * s, 1); };
    [[40, 132, 1], [96, 124, 1], [22, 160, 2], [208, 150, 2], [300, 168, 2], [168, 132, 1], [280, 140, 1], [72, 170, 2], [190, 122, 1]].forEach(b => bush(...b));
    const rock = (x, y) => { px(ctx, "#7b5a48", x, y, 5, 3); px(ctx, "#a07a62", x + 1, y, 3, 1); };
    [[120, 128], [252, 160], [60, 146], [150, 172]].forEach(p => rock(...p));

    // date palms (two near the road, one far)
    const palm = (x, y, s) => {
      for (let i = 0; i < 10 * s; i++) px(ctx, i % 3 ? "#7a4b26" : "#5e3818", x + Math.round(i / (5 * s)), y - i, s, 1);
      const top = { x: x + 2, y: y - 10 * s };
      const fronds = [[-6, 2], [-4, -2], [0, -3], [4, -2], [6, 2], [-5, 4], [5, 4]];
      fronds.forEach(([dx, dy]) => {
        const n = 6 * s;
        for (let i = 0; i <= n; i++) px(ctx, i > n * 0.6 ? "#1f7a46" : "#2fa35c", top.x + Math.round(dx * s * i / n), top.y + Math.round(dy * s * i / n + (i * i) / (n * 3)), s, s);
      });
      px(ctx, "#8a4b1e", top.x - s, top.y + s, s * 2, s);   // dates
    };
    palm(18, 170, 2);
    palm(286, 156, 2);
    palm(118, 118, 1);
  }

  /** Paint the static scene (call once into an offscreen canvas). */
  function paintDesert(ctx) { paintSky(ctx); paintLand(ctx); }

  root.DESERT = DESERT;
  root.paintDesert = paintDesert;
  root.paintSkyLife = paintSkyLife;
})(typeof window !== "undefined" ? window : globalThis);
