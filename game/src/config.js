// config.js — every tunable number, wave, boss, charm and feat of
// "Lumen the Firefly: 12 Waves at Glowmoth Hollow".
// One clear job: hold the game's data so no other file hard-codes it.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PLAYER = {
  radius: 16,
  speed: 340,
  fireInterval: 0.16,
  bulletSpeed: 640,
  bulletRadius: 5,
  maxLives: 5,
  startLives: 3,
  invulnerableSeconds: 2.0,
};

export const ARENA = {
  // Soft walls inside the canvas; the player stays in this box.
  left: 40,
  top: 96,
  right: 1240,
  bottom: 680,
};

// Enemy kinds. hp scales with wave; score is the base award.
export const ENEMY_KINDS = {
  mite:    { name: 'Gloom Mite',    radius: 14, hp: 1, speed: 95,  score: 50,  color: '#b06cff', shape: 'mite' },
  dart:    { name: 'Dusk Dart',     radius: 12, hp: 1, speed: 210, score: 80,  color: '#ff5d8f', shape: 'dart' },
  beetle:  { name: 'Thorn Beetle',  radius: 20, hp: 4, speed: 55,  score: 120, color: '#ff9f43', shape: 'beetle' },
  spitter: { name: 'Spore Spitter', radius: 16, hp: 2, speed: 70,  score: 150, color: '#2ed573', shape: 'spitter' },
  splitter:{ name: 'Gloom Splitter',radius: 18, hp: 2, speed: 80,  score: 140, color: '#7ed6df', shape: 'splitter' },
};

// 12 waves. budget = spawn points; composition lists kind:count.
// Boss waves (4, 8, 12) end with a named boss instead of a trickle.
export const WAVES = [
  { n: 1,  name: 'First Flicker',   spawn: { mite: 8 },                                     rest: 0.9 },
  { n: 2,  name: 'Mite Drift',      spawn: { mite: 12, dart: 3 },                           rest: 1.0 },
  { n: 3,  name: 'Spore Season',    spawn: { mite: 10, dart: 5, spitter: 3 },                rest: 1.0 },
  { n: 4,  name: 'Murkwing Rises',  spawn: { mite: 8, dart: 4 },                             boss: 'murkwing', rest: 1.2 },
  { n: 5,  name: 'Beetle March',    spawn: { mite: 10, beetle: 6, spitter: 3 },               rest: 1.0 },
  { n: 6,  name: 'Split Swarm',     spawn: { splitter: 8, dart: 8, mite: 8 },                rest: 1.0 },
  { n: 7,  name: 'Thorn Parade',    spawn: { beetle: 8, spitter: 6, dart: 6 },               rest: 1.0 },
  { n: 8,  name: 'Vexara Stings',   spawn: { dart: 8, spitter: 4, splitter: 4 },              boss: 'vexara', rest: 1.2 },
  { n: 9,  name: 'Gloom Tide',      spawn: { mite: 16, dart: 10, beetle: 6 },                rest: 1.0 },
  { n: 10, name: 'Spore Storm',     spawn: { spitter: 10, splitter: 8, dart: 8 },             rest: 1.0 },
  { n: 11, name: 'Last Lanterns',   spawn: { beetle: 10, mite: 14, spitter: 8, dart: 8 },     rest: 1.0 },
  { n: 12, name: 'The Hollow King', spawn: { mite: 10, dart: 6 },                            boss: 'hollowking', rest: 1.5 },
];

export const BOSSES = {
  murkwing:   { name: 'Murkwing the Gloom Moth',  radius: 54, hp: 90,  speed: 60,  score: 2500, color: '#b06cff', pattern: 'sweep' },
  vexara:     { name: 'Queen Vexara the Thorn Wasp', radius: 48, hp: 140, speed: 90, score: 4000, color: '#ffb142', pattern: 'sting' },
  hollowking: { name: 'The Hollow King',          radius: 66, hp: 220, speed: 45,  score: 7000, color: '#ff4757', pattern: 'crown' },
};

// Six named charms (power-ups). dropChance is per enemy kill.
export const CHARMS = {
  sunseed: { name: 'Sunseed Burst',  color: '#ffd32a', desc: '+2 spread shots',  drop: 0.030 },
  twinglow:{ name: 'Twin Glow',      color: '#ff6b81', desc: 'Double bullets',    drop: 0.030 },
  rapid:   { name: 'Rapid Wing',     color: '#1e90ff', desc: 'Fire 35% faster',   drop: 0.030 },
  petal:   { name: 'Petal Shield',   color: '#7bed9f', desc: 'Block one hit',      drop: 0.025 },
  magnet:  { name: 'Magnet Bloom',   color: '#eccc68', desc: 'Pull in drops',      drop: 0.025 },
  nectar:  { name: 'Heart Nectar',   color: '#ff4757', desc: '+1 life (max 5)',    drop: 0.020 },
};

// Between-wave upgrade cards: pick 1 of 3 with mouse or keys 1-3.
export const UPGRADES = [
  { id: 'damage',  name: 'Bright Burn',  desc: 'Bullets deal +1 damage' },
  { id: 'speed',   name: 'Swift Wings',  desc: 'Move 12% faster' },
  { id: 'fire',    name: 'Quick Pulse',  desc: 'Fire 12% faster' },
  { id: 'life',    name: 'Nectar Sip',   desc: '+1 life (max 5)' },
  { id: 'magnet',  name: 'Bloom Pull',   desc: 'Pickups drift to you' },
  { id: 'shield',  name: 'Petal Guard',  desc: 'Start next wave shielded' },
];

// Twelve feats (achievements) shown on the game-over screen.
export const FEATS = [
  { id: 'first-blood',  name: 'First Flicker',   desc: 'Defeat your first Gloom' },
  { id: 'wave-4',       name: 'Mothbane',        desc: 'Clear wave 4 (Murkwing)' },
  { id: 'wave-8',       name: 'Waspbane',        desc: 'Clear wave 8 (Vexara)' },
  { id: 'wave-12',      name: 'Hollow Crowned',  desc: 'Clear wave 12 (the King)' },
  { id: 'combo-10',     name: 'Tenfold Glow',    desc: 'Reach a x10 combo' },
  { id: 'combo-25',     name: 'Blazing Trail',   desc: 'Reach a x25 combo' },
  { id: 'score-10k',    name: 'Ten Thousand Suns', desc: 'Score 10,000 in one run' },
  { id: 'score-25k',    name: 'Lantern Legend',  desc: 'Score 25,000 in one run' },
  { id: 'no-hit-wave',  name: 'Untouched',       desc: 'Clear a wave without taking a hit' },
  { id: 'charm-3',      name: 'Charm Collector', desc: 'Hold 3 charms at once' },
  { id: 'boss-quick',   name: 'Swift Slayer',    desc: 'Beat a boss in under 45 seconds' },
  { id: 'pacifist-run', name: 'Gentle Glow',     desc: 'Reach wave 6 without losing a life' },
];

export const COMBO = {
  windowSeconds: 3.0,   // a kill refreshes the combo timer
  maxMultiplier: 25,
};

export const SCORE = {
  waveClearBonus: 250,
  waveClearPerWave: 50,
  bossBonusMultiplier: 1,
};

export const STORAGE_KEY = 'lumen-glowmoth-hollow-best';
