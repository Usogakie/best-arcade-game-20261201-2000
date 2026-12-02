// render.js — everything the player sees, drawn on one canvas.
// One clear job: paint the hollow, the entities, the HUD and the screens
// (title, upgrade choice, pause, game over) from the game state.

import { VIEW_W, VIEW_H, ARENA, CHARMS, FEATS } from './config.js';

const BG_TOP = '#0b1f2a';
const BG_BOTTOM = '#122e1e';

export function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, BG_TOP);
  g.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Distant glowing mushrooms along the bottom.
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 140 + Math.sin(i * 7.3) * 30;
    const h = 34 + (i % 3) * 18;
    const sway = Math.sin(time * 0.8 + i) * 3;
    ctx.fillStyle = 'rgba(46, 213, 115, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x + sway, VIEW_H - 8, 26, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(46, 213, 115, 0.22)';
    ctx.fillRect(x + sway - 4, VIEW_H - h, 8, h);
    ctx.fillStyle = 'rgba(126, 214, 223, 0.28)';
    ctx.beginPath();
    ctx.arc(x + sway, VIEW_H - h, 16, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Arena frame.
  ctx.strokeStyle = 'rgba(255, 211, 42, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

  // Faint firefly motes drifting in the dark.
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const x = ((i * 173.3 + time * 12) % (VIEW_W + 40)) - 20;
    const y = 110 + ((i * 97.7) % 540) + Math.sin(time + i) * 8;
    const a = 0.12 + 0.1 * Math.sin(time * 2 + i * 2.4);
    ctx.fillStyle = `rgba(255, 211, 42, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function glowCircle(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawPlayer(ctx, player, time) {
  if (player.invuln > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  glowCircle(ctx, player.x, player.y, 26, '#ffd32a', 0.55);
  // Body: a bright firefly with wings.
  ctx.save();
  ctx.translate(player.x, player.y);
  const wingFlap = Math.sin(time * 22) * 0.35;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(-12, -8, 14, 6, -0.5 - wingFlap, 0, Math.PI * 2);
  ctx.ellipse(12, -8, 14, 6, 0.5 + wingFlap, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f3542';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd32a';
  ctx.beginPath();
  ctx.arc(0, 4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f3542';
  ctx.beginPath();
  ctx.arc(-4, -3, 2, 0, Math.PI * 2);
  ctx.arc(4, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  // Aim tick toward the mouse.
  const ang = Math.atan2(player.aimY - player.y, player.aimX - player.x);
  ctx.strokeStyle = '#ffd32a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
  ctx.lineTo(Math.cos(ang) * 26, Math.sin(ang) * 26);
  ctx.stroke();
  ctx.restore();
  if (player.shield) {
    ctx.strokeStyle = 'rgba(123, 237, 159, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawEnemy(ctx, e, time) {
  glowCircle(ctx, e.x, e.y, e.radius, e.color, e.isBoss ? 0.5 : 0.28);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  if (e.shape === 'mite') {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e272e';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + e.t;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.shape === 'dart') {
    ctx.rotate(Math.atan2(0, 1) + e.t * 2);
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.5, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (e.shape === 'beetle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius, e.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e272e';
    ctx.beginPath();
    ctx.moveTo(0, -e.radius * 0.75);
    ctx.lineTo(0, e.radius * 0.75);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-6, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.shape === 'spitter') {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (e.radius - 4), Math.sin(a) * (e.radius - 4), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.shape === 'splitter') {
    ctx.beginPath();
    ctx.arc(-e.radius * 0.45, 0, e.radius * 0.6, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.45, 0, e.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e272e';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.45, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.45, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.shape === 'boss') {
    // Crowned gloom: big body, spikes, angry eyes.
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.t * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * e.radius * 0.8, Math.sin(a) * e.radius * 0.8);
      ctx.lineTo(Math.cos(a) * (e.radius + 16), Math.sin(a) * (e.radius + 16));
      ctx.lineTo(Math.cos(a + 0.3) * e.radius * 0.8, Math.sin(a + 0.3) * e.radius * 0.8);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.35, -e.radius * 0.2, 8, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.35, -e.radius * 0.2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.35, -e.radius * 0.2, 4, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.35, -e.radius * 0.2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Health bar for tough enemies and bosses.
  if (e.maxHp > 2) {
    const w = e.isBoss ? 120 : 36;
    const pct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - (e.isBoss ? 26 : 12), w, 6);
    ctx.fillStyle = e.isBoss ? '#ff4757' : '#ffd32a';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - (e.isBoss ? 26 : 12), w * pct, 6);
  }
}

export function drawBullets(ctx, bullets) {
  for (const b of bullets) {
    if (b.friendly) {
      glowCircle(ctx, b.x, b.y, 8, '#ffd32a', 0.6);
      ctx.fillStyle = '#ffeaa7';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      glowCircle(ctx, b.x, b.y, 9, '#ff6b81', 0.55);
      ctx.fillStyle = '#ff6b81';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPickups(ctx, pickups, time) {
  for (const p of pickups) {
    const bob = Math.sin(time * 4 + p.x) * 3;
    glowCircle(ctx, p.x, p.y + bob, 16, p.color, 0.6);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e272e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦', p.x, p.y + bob + 1);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- HUD --------------------------------------------------------------------

function drawHearts(ctx, lives, maxLives) {
  ctx.font = '22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let s = '';
  for (let i = 0; i < maxLives; i++) s += i < lives ? '♥' : '♡';
  ctx.fillStyle = '#ff6b81';
  ctx.fillText(s, 24, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px sans-serif';
  ctx.fillText('LIVES', 24, 46);
}

export function drawHud(ctx, state) {
  // Score, big and centred at the top.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 48);

  drawHearts(ctx, state.player.lives, 5);

  // Wave number, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7ed6df';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('WAVE ' + state.waveNumber + ' / 12', VIEW_W - 24, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px sans-serif';
  ctx.fillText(state.waveName, VIEW_W - 24, 46);

  // Best score, small, under the lives.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.fillText('BEST ' + state.best, 24, 66);

  // Combo meter under the score.
  if (state.combo.count > 1) {
    const w = 180;
    const pct = state.combo.timer / 3.0;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(VIEW_W / 2 - w / 2, 68, w, 10);
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(VIEW_W / 2 - w / 2, 68, w * pct, 10);
    ctx.fillStyle = '#ff9f43';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMBO x' + state.combo.count, VIEW_W / 2, 82);
  }

  // Boss health bar across the top when a boss is alive.
  if (state.boss) {
    const w = 560;
    const pct = Math.max(0, state.boss.hp / state.boss.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(VIEW_W / 2 - w / 2, 104, w, 12);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(VIEW_W / 2 - w / 2, 104, w * pct, 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.boss.name.toUpperCase(), VIEW_W / 2, 120);
  }

  // Held charms, bottom left.
  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  state.player.charmsHeld.forEach((id, i) => {
    const c = CHARMS[id];
    ctx.fillStyle = c.color;
    ctx.fillText('✦ ' + c.name, 24, VIEW_H - 28 - i * 18);
  });

  // Mute hint, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '12px sans-serif';
  ctx.fillText('[P] pause   [M] ' + (state.muted ? 'unmute' : 'mute'), VIEW_W - 24, VIEW_H - 22);
}

// --- Screens ----------------------------------------------------------------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6, 20, 28, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255, 211, 42, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, best, time) {
  // A little life behind the title: Lumen hovering over a drifting Gloom.
  const demoMotes = [
    { x: 300 + Math.sin(time * 0.6) * 20, y: 560 + Math.sin(time * 0.9) * 8, radius: 14, color: '#b06cff', shape: 'mite', t: time, hp: 1, maxHp: 1, isBoss: false },
    { x: 980 + Math.cos(time * 0.5) * 24, y: 540 + Math.cos(time * 0.8) * 8, radius: 12, color: '#ff5d8f', shape: 'dart', t: time, hp: 1, maxHp: 1, isBoss: false },
    { x: 880 + Math.sin(time * 0.4 + 2) * 18, y: 600 + Math.sin(time * 0.7) * 6, radius: 16, color: '#2ed573', shape: 'spitter', t: time, hp: 1, maxHp: 1, isBoss: false },
  ];
  for (const m of demoMotes) drawEnemy(ctx, m, time);
  drawPlayer(ctx, { x: 640, y: 585, aimX: 760, aimY: 540, invuln: 0, shield: false }, time);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bob = Math.sin(time * 1.5) * 6;
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('LUMEN', VIEW_W / 2, 180 + bob);
  ctx.fillStyle = '#7ed6df';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('THE FIREFLY OF GLOWMOTH HOLLOW', VIEW_W / 2, 232 + bob);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('12 waves  •  3 bosses  •  6 charms  •  12 feats', VIEW_W / 2, 282);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '17px sans-serif';
  ctx.fillText('WASD / arrows to fly  •  mouse to aim  •  hold click or SPACE to shoot', VIEW_W / 2, 330);
  ctx.fillText('Grab charms, chain combos, pick an upgrade between waves.', VIEW_W / 2, 356);
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(Math.floor(time * 2) % 2 === 0 ? '— PRESS ENTER OR CLICK TO BEGIN —' : '', VIEW_W / 2, 420);
  if (best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '16px sans-serif';
    ctx.fillText('BEST SCORE: ' + best, VIEW_W / 2, 462);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '14px sans-serif';
  ctx.fillText('Defend the Hollow’s light. When the Gloom takes it, the night goes dark.', VIEW_W / 2, 520);
}

export function drawUpgrade(ctx, choices, waveNumber) {
  ctx.fillStyle = 'rgba(4, 12, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('WAVE ' + waveNumber + ' CLEARED!', VIEW_W / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Choose one blessing for the next wave  (click or press 1–3)', VIEW_W / 2, 196);
  choices.forEach((c, i) => {
    const x = 250 + i * 260;
    const y = 280;
    panel(ctx, x, y, 220, 170);
    ctx.fillStyle = '#7ed6df';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('[' + (i + 1) + ']', x + 110, y + 30);
    ctx.fillStyle = '#ffd32a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(c.name, x + 110, y + 66);
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(c.desc, x + 110, y + 104);
  });
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 12, 18, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep flying', VIEW_W / 2, VIEW_H / 2 + 30);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 8, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff6b81';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('THE LIGHT FADES', VIEW_W / 2, 130);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('The Gloom swallowed Glowmoth Hollow on wave ' + state.waveNumber + '.', VIEW_W / 2, 182);
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('FINAL SCORE  ' + state.score, VIEW_W / 2, 244);
  ctx.fillStyle = '#7ed6df';
  ctx.font = '20px sans-serif';
  ctx.fillText('BEST  ' + state.best + (state.score >= state.best && state.score > 0 ? '   ★ NEW BEST!' : ''), VIEW_W / 2, 288);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Kills: ' + state.kills + '   •   Best combo: x' + state.bestCombo + '   •   Charms held: ' + state.player.charmsHeld.length, VIEW_W / 2, 330);
  const earned = FEATS.filter((f) => state.feats.has(f.id));
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('FEATS EARNED  ' + earned.length + ' / 12', VIEW_W / 2, 378);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  earned.slice(0, 6).forEach((f, i) => {
    ctx.fillText('✦ ' + f.name, VIEW_W / 2, 406 + i * 22);
  });
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(Math.floor(state.time * 2) % 2 === 0 ? '— PRESS ENTER TO FLY AGAIN —' : '', VIEW_W / 2, 580);
}

export function drawWaveBanner(ctx, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd32a';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 40);
  ctx.restore();
}
