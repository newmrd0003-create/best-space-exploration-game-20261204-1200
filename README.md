[![Make the best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/newmrd0003-create/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/newmrd0003-create/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Kestrel Expedition — an original space exploration game

A complete, original space exploration game that runs offline in a desktop
browser from static files. Pilot the survey ship **Kestrel** across the Vireo
system: scan five uncharted worlds, land samples, dodge the asteroid belt,
and bank your haul at Haven Ring before the expedition window closes.

## How an expedition goes

1. **Fly** — WASD or arrow keys to thrust. The ship has real inertia: thrust
   burns fuel, drift is free, and the star's gravity tugs at you.
2. **Scan** — click a planet to scan it from range. A scan takes two seconds
   and reveals what the world is hiding.
3. **Collect** — approach slowly and hold still inside a world's survey ring
   to lift a sample. Fast and careless means a hard landing — or a wreck.
4. **Bank** — dock at Haven Ring to sell samples for credits, refuel, and
   repair the hull. Credits are only yours once banked.
5. **Discover** — a derelict ship and a wandering comet hide bonus finds.
   The discovery log records everything you find.

One rule learned in ten seconds, a hundred routes to master: spend your fuel
on the rich far worlds, or play safe and bank the near ones — the clock pays
for risk.

## Controls

- **W A S D / arrow keys** thrust (fuel burns while you thrust)
- **Mouse click** scan a planet, or click buttons on the title / end screens
- **Space** brake hard
- **Enter** launch / restart, **P** pause, **M** mute

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no assets to download: the whole game is
canvas, CSS, and a small WebAudio synth.
