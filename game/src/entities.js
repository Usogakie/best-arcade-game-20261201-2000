// entities.js — the living things of Glowmoth Hollow.
// One clear job: create, move and collide the player, bullets, enemies,
// bosses, charm pickups and particles. No drawing here; render.js draws.

import { PLAYER, ENEMY_KINDS, BOSSES, CHARMS, COMBO, ARENA } from './config.js';
import { clamp, dist2, edgePoint, pick, range } from './random.js';

export function createPlayer() {
  return {
    x: 640, y: 420,
    vx: 0, vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    invuln: 0,
    fireCooldown: 0,
    aimX: 640, aimY: 300,
    shield: false,
    spread: 0,      // extra side bullets from Sunseed Burst (0 = none)
    doubleShot: false,
    rapidLevel: 0,
    magnet: false,
    charmsHeld: [],
    damage: 1,
    speedMul: 1,
    fireMul: 1,
  };
}

export function createBullet(x, y, vx, vy, damage) {
  return { x, y, vx, vy, radius: PLAYER.bulletRadius, damage, life: 1.6, friendly: true };
}

export function createEnemyBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: 6, damage: 1, life: 4, friendly: false };
}

export function spawnEnemy(rng, kind, wave) {
  const def = ENEMY_KINDS[kind];
  const p = edgePoint(rng, ARENA);
  const hpScale = 1 + Math.floor((wave - 1) / 3);
  return {
    kind,
    name: def.name,
    x: p.x, y: p.y,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: def.hp * hpScale,
    maxHp: def.hp * hpScale,
    speed: def.speed * (1 + wave * 0.02),
    score: def.score,
    color: def.color,
    shape: def.shape,
    t: range(rng, 0, Math.PI * 2), // behaviour clock
    fireCooldown: range(rng, 1.5, 3),
    isBoss: false,
  };
}

export function spawnBoss(rng, bossId, wave) {
  const def = BOSSES[bossId];
  return {
    kind: bossId,
    name: def.name,
    x: 640, y: 170,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    score: def.score,
    color: def.color,
    shape: 'boss',
    pattern: def.pattern,
    t: 0,
    fireCooldown: 1.2,
    isBoss: true,
    phase: 0,
  };
}

export function spawnCharm(rng, x, y) {
  const ids = Object.keys(CHARMS);
  const id = pick(rng, ids);
  return { id, name: CHARMS[id].name, color: CHARMS[id].color, x, y, vx: range(rng, -30, 30), vy: range(rng, -60, -20), life: 12, radius: 13 };
}

export function maybeDropCharm(rng, x, y) {
  for (const id of Object.keys(CHARMS)) {
    if (rng() < CHARMS[id].drop) return spawnCharmOf(id, x, y);
  }
  return null;
}

export function spawnCharmOf(id, x, y) {
  return { id, name: CHARMS[id].name, color: CHARMS[id].color, x, y, vx: 0, vy: -40, life: 12, radius: 13 };
}

export function createParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, radius: 2 + Math.random() * 3 });
  }
  return parts;
}

// --- movement ---------------------------------------------------------------

export function movePlayer(player, move, dt) {
  const speed = PLAYER.speed * player.speedMul;
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.x = clamp(player.x + player.vx * dt, ARENA.left, ARENA.right);
  player.y = clamp(player.y + player.vy * dt, ARENA.top, ARENA.bottom);
  if (player.invuln > 0) player.invuln -= dt;
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
}

export function fireBullets(player, bullets, sfx) {
  if (player.fireCooldown > 0) return;
  const interval = PLAYER.fireInterval * player.fireMul / (1 + player.rapidLevel * 0.35);
  player.fireCooldown = interval;
  const dx = player.aimX - player.x;
  const dy = player.aimY - player.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;
  const shots = player.doubleShot ? 2 : 1;
  for (let s = 0; s < shots; s++) {
    const off = shots === 2 ? (s === 0 ? -7 : 7) : 0;
    const px = -ny * off;
    const py = nx * off;
    bullets.push(createBullet(player.x + px, player.y + py, nx * PLAYER.bulletSpeed, ny * PLAYER.bulletSpeed, player.damage));
  }
  // Sunseed Burst adds side bullets at ±0.22 rad per level (max 2).
  for (let s = 0; s < player.spread; s++) {
    const side = s % 2 === 0 ? -1 : 1;
    const step = Math.floor(s / 2) + 1;
    const ang = Math.atan2(ny, nx) + side * 0.22 * step;
    bullets.push(createBullet(player.x, player.y, Math.cos(ang) * PLAYER.bulletSpeed, Math.sin(ang) * PLAYER.bulletSpeed, player.damage));
  }
  if (sfx) sfx.shoot();
}

export function moveBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > 1300 || b.y < -20 || b.y > 740) bullets.splice(i, 1);
  }
}

// Enemy steering: each shape has its own readable behaviour.
export function moveEnemy(e, player, dt, enemyBullets, rng) {
  e.t += dt;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;
  if (e.shape === 'mite') {
    e.x += nx * e.speed * dt;
    e.y += ny * e.speed * dt;
  } else if (e.shape === 'dart') {
    // Darts charge in bursts: pause, then lunge.
    const phase = (e.t % 1.6);
    const sp = phase < 0.5 ? e.speed * 0.25 : e.speed * 1.9;
    e.x += nx * sp * dt;
    e.y += ny * sp * dt;
  } else if (e.shape === 'beetle') {
    e.x += nx * e.speed * dt;
    e.y += ny * e.speed * dt + Math.sin(e.t * 2) * 20 * dt;
  } else if (e.shape === 'spitter') {
    // Keeps its distance and spits spore shots.
    if (d > 260) {
      e.x += nx * e.speed * dt;
      e.y += ny * e.speed * dt;
    } else if (d < 180) {
      e.x -= nx * e.speed * dt;
      e.y -= ny * e.speed * dt;
    }
    e.fireCooldown -= dt;
    if (e.fireCooldown <= 0 && d < 520) {
      e.fireCooldown = 2.4;
      enemyBullets.push(createEnemyBullet(e.x, e.y, nx * 220, ny * 220));
    }
  } else if (e.shape === 'splitter') {
    e.x += nx * e.speed * dt;
    e.y += ny * e.speed * dt;
    e.x += Math.cos(e.t * 3) * 30 * dt;
  } else if (e.shape === 'boss') {
    moveBoss(e, player, dt, enemyBullets);
  }
  e.x = clamp(e.x, -40, 1320);
  e.y = clamp(e.y, -40, 760);
}

function moveBoss(b, player, dt, enemyBullets) {
  const dx = player.x - b.x;
  const dy = player.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;
  b.phase = b.hp < b.maxHp * 0.5 ? 1 : 0;
  const speed = b.speed * (1 + b.phase * 0.5);
  if (b.pattern === 'sweep') {
    // Murkwing sweeps side to side, diving at the player.
    b.x += Math.cos(b.t * 1.1) * 260 * dt;
    b.y += Math.sin(b.t * 0.7) * 60 * dt + (b.t % 3 < 0.6 ? ny * speed * 1.6 * dt : 0);
    b.y = clamp(b.y, 120, 420);
  } else if (b.pattern === 'sting') {
    // Vexara circles and fires 3-shot fans.
    b.x += Math.cos(b.t * 0.9) * 200 * dt;
    b.y += Math.sin(b.t * 1.3) * 90 * dt;
    b.y = clamp(b.y, 120, 380);
  } else {
    // The Hollow King drifts slowly and fires radial rings.
    b.x += nx * speed * 0.5 * dt;
    b.y += Math.sin(b.t * 0.8) * 40 * dt;
    b.y = clamp(b.y, 130, 360);
  }
  b.fireCooldown -= dt;
  if (b.fireCooldown <= 0) {
    b.fireCooldown = b.phase === 1 ? 1.4 : 2.0;
    if (b.pattern === 'sting') {
      for (const a of [-0.35, 0, 0.35]) {
        const ang = Math.atan2(ny, nx) + a;
        enemyBullets.push(createEnemyBullet(b.x, b.y, Math.cos(ang) * 260, Math.sin(ang) * 260));
      }
    } else if (b.pattern === 'crown') {
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + b.t;
        enemyBullets.push(createEnemyBullet(b.x, b.y, Math.cos(ang) * 180, Math.sin(ang) * 180));
      }
    } else {
      enemyBullets.push(createEnemyBullet(b.x, b.y, nx * 300, ny * 300));
      enemyBullets.push(createEnemyBullet(b.x, b.y, nx * 300 + 60, ny * 300));
    }
  }
}

// Splitter death: two mites burst out.
export function splitEnemy(rng, e, wave) {
  if (e.shape !== 'splitter') return [];
  const out = [];
  for (let i = 0; i < 2; i++) {
    const m = spawnEnemy(rng, 'mite', wave);
    m.x = e.x + (i === 0 ? -14 : 14);
    m.y = e.y;
    out.push(m);
  }
  return out;
}

export function applyCharm(player, charm) {
  if (charm.id === 'sunseed') player.spread = Math.min(2, player.spread + 1);
  if (charm.id === 'twinglow') player.doubleShot = true;
  if (charm.id === 'rapid') player.rapidLevel = Math.min(3, player.rapidLevel + 1);
  if (charm.id === 'petal') player.shield = true;
  if (charm.id === 'magnet') player.magnet = true;
  if (charm.id === 'nectar') player.lives = Math.min(PLAYER.maxLives, player.lives + 1);
  if (!player.charmsHeld.includes(charm.id)) player.charmsHeld.push(charm.id);
}

export function applyUpgrade(player, id) {
  if (id === 'damage') player.damage += 1;
  if (id === 'speed') player.speedMul *= 1.12;
  if (id === 'fire') player.fireMul *= 0.88;
  if (id === 'life') player.lives = Math.min(PLAYER.maxLives, player.lives + 1);
  if (id === 'magnet') player.magnet = true;
  if (id === 'shield') player.shield = true;
}

export function movePickups(pickups, player, dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.life -= dt;
    if (player.magnet) {
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 320) {
        p.x += (dx / d) * 260 * dt;
        p.y += (dy / d) * 260 * dt;
      }
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 30 * dt;
    }
    if (p.life <= 0) pickups.splice(i, 1);
  }
}

export function circlesHit(a, b) {
  const r = a.radius + b.radius;
  return dist2(a.x, a.y, b.x, b.y) < r * r;
}
