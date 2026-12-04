// Boot: read ?seed= and ?shot= from the URL, build the game, run the loop.
// ?seed= fixes the map (asteroids, starfield) for reproducible runs.
// ?shot=start|orbit|discovery|end stages a fixed scene for screenshots.

import { createGame } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const game = createGame(canvas, seed);

const shot = params.get('shot');
if (shot) applyShot(game, shot);

// The loop: requestAnimationFrame drives the game; the game clamps dt so a
// stalled tab never jumps the ship across the map.
function loop(nowMs) {
  game.frame(nowMs / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
