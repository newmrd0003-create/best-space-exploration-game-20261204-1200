// Screenshot staging: ?shot=start|orbit|discovery|end (with ?seed=) puts the
// game into a fixed, readable state so the screenshots are real renders of
// the game's own code, taken in a browser. Time is frozen so every capture
// of the same shot looks the same.

import { PLANETS } from './config.js';

function log(game, tag, text) {
  game.hud.logLine(tag, text, true);
}

export function applyShot(game, name) {
  const world = game.world;
  const ship = game.ship;
  game.frozen = true;
  game.frozenTime = 12;
  game.mode = 'playing';
  game.hud.hideOverlay();
  game.hud.show();
  game.hud.clearLog();

  if (name === 'start') {
    // Title moment: ship parked by Haven Ring, HUD up, one log line.
    game.mode = 'title';
    ship.x = 760;
    ship.y = 760;
    ship.angle = -0.6;
    game.hud.showOverlay(
      '<h1>KESTREL EXPEDITION</h1>'
      + '<h2>A SURVEY OF THE VIREO SYSTEM</h2>'
      + '<p>Five uncharted worlds. One small ship. Four minutes of fuel and nerve.<br>'
      + 'Scan the worlds, lift their samples, and bank them at Haven Ring.</p>'
      + '<div class="big">CLICK OR PRESS ENTER TO LAUNCH</div>',
    );
    log(game, 'KESTREL', 'Expedition launched from Haven Ring. Survey five worlds.');
    return;
  }

  if (name === 'orbit') {
    // Mid-flight: thrusting toward Ondelle, scan lock in progress, log alive.
    const ondelle = world.planets.find((p) => p.id === 'ondelle');
    const thrain = world.planets.find((p) => p.id === 'thrain');
    thrain.scanned = true;
    game.findings = 1;
    ship.x = 2550;
    ship.y = 1850;
    ship.vx = 190;
    ship.vy = 130;
    ship.angle = Math.atan2(130, 190);
    ship.thrusting = true;
    ship.fuel = 78;
    ship.scanTarget = ondelle;
    ondelle.scanProgress = 0.62;
    game.credits = 120;
    game.elapsed = 74;
    game.timeLeft = 166;
    game.particles.push(
      { x: 2530, y: 1840, vx: -40, vy: 20, life: 0.4, maxLife: 0.45, color: '#ffb347', size: 2.5 },
      { x: 2515, y: 1832, vx: -30, vy: 10, life: 0.3, maxLife: 0.45, color: '#ffb347', size: 2 },
    );
    log(game, 'SCAN', 'Thrain — Ice world. Sample: Glacier core, worth ◈ 120 CR.');
    log(game, 'KESTREL', 'Burning for Ondelle — ocean world, big water, bigger payday.');
    return;
  }

  if (name === 'discovery') {
    // The payoff moment: collecting Kargath's sample, log full of findings.
    const kargath = world.planets.find((p) => p.id === 'kargath');
    const thrain = world.planets.find((p) => p.id === 'thrain');
    const vesska = world.planets.find((p) => p.id === 'vesska');
    const derelict = world.anomalies.find((a) => a.id === 'derelict');
    thrain.scanned = true;
    thrain.surveyed = true;
    vesska.scanned = true;
    vesska.surveyed = true;
    kargath.scanned = true;
    kargath.collectProgress = 0.72;
    derelict.found = true;
    game.findings = 4;
    game.credits = 340;
    ship.x = kargath.x - 40;
    ship.y = kargath.y + 110;
    ship.vx = 12;
    ship.vy = -8;
    ship.angle = -1.2;
    ship.fuel = 54;
    ship.hull = 88;
    ship.cargo = [thrain, vesska];
    ship.collectTarget = kargath;
    game.elapsed = 148;
    game.timeLeft = 92;
    log(game, 'SAMPLE', 'Dune glass secured on Vesska. Bank it at Haven Ring.');
    log(game, 'FIND', 'The Meridian drifted here a century ago — her star charts are intact.');
    log(game, 'SCAN', 'Kargath — Volcanic world. Sample: Magma shard, worth ◈ 260 CR.');
    log(game, 'KESTREL', 'Holding slow over Kargath — the shard is almost aboard.');
    return;
  }

  if (name === 'end') {
    // Expedition complete: every world surveyed, haul banked, end screen up.
    for (const p of world.planets) { p.scanned = true; p.surveyed = true; }
    for (const a of world.anomalies) a.found = true;
    game.findings = 7;
    game.credits = 1120;
    game.won = true;
    game.endReason = 'complete';
    game.elapsed = 221;
    game.timeLeft = 19;
    ship.x = 700;
    ship.y = 700;
    ship.angle = -0.6;
    ship.fuel = 41;
    ship.hull = 92;
    game.mode = 'over';
    game.hud.showOverlay(
      '<h1>EXPEDITION COMPLETE</h1>'
      + '<p>Every sample banked. The Vireo system is mapped — and it paid.</p>'
      + '<div class="stats">'
      + 'Credits banked: <b>◈ 1,120 CR</b><br>'
      + 'Worlds surveyed: <b>5 / 5</b> &nbsp;·&nbsp; Findings: <b>7 / 7</b><br>'
      + 'Time flown: <b>221s</b>'
      + '</div>'
      + '<div class="big">PRESS ENTER OR CLICK TO FLY AGAIN</div>',
    );
    log(game, 'HAVEN', 'Banked ◈ 260 CR at Haven Ring.');
    log(game, 'KESTREL', 'All five samples banked — expedition bonus ◈ 200 CR.');
    return;
  }
  void PLANETS;
}
