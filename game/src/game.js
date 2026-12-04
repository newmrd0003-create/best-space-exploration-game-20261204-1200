// Game state machine: title → playing → paused → over. Owns the clock,
// credits, findings, particles and the scoring; physics owns the ship.

import { EXPEDITION_SECONDS, PLANETS, ANOMALIES } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createShip, updateShip, pickScanTarget } from './physics.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { render, cameraFor } from './render.js';

const TOTAL_FINDINGS = PLANETS.length + ANOMALIES.length;

export function createGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const hud = createHud();

  const game = {
    world: createWorld(seed),
    ship: createShip(),
    input,
    audio,
    hud,
    particles: [],
    mode: 'title', // title | playing | paused | over
    credits: 0,
    findings: 0,
    bankedSamples: 0,
    elapsed: 0,
    timeLeft: EXPEDITION_SECONDS,
    frozen: false,
    frozenTime: 12,
    shake: 0,
    won: false,
    endReason: '',
    lastNow: 0,
    lowFuelWarned: false,
  };

  function spawnParticles(x, y, n, color, speed, size, life) {
    for (let i = 0; i < n; i++) {
      if (game.particles.length > 420) return;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      game.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * (0.6 + Math.random() * 0.7),
        maxLife: life,
        color,
        size: size * (0.6 + Math.random() * 0.8),
      });
    }
  }

  function updateParticles(dt) {
    for (const p of game.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-1.6 * dt);
      p.vy *= Math.exp(-1.6 * dt);
      p.life -= dt;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
  }

  function showTitle() {
    game.mode = 'title';
    hud.hide();
    hud.showOverlay(
      '<h1>KESTREL EXPEDITION</h1>'
      + '<h2>A SURVEY OF THE VIREO SYSTEM</h2>'
      + '<p>Five uncharted worlds. One small ship. Four minutes of fuel and nerve.<br>'
      + 'Scan the worlds, lift their samples, and bank them at Haven Ring —<br>'
      + 'before the expedition window closes or the belt takes your hull.</p>'
      + '<div class="big">CLICK OR PRESS ENTER TO LAUNCH</div>'
      + '<div class="tiny">WASD / arrows — thrust &nbsp;·&nbsp; click a planet — scan &nbsp;·&nbsp; Space — brake</div>',
    );
  }

  function showEnd() {
    game.mode = 'over';
    const surveyed = game.world.planets.filter((p) => p.surveyed).length;
    const title = game.won ? 'EXPEDITION COMPLETE' : game.endReason === 'destroyed' ? 'KESTREL LOST' : 'WINDOW CLOSED';
    const line = game.won
      ? 'Every sample banked. The Vireo system is mapped — and it paid.'
      : game.endReason === 'destroyed'
        ? 'The Kestrel broke apart in the belt. The log survived; the ship did not.'
        : 'The expedition window closed with samples still out there.';
    hud.showOverlay(
      `<h1>${title}</h1><p>${line}</p>`
      + '<div class="stats">'
      + `Credits banked: <b>◈ ${game.credits.toLocaleString('en-US')} CR</b><br>`
      + `Worlds surveyed: <b>${surveyed} / 5</b> &nbsp;·&nbsp; Findings: <b>${game.findings} / ${TOTAL_FINDINGS}</b><br>`
      + `Time flown: <b>${game.elapsed.toFixed(0)}s</b>`
      + '</div>'
      + '<div class="big">PRESS ENTER OR CLICK TO FLY AGAIN</div>',
    );
    audio.gameOver(game.won);
  }

  function launch() {
    audio.unlock();
    audio.launch();
    game.mode = 'playing';
    hud.hideOverlay();
    hud.show();
    hud.clearLog();
    hud.logLine('KESTREL', 'Expedition launched from Haven Ring. Survey five worlds.', true);
    hud.toast('Survey 5 worlds — bank samples at Haven Ring');
  }

  function restart() {
    const seed = Math.floor(Math.random() * 1e9);
    game.world = createWorld(seed);
    game.ship = createShip();
    game.particles = [];
    game.credits = 0;
    game.findings = 0;
    game.bankedSamples = 0;
    game.elapsed = 0;
    game.timeLeft = EXPEDITION_SECONDS;
    game.won = false;
    game.endReason = '';
    game.lowFuelWarned = false;
    launch();
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'damage') {
        game.shake = 12;
        audio.damage();
        spawnParticles(ev.x, ev.y, 22, '#ff8a5a', 160, 3, 0.7);
        hud.toast(`Hull hit — ${ev.what} (−${ev.amount}%)`);
        if (game.ship.hull <= 0) {
          game.endReason = 'destroyed';
          showEnd();
          return;
        }
      } else if (ev.type === 'fuelEmpty') {
        audio.alarm();
        hud.toast('FUEL EMPTY — drift to Haven Ring to refuel', 3000);
      } else if (ev.type === 'scanComplete') {
        const t = ev.target;
        game.findings++;
        audio.scanDone();
        hud.logLine('SCAN', `${t.name} — ${t.kind}. Sample: ${t.sample}, worth ◈ ${t.value} CR.`, true);
        hud.toast(`Scan complete — ${t.name}: ${t.sample} ◈ ${t.value} CR`);
        spawnParticles(t.x, t.y, 16, '#6fd3ff', 90, 2.5, 0.9);
      } else if (ev.type === 'collected') {
        const t = ev.target;
        game.findings++;
        audio.collect();
        hud.logLine('SAMPLE', `${t.sample} secured on ${t.name}. Bank it at Haven Ring.`, true);
        hud.toast(`Sample secured: ${t.sample} — bank it at Haven Ring`);
        spawnParticles(game.ship.x, game.ship.y, 26, '#ffd76a', 150, 3, 0.8);
        checkWin();
      } else if (ev.type === 'anomaly') {
        const t = ev.target;
        game.findings++;
        game.credits += t.value;
        audio.collect();
        hud.logLine('FIND', t.discovery, true);
        hud.toast(`+◈ ${t.value} CR — ${t.name}`);
        spawnParticles(t.x, t.y, 30, '#c9a7ff', 140, 3, 1);
      } else if (ev.type === 'docked') {
        if (ev.banked > 0) {
          game.credits += ev.banked;
          audio.bank();
          hud.logLine('HAVEN', `Banked ◈ ${ev.banked} CR at Haven Ring.`, true);
          hud.toast(`Docked — ◈ ${ev.banked} CR banked`);
        } else {
          audio.dock();
          hud.toast('Docked at Haven Ring — refuelling');
        }
        checkWin();
      }
    }
  }

  function checkWin() {
    const surveyed = game.world.planets.filter((p) => p.surveyed).length;
    const banked = game.world.planets.filter((p) => p.surveyed).length
      - game.ship.cargo.length;
    if (surveyed === 5 && banked === 5 && game.ship.cargo.length === 0 && !game.won) {
      game.won = true;
      game.credits += 200;
      hud.logLine('KESTREL', 'All five samples banked — expedition bonus ◈ 200 CR.', true);
      game.endReason = 'complete';
      showEnd();
    }
  }

  // Clicks: on overlays they launch/restart; in flight they scan.
  function handleClick() {
    if (!input.clicked) return;
    const c = input.clicked;
    audio.unlock();
    if (game.mode === 'title') { launch(); return; }
    if (game.mode === 'over') { restart(); return; }
    if (game.mode !== 'playing') return;
    const cam = cameraFor(game.ship);
    const wx = c.x + cam.x;
    const wy = c.y + cam.y;
    const target = pickScanTarget(game.world, wx, wy);
    if (target) {
      game.ship.scanTarget = target;
      audio.scanStart();
      hud.toast(`Scanning ${target.name}… hold position, stay slow`);
    } else {
      game.ship.scanTarget = null;
    }
  }

  function frame(nowSeconds) {
    const now = game.frozen ? game.frozenTime : nowSeconds;
    let dt = 0;
    if (!game.frozen) {
      dt = Math.min(0.05, Math.max(0, nowSeconds - game.lastNow));
      game.lastNow = nowSeconds;
    }

    if (input.pressed.has('mute')) {
      audio.setMuted(!audio.isMuted());
      hud.toast(audio.isMuted() ? 'Sound off' : 'Sound on', 1200);
    }
    if (input.pressed.has('enter')) {
      if (game.mode === 'title') launch();
      else if (game.mode === 'over') restart();
    }
    if (input.pressed.has('restart') && (game.mode === 'playing' || game.mode === 'over')) restart();
    if (input.pressed.has('pause') && (game.mode === 'playing' || game.mode === 'paused')) {
      game.mode = game.mode === 'playing' ? 'paused' : 'playing';
      if (game.mode === 'paused') hud.showOverlay('<h1>PAUSED</h1><p>The Kestrel holds position.</p><div class="big">PRESS P TO RESUME</div>');
      else hud.hideOverlay();
    }
    handleClick();

    if (game.mode === 'playing' && !game.frozen) {
      game.elapsed += dt;
      game.timeLeft = Math.max(0, EXPEDITION_SECONDS - game.elapsed);
      updateWorld(game.world, dt);
      const events = updateShip(game.ship, input, game.world, dt, now);
      handleEvents(events);

      // Hull repair while docked: 12 hull/s, 2 CR per point.
      if (game.ship.docked && game.ship.hull < 100 && game.credits > 0) {
        const need = 100 - game.ship.hull;
        const canPay = Math.min(need, game.credits / 2, 12 * dt);
        if (canPay > 0) {
          game.ship.hull += canPay;
          game.credits -= canPay * 2;
        }
      }

      // Thrust particles from the tail.
      if (game.ship.thrusting && game.ship.fuel > 0) {
        const bx = game.ship.x - Math.cos(game.ship.angle) * 14;
        const by = game.ship.y - Math.sin(game.ship.angle) * 14;
        spawnParticles(bx, by, 2, '#ffb347', 60, 2.5, 0.45);
        audio.setThrust(1);
      } else {
        audio.setThrust(0);
      }

      // Low-fuel warning once.
      if (game.ship.fuel < 20 && !game.lowFuelWarned) {
        game.lowFuelWarned = true;
        audio.alarm();
        hud.toast('LOW FUEL — return to Haven Ring', 3000);
      }
      if (game.ship.fuel > 30) game.lowFuelWarned = false;

      if (game.timeLeft <= 0) {
        game.endReason = 'time';
        showEnd();
      }
    }

    updateParticles(game.frozen ? 0 : dt);
    game.shake = Math.max(0, game.shake - dt * 30);
    if (game.mode !== 'title') hud.update({
      ship: game.ship,
      credits: game.credits,
      timeLeft: game.timeLeft,
      samplesTotal: PLANETS.length,
      findingsTotal: game.findings,
    });
    render(ctx, {
      world: game.world,
      ship: game.ship,
      particles: game.particles,
      time: now,
      shake: game.shake,
    });
    input.endFrame();
  }

  game.frame = frame;
  game.showTitle = showTitle;
  game.launch = launch;
  game.restart = restart;
  showTitle();
  return game;
}
