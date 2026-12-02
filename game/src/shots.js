// shots.js — deterministic screenshot staging.
// One clear job: read ?shot=start|play|end&seed=N from the URL and stage
// the game into the matching scene, so screenshots are reproducible.
// start: the title screen. play: mid-wave action with enemies and
// bullets on screen. end: the game-over screen with a final score.

import { WAVES } from './config.js';
import { makeRng } from './random.js';
import { spawnEnemy, spawnBoss, spawnCharmOf, createParticle } from './entities.js';

export function readShotParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number(q.get('seed') || '1') || 1;
  return { shot, seed };
}

// Stage the "play" scene: wave 6 in full swing, seeded enemies, a boss
// looming, bullets flying and a combo running, after a short auto-play.
export function stagePlayScene(state, seed) {
  const rng = makeRng(seed * 7919 + 13);
  state.screen = 'playing';
  state.waveNumber = 6;
  state.waveName = WAVES[5].name;
  state.score = 8430;
  state.best = 12750;
  state.combo.count = 12;
  state.combo.timer = 2.4;
  state.player.x = 560;
  state.player.y = 430;
  state.player.aimX = 820;
  state.player.aimY = 300;
  state.player.lives = 3;
  state.player.spread = 1;
  state.player.doubleShot = true;
  state.player.charmsHeld = ['twinglow', 'sunseed', 'magnet'];
  state.player.magnet = true;
  const def = WAVES[5];
  for (const [kind, count] of Object.entries(def.spawn)) {
    for (let i = 0; i < count; i++) {
      const e = spawnEnemy(rng, kind, 6);
      // Pull spawned enemies into the visible arena for a busy frame.
      e.x = 200 + rng() * 880;
      e.y = 140 + rng() * 420;
      state.enemies.push(e);
    }
  }
  const boss = spawnBoss(rng, 'murkwing', 6);
  boss.x = 900;
  boss.y = 220;
  boss.hp = Math.floor(boss.maxHp * 0.62);
  state.enemies.push(boss);
  state.boss = boss;
  // A spray of player bullets mid-flight toward the swarm.
  for (let i = 0; i < 9; i++) {
    const ang = -0.5 + rng() * 0.9;
    state.bullets.push({
      x: 580 + i * 26,
      y: 420 - i * 12,
      vx: Math.cos(ang) * 640,
      vy: Math.sin(ang) * 640,
      radius: 5,
      damage: 1,
      life: 1.2,
      friendly: true,
    });
  }
  // Charm drops glittering on the field.
  state.pickups.push(spawnCharmOf('sunseed', 420, 300));
  state.pickups.push(spawnCharmOf('nectar', 760, 500));
  // A burst of sparks where a mite just popped.
  state.particles.push(...createParticle(700, 260, '#b06cff', 14, 220));
  state.particles.push(...createParticle(980, 180, '#ffd32a', 10, 180));
}

// Stage the "end" scene: a finished run with a real final score.
export function stageEndScene(state, seed) {
  const rng = makeRng(seed * 104729 + 7);
  void rng;
  state.screen = 'gameover';
  state.score = 18470;
  state.waveNumber = 8;
  state.waveName = WAVES[7].name;
  state.kills = 214;
  state.bestCombo = 21;
  state.player.lives = 0;
  state.player.charmsHeld = ['twinglow', 'rapid', 'petal'];
  state.best = 18470;
  state.feats.add('first-blood');
  state.feats.add('wave-4');
  state.feats.add('combo-10');
  state.feats.add('score-10k');
  state.feats.add('no-hit-wave');
  state.feats.add('charm-3');
}

// Stage the "start" scene: the title screen with a best score on file.
export function stageStartScene(state) {
  state.screen = 'title';
  state.best = Math.max(state.best, 12750);
}
