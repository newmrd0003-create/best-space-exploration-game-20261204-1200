// Ship physics and interactions: thrust with inertia, the star's gravity,
// asteroid impacts, scanning, sample collection and docking at Haven Ring.
// Returns an array of events for the game to score, log and sound.

import { WORLD, SHIP, STAR, SCAN_SECONDS, COLLECT_SECONDS, SCAN_RANGE, DOCK_RADIUS } from './config.js';

const STAR_G = 4000000;
const STAR_FALLOFF = 1300;

export function createShip() {
  return {
    x: 700, y: 700, vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuel, hull: SHIP.hull,
    thrusting: false,
    scanTarget: null,
    collectTarget: null,
    docked: false,
    dockCooldownUntil: 0,
    invulnerableUntil: 0,
    fuelEmptyAnnounced: false,
    cargo: [], // samples carried, banked at the station
  };
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// The nearest unscanned planet (or unfound anomaly) close to a clicked point.
export function pickScanTarget(world, wx, wy) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = dist(wx, wy, p.x, p.y);
    if (d < p.radius + 70 && d < bestD) { best = p; bestD = d; }
  }
  for (const a of world.anomalies) {
    if (a.found) continue;
    const d = dist(wx, wy, a.x, a.y);
    if (d < a.radius + 70 && d < bestD) { best = a; bestD = d; }
  }
  return best;
}

export function updateShip(ship, input, world, dt, now) {
  const events = [];
  const tv = input.thrustVector();

  // --- thrust (fuel is the cost of moving). Thrusting while docked undocks:
  // without this the ship spawns inside the dock radius and can never leave.
  ship.thrusting = false;
  if (tv.active && ship.fuel > 0) {
    if (ship.docked) {
      ship.docked = false;
      ship.dockCooldownUntil = now + 1.5;
    }
    ship.vx += tv.x * SHIP.accel * dt;
    ship.vy += tv.y * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(tv.y, tv.x);
    if (ship.fuel <= 0 && !ship.fuelEmptyAnnounced) {
      ship.fuelEmptyAnnounced = true;
      events.push({ type: 'fuelEmpty' });
    }
  }

  // --- the star pulls; drag bleeds speed; Space brakes hard ---
  const dx = STAR.x - ship.x;
  const dy = STAR.y - ship.y;
  const dStar = Math.hypot(dx, dy);
  if (dStar < STAR_FALLOFF && dStar > STAR.radius) {
    const pull = STAR_G / (dStar * dStar);
    ship.vx += (dx / dStar) * pull * dt;
    ship.vy += (dy / dStar) * pull * dt;
  }
  const damp = Math.exp(-SHIP.drag * dt) * (input.keys.has('brake') ? Math.exp(-SHIP.brake * dt) : 1);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  if (speed > 12) ship.angle = Math.atan2(ship.vy, ship.vx);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // --- world edge: soft bounce ---
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.w - 40) { ship.x = WORLD.w - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.h - 40) { ship.y = WORLD.h - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // --- the star itself is lethal up close ---
  if (dStar < STAR.radius + 26) {
    const push = (STAR.radius + 26 - dStar);
    ship.x -= (dx / dStar) * push;
    ship.y -= (dy / dStar) * push;
    ship.vx = (-dx / dStar) * 120;
    ship.vy = (-dy / dStar) * 120;
    if (now > ship.invulnerableUntil) {
      ship.invulnerableUntil = now + 0.9;
      ship.hull = Math.max(0, ship.hull - 15);
      events.push({ type: 'damage', amount: 15, what: 'solar flare', x: ship.x, y: ship.y });
    }
  }

  // --- asteroids: a hit costs hull and knocks the ship. The collision
  // radius is 0.8x the drawn rock: the rocks are lumpy, their edges forgive.
  for (const a of world.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.r * 0.8 + SHIP.radius) {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + nx * (a.r * 0.8 + SHIP.radius + 1);
      ship.y = a.y + ny * (a.r * 0.8 + SHIP.radius + 1);
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.7 * vn * nx;
        ship.vy -= 1.7 * vn * ny;
      }
      if (now > ship.invulnerableUntil) {
        ship.invulnerableUntil = now + 1.2;
        const dmg = Math.min(10, 4 + Math.abs(vn) / 50);
        ship.hull = Math.max(0, ship.hull - dmg);
        events.push({ type: 'damage', amount: Math.round(dmg), what: 'asteroid', x: ship.x, y: ship.y });
      }
    }
  }

  // --- scanning: hold a lock on the target, slow and in range ---
  if (ship.scanTarget) {
    const t = ship.scanTarget;
    const d = dist(ship.x, ship.y, t.x, t.y);
    const inRange = d < SCAN_RANGE && speed < 260;
    if (inRange) {
      t.scanProgress = Math.min(1, (t.scanProgress || 0) + dt / SCAN_SECONDS);
      if (t.scanProgress >= 1) {
        if (t.sample) {
          t.scanned = true;
          events.push({ type: 'scanComplete', target: t });
        } else {
          t.found = true;
          events.push({ type: 'anomaly', target: t });
        }
        ship.scanTarget = null;
      }
    } else {
      t.scanProgress = Math.max(0, (t.scanProgress || 0) - dt * 0.8);
      if (d > SCAN_RANGE * 1.4) ship.scanTarget = null;
    }
  }

  // --- collecting: slow and close inside a scanned world's survey ring ---
  let collecting = null;
  for (const p of world.planets) {
    if (!p.scanned || p.surveyed) continue;
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < p.radius + 46 && speed < 70) { collecting = p; break; }
  }
  ship.collectTarget = collecting;
  if (collecting) {
    collecting.collectProgress = Math.min(1, collecting.collectProgress + dt / COLLECT_SECONDS);
    if (collecting.collectProgress >= 1) {
      collecting.surveyed = true;
      ship.cargo.push(collecting);
      events.push({ type: 'collected', target: collecting });
    }
  } else {
    for (const p of world.planets) {
      if (p.collectProgress > 0 && !p.surveyed) p.collectProgress = Math.max(0, p.collectProgress - dt * 0.5);
    }
  }

  // --- anomalies found by a slow pass, no scan needed ---
  for (const a of world.anomalies) {
    if (a.found) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.radius + 40 && speed < 90) {
      a.found = true;
      events.push({ type: 'anomaly', target: a });
    }
  }

  // --- docking at Haven Ring: bank samples, refuel, repair ---
  const st = world.station;
  const dStation = dist(ship.x, ship.y, st.x, st.y);
  const slow = speed < 70;
  if (dStation < DOCK_RADIUS && slow && !ship.docked && now > ship.dockCooldownUntil) {
    ship.docked = true;
    let banked = 0;
    for (const p of ship.cargo) banked += p.value;
    ship.cargo = [];
    events.push({ type: 'docked', banked });
  }
  if (ship.docked) {
    if (dStation > DOCK_RADIUS + 40 || speed > 90) {
      ship.docked = false;
    } else {
      ship.fuel = Math.min(100, ship.fuel + 42 * dt);
      if (ship.fuel > 0) ship.fuelEmptyAnnounced = false;
      ship.vx *= Math.exp(-2.4 * dt);
      ship.vy *= Math.exp(-2.4 * dt);
    }
  }

  return events;
}

// Credits spent repairing while docked: 2 CR per hull point, from the game.
export function repairCost(ship) {
  return Math.max(0, Math.ceil((100 - ship.hull) * 2));
}
