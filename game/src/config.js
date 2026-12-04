// World constants and the Vireo system's places: every name, colour and
// discovery in this game is original, written for this entry.

export const WORLD = { w: 4200, h: 3000 };
export const VIEW = { w: 1280, h: 720 };
export const EXPEDITION_SECONDS = 240;

export const SHIP = {
  accel: 300,          // px/s^2 while thrusting
  drag: 0.12,          // 1/s velocity damping
  brake: 3.2,          // extra damping while Space is held
  maxSpeed: 430,
  fuelBurn: 2.6,       // fuel/s at full thrust (~38 s of burn per tank)
  radius: 14,
  hull: 100,
  fuel: 100,
};

export const STAR = { x: 2100, y: 1500, radius: 150, gravity: 26000, name: 'Solenne' };

// Planets: fixed positions so every run plays the same map. value is the
// credit price of its one sample; discovery is the log line on first survey.
export const PLANETS = [
  {
    id: 'thrain', name: 'Thrain', kind: 'Ice world',
    x: 950, y: 2150, radius: 92, value: 120,
    colors: ['#cfe8ff', '#7fb6e8', '#3d6f9e'],
    discovery: 'Glacier cores under Thrain\u2019s ice hold bubbles of ancient air.',
    sample: 'Glacier core',
  },
  {
    id: 'vesska', name: 'Vesska', kind: 'Desert world',
    x: 1750, y: 780, radius: 78, value: 150,
    colors: ['#ffe0a8', '#e0a458', '#8a5a28'],
    discovery: 'Vesska\u2019s dunes are glass — a storm fused the whole desert once.',
    sample: 'Dune glass',
  },
  {
    id: 'ondelle', name: 'Ondelle', kind: 'Ocean world',
    x: 2950, y: 2050, radius: 104, value: 200,
    colors: ['#a8ecff', '#2f9ec4', '#155a78'],
    discovery: 'Ondelle\u2019s deep trenches glow: something down there farms light.',
    sample: 'Abyssal spore',
  },
  {
    id: 'kargath', name: 'Kargath', kind: 'Volcanic world',
    x: 3550, y: 880, radius: 84, value: 260,
    colors: ['#ffd9a0', '#e86a2e', '#6e1f0e'],
    discovery: 'Kargath\u2019s lava tubes run cold inside — a natural furnace, mapped.',
    sample: 'Magma shard',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'Jungle world',
    x: 2450, y: 2620, radius: 88, value: 180,
    colors: ['#c8ffb0', '#4da34d', '#1d5a2a'],
    discovery: 'Mirell\u2019s canopy sings at dusk — the trees trade signals, not sap.',
    sample: 'Canopy seed',
  },
];

export const STATION = {
  id: 'haven', name: 'Haven Ring', x: 620, y: 620, radius: 70,
  discovery: 'Haven Ring docks the Kestrel: samples sold, tanks filled, hull patched.',
};

export const ANOMALIES = [
  {
    id: 'derelict', name: 'Derelict SS Meridian', x: 1350, y: 1580, radius: 46,
    value: 300,
    discovery: 'The Meridian drifted here a century ago — her star charts are intact.',
  },
  {
    id: 'comet', name: 'Comet Hale\u2019s Tear', x: 3300, y: 1500, radius: 34,
    value: 150, drift: { vx: -14, vy: 6 },
    discovery: 'Hale\u2019s Tear sheds ice that burns blue — rare, and worth bottling.',
  },
];

export const ASTEROID_COUNT = 16;
export const SCAN_SECONDS = 2.0;
export const COLLECT_SECONDS = 1.6;
export const SCAN_RANGE = 950;
export const DOCK_RADIUS = 130;
