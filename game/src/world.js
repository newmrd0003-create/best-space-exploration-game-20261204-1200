// The Vireo system: starfield, nebulae, asteroids and the state of every
// place worth reaching. Generated once per run from a seed.

import { WORLD, PLANETS, STATION, ANOMALIES, ASTEROID_COUNT } from './config.js';
import { makeRng } from './rng.js';

export function createWorld(seed) {
  const rng = makeRng(seed);

  // Three parallax star layers, each star a point with a size and a twinkle phase.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD.w,
        y: rng() * WORLD.h,
        r: 0.5 + rng() * (layer === 2 ? 1.6 : 1.0),
        layer,
        phase: rng() * Math.PI * 2,
        warm: rng() < 0.22,
      });
    }
  }

  // Soft nebula blobs, placed away from the home station so the start is clean.
  const nebulae = [];
  const nebColors = ['74, 60, 140', '28, 90, 120', '120, 50, 90', '40, 90, 70'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: 300 + rng() * (WORLD.w - 600),
      y: 300 + rng() * (WORLD.h - 600),
      r: 320 + rng() * 420,
      color: nebColors[i % nebColors.length],
      alpha: 0.05 + rng() * 0.05,
    });
  }

  // Asteroid belt: a loose ring around the star, plus scattered rocks.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 650 + rng() * 600;
    const verts = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let v = 0; v < n; v++) verts.push(0.72 + rng() * 0.5);
    asteroids.push({
      x: 2100 + Math.cos(angle) * dist + (rng() - 0.5) * 260,
      y: 1500 + Math.sin(angle) * dist * 0.72 + (rng() - 0.5) * 260,
      r: 13 + rng() * 22,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 0.35,
      vx: (rng() - 0.5) * 4,
      vy: (rng() - 0.5) * 4,
      verts,
      shade: 0.55 + rng() * 0.3,
    });
  }

  const planets = PLANETS.map((p) => ({
    ...p,
    scanned: false,
    surveyed: false,
    scanProgress: 0,
    collectProgress: 0,
    // Pre-seeded surface detail so each world reads as a place.
    spots: Array.from({ length: 9 }, () => ({
      a: rng() * Math.PI * 2,
      d: rng() * 0.72,
      r: 0.06 + rng() * 0.13,
      light: rng() < 0.5,
    })),
    hasRing: p.id === 'vesska' || p.id === 'ondelle',
    ringTilt: p.id === 'vesska' ? -0.42 : 0.36,
  }));

  const anomalies = ANOMALIES.map((a) => ({
    ...a,
    found: false,
    x0: a.x,
    y0: a.y,
  }));

  return {
    seed,
    stars,
    nebulae,
    asteroids,
    planets,
    station: { ...STATION },
    anomalies,
    time: 0,
  };
}

// Advance drifting bodies (asteroids, the comet) by dt seconds.
export function updateWorld(world, dt) {
  world.time += dt;
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    if (a.x < 60) a.x = WORLD.w - 60;
    if (a.x > WORLD.w - 60) a.x = 60;
    if (a.y < 60) a.y = WORLD.h - 60;
    if (a.y > WORLD.h - 60) a.y = 60;
  }
  for (const a of world.anomalies) {
    if (a.drift) {
      a.x += a.drift.vx * dt;
      a.y += a.drift.vy * dt;
      if (a.x < 300 || a.x > WORLD.w - 300) a.drift.vx *= -1;
      if (a.y < 300 || a.y > WORLD.h - 300) a.drift.vy *= -1;
    }
  }
}

export function planetById(world, id) {
  return world.planets.find((p) => p.id === id);
}
