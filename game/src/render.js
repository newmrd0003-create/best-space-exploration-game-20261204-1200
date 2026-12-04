// All canvas drawing: parallax starfield, nebulae, the star, planets with
// rings and surface detail, the station, asteroids, anomalies, the ship,
// particles, scan/collect rings, labels, off-screen markers and the minimap.

import { WORLD, VIEW, STAR } from './config.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function cameraFor(ship) {
  return {
    x: clamp(ship.x - VIEW.w / 2, 0, WORLD.w - VIEW.w),
    y: clamp(ship.y - VIEW.h / 2, 0, WORLD.h - VIEW.h),
  };
}

export function render(ctx, g) {
  const { world, ship, particles, time, shake } = g;
  const cam = cameraFor(ship);
  const sx = (Math.random() - 0.5) * shake;
  const sy = (Math.random() - 0.5) * shake;
  const ox = cam.x + sx;
  const oy = cam.y + sy;

  // --- deep space backdrop ---
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(0.6, '#04060d');
  bg.addColorStop(1, '#02030a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // --- nebulae (slow parallax) ---
  for (const n of world.nebulae) {
    const x = n.x - ox * 0.25;
    const y = n.y - oy * 0.25;
    if (x < -n.r || x > VIEW.w + n.r || y < -n.r || y > VIEW.h + n.r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    grad.addColorStop(0, `rgba(${n.color}, ${n.alpha})`);
    grad.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
  }

  // --- starfield (three parallax layers, gentle twinkle) ---
  for (const s of world.stars) {
    const f = [0.3, 0.55, 0.85][s.layer];
    const x = s.x - ox * f;
    const y = s.y - oy * f;
    const wx = ((x % WORLD.w) + WORLD.w) % WORLD.w;
    const wy = ((y % WORLD.h) + WORLD.h) % WORLD.h;
    if (wx < -4 || wx > VIEW.w + 4 || wy < -4 || wy > VIEW.h + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.phase);
    ctx.globalAlpha = tw * (0.45 + s.layer * 0.25);
    ctx.fillStyle = s.warm ? '#ffe6b8' : '#dcebff';
    ctx.beginPath();
    ctx.arc(wx, wy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- the star Solenne ---
  const starX = STAR.x - ox;
  const starY = STAR.y - oy;
  const glow = ctx.createRadialGradient(starX, starY, 0, starX, starY, STAR.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
  glow.addColorStop(0.35, 'rgba(255, 170, 80, 0.16)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(starX - STAR.radius * 3.2, starY - STAR.radius * 3.2, STAR.radius * 6.4, STAR.radius * 6.4);
  const disc = ctx.createRadialGradient(starX - 30, starY - 30, 10, starX, starY, STAR.radius);
  disc.addColorStop(0, '#fff6d8');
  disc.addColorStop(0.6, '#ffd76a');
  disc.addColorStop(1, '#e8862e');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(starX, starY, STAR.radius, 0, Math.PI * 2);
  ctx.fill();

  // --- planets ---
  for (const p of world.planets) drawPlanet(ctx, p, ox, oy, time);

  // --- Haven Ring station ---
  drawStation(ctx, world.station, ox, oy, time, ship);

  // --- anomalies ---
  for (const a of world.anomalies) drawAnomaly(ctx, a, ox, oy, time);

  // --- asteroids ---
  for (const a of world.asteroids) {
    const x = a.x - ox;
    const y = a.y - oy;
    if (x < -60 || x > VIEW.w + 60 || y < -60 || y > VIEW.h + 60) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    a.verts.forEach((v, i) => {
      const ang = (i / a.verts.length) * Math.PI * 2;
      const px = Math.cos(ang) * a.r * v;
      const py = Math.sin(ang) * a.r * v;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = `rgb(${Math.round(120 * a.shade)}, ${Math.round(118 * a.shade)}, ${Math.round(126 * a.shade)})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 205, 220, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // --- particles (additive glow) ---
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of particles) {
    const x = pt.x - ox;
    const y = pt.y - oy;
    if (x < -10 || x > VIEW.w + 10 || y < -10 || y > VIEW.h + 10) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(x, y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // --- scan beam + lock ring ---
  if (ship.scanTarget) {
    const t = ship.scanTarget;
    const tx = t.x - ox;
    const ty = t.y - oy;
    ctx.save();
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    ctx.moveTo(ship.x - ox, ship.y - oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, t.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (t.scanProgress || 0));
    ctx.stroke();
    ctx.restore();
  }

  // --- the ship ---
  drawShip(ctx, ship, ox, oy, time);

  // --- labels + off-screen markers ---
  ctx.textAlign = 'center';
  for (const p of world.planets) drawLabel(ctx, p, ox, oy, ship);
  drawLabel(ctx, world.station, ox, oy, ship, true);
  for (const a of world.anomalies) {
    if (!a.found) drawMarker(ctx, a, ox, oy, '#c9a7ff', a.name);
  }
  for (const p of world.planets) {
    if (!p.surveyed) drawMarker(ctx, p, ox, oy, '#8fd0ff', p.name);
  }

  // --- minimap ---
  drawMinimap(ctx, world, ship);
}

function drawPlanet(ctx, p, ox, oy, time) {
  const x = p.x - ox;
  const y = p.y - oy;
  if (x < -p.radius - 140 || x > VIEW.w + p.radius + 140 || y < -p.radius - 140 || y > VIEW.h + p.radius + 140) return;

  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, p.radius * 0.7, x, y, p.radius * 1.7);
  glow.addColorStop(0, p.colors[0] + '44');
  glow.addColorStop(1, p.colors[0] + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Ring behind the sphere for ringed worlds.
  if (p.hasRing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = p.colors[0] + 'aa';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.65, p.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sphere: light comes from the star, so shade away from it.
  const lx = STAR.x - p.x;
  const ly = STAR.y - p.y;
  const ll = Math.hypot(lx, ly) || 1;
  const gx = x + (lx / ll) * p.radius * 0.45;
  const gy = y + (ly / ll) * p.radius * 0.45;
  const sphere = ctx.createRadialGradient(gx, gy, p.radius * 0.1, x, y, p.radius);
  sphere.addColorStop(0, p.colors[0]);
  sphere.addColorStop(0.55, p.colors[1]);
  sphere.addColorStop(1, p.colors[2]);
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface detail: darker and lighter patches.
  for (const s of p.spots) {
    const px = x + Math.cos(s.a) * p.radius * s.d;
    const py = y + Math.sin(s.a) * p.radius * s.d;
    ctx.fillStyle = s.light ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(px, py, p.radius * s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Survey ring while collecting, with progress.
  if (p.collectProgress > 0 && !p.surveyed) {
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.collectProgress);
    ctx.stroke();
  }
  if (p.surveyed) {
    ctx.strokeStyle = 'rgba(62, 207, 142, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  void time;
}

function drawStation(ctx, st, ox, oy, time, ship) {
  const x = st.x - ox;
  const y = st.y - oy;
  // Docking radius, faint.
  ctx.strokeStyle = 'rgba(127, 240, 178, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.arc(x, y, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Rotating ring.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#9fc3e8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#cfe4f7';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * st.radius, Math.sin(a) * st.radius, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-time * 0.25);
  // Hub + spokes.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(207, 228, 247, 0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
    ctx.lineTo(Math.cos(a) * st.radius, Math.sin(a) * st.radius);
    ctx.stroke();
  }
  ctx.restore();
  if (ship.docked) {
    ctx.fillStyle = '#7df0b2';
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED — refuelling', x, y - st.radius - 16);
  }
}

function drawAnomaly(ctx, a, ox, oy, time) {
  const x = a.x - ox;
  const y = a.y - oy;
  if (x < -120 || x > VIEW.w + 120 || y < -120 || y > VIEW.h + 120) return;
  if (a.id === 'derelict') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#8a93a6';
    ctx.beginPath();
    ctx.ellipse(0, 0, a.radius, a.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a6274';
    ctx.fillRect(-a.radius * 0.5, -4, a.radius, 8);
    const blink = Math.sin(time * 3) > 0 ? 1 : 0.25;
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(a.radius * 0.7, -a.radius * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  } else {
    // Comet: glowing head, fading tail.
    const tail = ctx.createLinearGradient(x, y, x + 90, y - 40);
    tail.addColorStop(0, 'rgba(160, 220, 255, 0.7)');
    tail.addColorStop(1, 'rgba(160, 220, 255, 0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 90, y - 40);
    ctx.stroke();
    const head = ctx.createRadialGradient(x, y, 0, x, y, a.radius);
    head.addColorStop(0, '#eaf7ff');
    head.addColorStop(1, '#7fb6e8');
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(x, y, a.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!a.found) {
    ctx.fillStyle = '#c9a7ff';
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('? ' + a.name, x, y - a.radius - 12);
  }
}

function drawShip(ctx, ship, ox, oy, time) {
  const x = ship.x - ox;
  const y = ship.y - oy;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (ship.thrusting && ship.fuel > 0) {
    const flick = 16 + Math.sin(time * 42) * 5 + Math.random() * 4;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek survey dart.
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  const hull = ctx.createLinearGradient(-12, -10, 18, 0);
  hull.addColorStop(0, '#5a7ea6');
  hull.addColorStop(0.5, '#cfe4f7');
  hull.addColorStop(1, '#8fb8dd');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#1d3a5c';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield blink while invulnerable after a hit.
  if (time < ship.invulnerableUntil) {
    ctx.strokeStyle = 'rgba(255, 90, 78, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLabel(ctx, place, ox, oy, ship, isStation) {
  const x = place.x - ox;
  const y = place.y - oy;
  const onScreen = x > -140 && x < VIEW.w + 140 && y > -140 && y < VIEW.h + 140;
  if (!onScreen) return;
  const top = y - place.radius - 26;
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#eaf3fb';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 4;
  ctx.fillText(place.name, x, top);
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.shadowBlur = 3;
  if (isStation) {
    ctx.fillStyle = '#7df0b2';
    ctx.fillText('Home — dock to bank & refuel', x, top + 16);
  } else if (place.surveyed) {
    ctx.fillStyle = '#7df0b2';
    ctx.fillText(`✓ Surveyed — ${place.sample} secured`, x, top + 16);
  } else if (place.scanned) {
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`◈ ${place.value} CR — ${place.sample} · fly in slow to collect`, x, top + 16);
  } else {
    ctx.fillStyle = '#9fc3e8';
    ctx.fillText(`${place.kind} — unscanned`, x, top + 16);
  }
  ctx.shadowBlur = 0;
  void ship;
}

// Edge arrow pointing at an unvisited place that is off-screen. No text:
// the name would collide with the HUD panels and the minimap.
function drawMarker(ctx, place, ox, oy, color) {
  const x = place.x - ox;
  const y = place.y - oy;
  if (x > 40 && x < VIEW.w - 40 && y > 40 && y < VIEW.h - 40) return;
  const cx = clamp(x, 60, VIEW.w - 60);
  const cy = clamp(y, 110, VIEW.h - 200);
  const ang = Math.atan2(y - cy, x - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx, world, ship) {
  const mw = 200;
  const mh = 142;
  const mx = VIEW.w - mw - 12;
  const my = VIEW.h - mh - 46;
  const kx = mw / WORLD.w;
  const ky = mh / WORLD.h;
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = 'rgba(6, 14, 28, 0.8)';
  ctx.strokeStyle = 'rgba(96, 180, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fill();
  ctx.stroke();
  // Viewport rectangle.
  const cam = cameraFor(ship);
  ctx.strokeStyle = 'rgba(207, 228, 247, 0.55)';
  ctx.strokeRect(mx + cam.x * kx, my + cam.y * ky, VIEW.w * kx, VIEW.h * ky);
  // Star.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(mx + STAR.x * kx, my + STAR.y * ky, 4, 0, Math.PI * 2);
  ctx.fill();
  // Station.
  ctx.fillStyle = '#7df0b2';
  ctx.beginPath();
  ctx.arc(mx + world.station.x * kx, my + world.station.y * ky, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Planets: green once surveyed, amber once scanned, blue otherwise.
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#3ecf8e' : p.scanned ? '#ffd76a' : '#8fd0ff';
    ctx.beginPath();
    ctx.arc(mx + p.x * kx, my + p.y * ky, p.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Anomalies.
  for (const a of world.anomalies) {
    if (a.found) continue;
    ctx.fillStyle = '#c9a7ff';
    ctx.fillRect(mx + a.x * kx - 2, my + a.y * ky - 2, 4, 4);
  }
  // The ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * kx, my + ship.y * ky, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
