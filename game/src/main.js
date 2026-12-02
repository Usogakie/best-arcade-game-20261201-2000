// main.js — the game loop and state machine of Lumen the Firefly.
// One clear job: own the state, step the world each frame, score kills,
// award feats, and hand each frame to render.js.

import { VIEW_W, VIEW_H, PLAYER, WAVES, COMBO, SCORE, STORAGE_KEY, FEATS } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createPlayer, movePlayer, fireBullets, moveBullets, moveEnemy,
  movePickups, applyCharm, applyUpgrade, splitEnemy, maybeDropCharm,
  createParticle, circlesHit,
} from './entities.js';
import { createWaveDirector, startWave, updateWave, advanceWave, waveClearedBonus } from './waves.js';
import {
  drawBackground, drawPlayer, drawEnemy, drawBullets, drawPickups,
  drawParticles, drawHud, drawTitle, drawUpgrade, drawPaused,
  drawGameOver, drawWaveBanner,
} from './render.js';
import { readShotParams, stagePlayScene, stageEndScene, stageStartScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const rng = makeRng((Date.now() % 2147483647) || 1);

function loadBest() {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY) || '0') || 0;
  } catch (err) {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch (err) {
    // Storage may be unavailable; the run still counts.
  }
}

function freshState() {
  return {
    screen: 'title', // title | playing | upgrade | paused | gameover
    time: 0,
    score: 0,
    best: loadBest(),
    kills: 0,
    bestCombo: 0,
    waveNumber: 1,
    waveName: WAVES[0].name,
    player: createPlayer(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    pickups: [],
    particles: [],
    combo: { count: 0, timer: 0, mult: 1 },
    boss: null,
    bossStartTime: 0,
    feats: new Set(),
    muted: false,
    banner: null, // { text, until }
    director: createWaveDirector(rng),
    shotMode: null,
  };
}

const state = freshState();

function awardFeat(id) {
  if (!state.feats.has(id)) state.feats.add(id);
}

function comboMultiplier() {
  return Math.min(COMBO.maxMultiplier, Math.max(1, state.combo.count));
}

function addScore(base) {
  const gained = base * comboMultiplier();
  state.score += gained;
  return gained;
}

function startRun() {
  const best = state.best;
  const muted = state.muted;
  Object.assign(state, freshState());
  state.best = best;
  state.muted = muted;
  state.screen = 'playing';
  audio.unlock();
  audio.startMusic();
  startWave(state.director, state.time);
  showBanner('WAVE 1 — ' + WAVES[0].name.toUpperCase());
}

function showBanner(text) {
  state.banner = { text, until: state.time + 2.2 };
}

function endRun() {
  state.screen = 'gameover';
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  audio.sfx.gameOver();
  audio.stopMusic();
}

function hurtPlayer() {
  const p = state.player;
  if (p.invuln > 0 || state.screen !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    audio.sfx.hit();
    state.particles.push(...createParticle(p.x, p.y, '#7bed9f', 12, 200));
    return;
  }
  p.lives -= 1;
  p.invuln = PLAYER.invulnerableSeconds;
  state.director.waveTookHit = true;
  state.combo.count = 0;
  state.combo.timer = 0;
  audio.sfx.hurt();
  state.particles.push(...createParticle(p.x, p.y, '#ff6b81', 18, 260));
  if (p.lives <= 0) endRun();
}

function killEnemy(e, index) {
  state.enemies.splice(index, 1);
  state.kills += 1;
  state.combo.count += 1;
  state.combo.timer = COMBO.windowSeconds;
  state.bestCombo = Math.max(state.bestCombo, state.combo.count);
  addScore(e.score);
  state.particles.push(...createParticle(e.x, e.y, e.color, e.isBoss ? 40 : 12, e.isBoss ? 320 : 200));
  audio.sfx.explode();
  const children = splitEnemy(rng, e, state.waveNumber);
  for (const c of children) state.enemies.push(c);
  const charm = maybeDropCharm(rng, e.x, e.y);
  if (charm) state.pickups.push(charm);
  if (state.combo.count === 10) awardFeat('combo-10');
  if (state.combo.count === 25) awardFeat('combo-25');
  if (state.score >= 10000) awardFeat('score-10k');
  if (state.score >= 25000) awardFeat('score-25k');
  if (state.kills === 1) awardFeat('first-blood');
  if (state.player.charmsHeld.length >= 3) awardFeat('charm-3');
  if (e.isBoss) {
    const elapsed = state.time - state.bossStartTime;
    if (elapsed < 45) awardFeat('boss-quick');
    if (e.kind === 'murkwing') awardFeat('wave-4');
    if (e.kind === 'vexara') awardFeat('wave-8');
    if (e.kind === 'hollowking') awardFeat('wave-12');
    state.boss = null;
    addScore(500);
  }
}

function updatePlaying(dt) {
  const p = state.player;
  p.aimX = input.mouse.x;
  p.aimY = input.mouse.y;
  movePlayer(p, input.moveVector(), dt);
  if (input.mouse.down || input.isDown(' ')) fireBullets(p, state.bullets, audio.sfx);

  updateWave(state.director, state.enemies, state.time, dt);
  if (state.director.state === 'upgrade') {
    state.screen = 'upgrade';
    return;
  }
  if (state.director.state === 'done') {
    // All 12 waves cleared: the Hollow is saved, the run ends in triumph.
    awardFeat('wave-12');
    state.score += 5000;
    endRun();
    return;
  }
  if (state.director.boss && !state.boss) {
    state.boss = state.director.boss;
    state.bossStartTime = state.time;
    audio.sfx.bossRoar();
    showBanner(state.boss.name.toUpperCase() + '!');
  }
  if (state.director.state === 'rest' && state.director.restTimer > 0 && state.director.restTimer < 0.05) {
    // About to leave rest: handled by the upgrade screen instead.
  }
  state.waveNumber = state.director.waveIndex + 1;
  const def = WAVES[state.director.waveIndex];
  if (def) state.waveName = def.name;

  // Combo decay.
  if (state.combo.timer > 0) {
    state.combo.timer -= dt;
    if (state.combo.timer <= 0) state.combo.count = 0;
  }

  moveBullets(state.bullets, dt);
  moveBullets(state.enemyBullets, dt);
  for (const e of state.enemies) moveEnemy(e, p, dt, state.enemyBullets, rng);
  movePickups(state.pickups, p, dt);

  // Player bullets vs enemies.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    let consumed = false;
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (circlesHit(b, e)) {
        e.hp -= b.damage;
        audio.sfx.hit();
        state.particles.push(...createParticle(b.x, b.y, '#ffd32a', 4, 120));
        state.bullets.splice(i, 1);
        consumed = true;
        if (e.hp <= 0) killEnemy(e, j);
        break;
      }
    }
    void consumed;
  }

  // Enemy bullets vs player.
  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const b = state.enemyBullets[i];
    if (circlesHit(b, p)) {
      state.enemyBullets.splice(i, 1);
      hurtPlayer();
    }
  }

  // Enemies vs player (touch damage).
  for (const e of state.enemies) {
    if (circlesHit(e, p)) {
      hurtPlayer();
      // Knock the enemy back so one touch is not a chain of hits.
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * 30;
      e.y += (dy / d) * 30;
      break;
    }
  }

  // Pickups vs player.
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    if (circlesHit(pk, p)) {
      state.pickups.splice(i, 1);
      applyCharm(p, pk);
      audio.sfx.pickup();
      state.particles.push(...createParticle(pk.x, pk.y, pk.color, 10, 160));
      if (p.charmsHeld.length >= 3) awardFeat('charm-3');
    }
  }

  // Particles age.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Wave-clear bookkeeping: the director flips to rest when the field empties.
  if (state.director.state === 'fighting' && state.enemies.length === 0) {
    // updateWave already moved it to rest on the next tick; award here once.
  }
  if (state.director.state === 'rest' && !state.director.restAwarded) {
    state.director.restAwarded = true;
    const bonus = waveClearedBonus(state.director);
    state.score += bonus;
    audio.sfx.waveClear();
    if (!state.director.waveTookHit) awardFeat('no-hit-wave');
    if (state.waveNumber >= 6 && state.player.lives === PLAYER.startLives) awardFeat('pacifist-run');
    showBanner('WAVE ' + state.waveNumber + ' CLEARED  +' + bonus);
  }
  if (state.director.state !== 'rest') state.director.restAwarded = false;
}

function updateUpgrade(dt) {
  void dt;
  const choices = state.director.upgradeChoices;
  for (let i = 0; i < choices.length; i++) {
    const key = String(i + 1);
    if (input.wasPressed(key)) {
      chooseUpgrade(i);
      return;
    }
  }
  if (input.mouse.clicked) {
    for (let i = 0; i < choices.length; i++) {
      const x = 250 + i * 260;
      const y = 280;
      if (input.mouse.clickX >= x && input.mouse.clickX <= x + 220 &&
          input.mouse.clickY >= y && input.mouse.clickY <= y + 170) {
        chooseUpgrade(i);
        return;
      }
    }
  }
}

function chooseUpgrade(i) {
  const choice = state.director.upgradeChoices[i];
  if (!choice) return;
  applyUpgrade(state.player, choice.id);
  audio.sfx.pickup();
  advanceWave(state.director, state.time);
  state.screen = 'playing';
  showBanner('WAVE ' + state.waveNumber + ' — ' + state.waveName.toUpperCase());
}

function handleGlobalKeys() {
  if (input.wasPressed('m')) {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
  }
  if (input.wasPressed('enter') || input.wasPressed(' ')) {
    if (state.screen === 'title' || state.screen === 'gameover') {
      audio.sfx.click();
      startRun();
    }
  }
  if (input.wasPressed('p') || input.wasPressed('escape')) {
    if (state.screen === 'playing') {
      state.screen = 'paused';
    } else if (state.screen === 'paused') {
      state.screen = 'playing';
    }
  }
  if (state.screen === 'title' && input.mouse.clicked) {
    audio.sfx.click();
    startRun();
  }
}

function render() {
  drawBackground(ctx, state.time);
  if (state.screen === 'title') {
    drawTitle(ctx, state.best, state.time);
  } else if (state.screen === 'gameover') {
    drawGameOver(ctx, state);
  } else {
    drawPickups(ctx, state.pickups, state.time);
    for (const e of state.enemies) drawEnemy(ctx, e, state.time);
    drawBullets(ctx, state.bullets);
    drawBullets(ctx, state.enemyBullets);
    drawParticles(ctx, state.particles);
    drawPlayer(ctx, state.player, state.time);
    drawHud(ctx, state);
    if (state.banner && state.time < state.banner.until) {
      drawWaveBanner(ctx, state.banner.text, Math.min(1, (state.banner.until - state.time) / 0.6));
    }
    if (state.screen === 'upgrade') drawUpgrade(ctx, state.director.upgradeChoices, state.waveNumber);
    if (state.screen === 'paused') drawPaused(ctx);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  handleGlobalKeys();
  if (state.screen === 'playing') updatePlaying(dt);
  else if (state.screen === 'upgrade') updateUpgrade(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot staging: freeze the game into a scene instead of playing.
const shot = readShotParams();
if (shot) {
  state.shotMode = shot.shot;
  if (shot.shot === 'play') stagePlayScene(state, shot.seed);
  else if (shot.shot === 'end') stageEndScene(state, shot.seed);
  else stageStartScene(state);
  // Render one frozen frame immediately so a screenshot catches the scene.
  state.time = 3.2;
  render();
} else {
  requestAnimationFrame(frame);
}

// Expose a tiny handle for playtest automation.
window.__lumen = {
  state,
  startRun,
  version: 'lumen-12-waves-1.0.0',
};
