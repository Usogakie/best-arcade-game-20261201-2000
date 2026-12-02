// waves.js — the wave director of Glowmoth Hollow.
// One clear job: turn a wave definition into a spawn queue, run the
// inter-wave rest, and offer the 1-of-3 upgrade cards between waves.

import { WAVES, UPGRADES } from './config.js';
import { shuffle } from './random.js';
import { spawnBoss, spawnEnemy } from './entities.js';

export function createWaveDirector(rng) {
  return {
    rng,
    waveIndex: 0,          // 0-based; wave number = waveIndex + 1
    queue: [],             // enemy kinds waiting to spawn
    spawnTimer: 0,
    bossSpawned: false,
    boss: null,
    state: 'idle',         // idle | spawning | fighting | rest | upgrade | done
    restTimer: 0,
    upgradeChoices: [],
    waveStartTime: 0,
    waveTookHit: false,
  };
}

export function waveDef(director) {
  return WAVES[director.waveIndex] || null;
}

export function startWave(director, nowSeconds) {
  const def = waveDef(director);
  if (!def) {
    director.state = 'done';
    return null;
  }
  director.queue = [];
  for (const [kind, count] of Object.entries(def.spawn)) {
    for (let i = 0; i < count; i++) director.queue.push(kind);
  }
  director.queue = shuffle(director.rng, director.queue);
  director.spawnTimer = 0.4;
  director.bossSpawned = false;
  director.boss = null;
  director.state = 'spawning';
  director.waveStartTime = nowSeconds;
  director.waveTookHit = false;
  return def;
}

export function updateWave(director, enemies, nowSeconds, dt) {
  const def = waveDef(director);
  if (!def || director.state === 'done') return;
  if (director.state === 'spawning') {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      if (director.queue.length > 0) {
        const kind = director.queue.shift();
        enemies.push(spawnEnemy(director.rng, kind, def.n));
        director.spawnTimer = 0.55;
      } else if (def.boss && !director.bossSpawned) {
        const boss = spawnBoss(director.rng, def.boss, def.n);
        enemies.push(boss);
        director.boss = boss;
        director.bossSpawned = true;
        director.state = 'fighting';
      } else {
        director.state = 'fighting';
      }
    }
  } else if (director.state === 'fighting') {
    if (enemies.length === 0) {
      // Wave cleared: rest, then offer upgrades (except after the last wave).
      director.state = 'rest';
      director.restTimer = def.rest;
    }
  } else if (director.state === 'rest') {
    director.restTimer -= dt;
    if (director.restTimer <= 0) {
      if (director.waveIndex + 1 >= WAVES.length) {
        director.state = 'done';
      } else {
        director.upgradeChoices = pickUpgrades(director.rng);
        director.state = 'upgrade';
      }
    }
  }
}

export function pickUpgrades(rng) {
  const pool = shuffle(rng, UPGRADES.slice());
  return pool.slice(0, 3);
}

export function advanceWave(director, nowSeconds) {
  director.waveIndex += 1;
  return startWave(director, nowSeconds);
}

export function waveClearedBonus(director) {
  const def = waveDef(director);
  if (!def) return 0;
  return 250 + def.n * 50;
}

export function isFinalWave(director) {
  return director.waveIndex >= WAVES.length - 1;
}
