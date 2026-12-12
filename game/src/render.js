// Ember Kitchen — canvas renderer. Paints every screen from world state
// and registers clickable regions (state.regions) for input.js to hit-test.
// All art is drawn shapes + emoji: no image files, no network.

import { W, H, PAL } from './config.js';
import {
  cardDef, cardFx, cardCost, cardName, needsTarget, intentOf, reachable, aliveEnemies,
} from './world.js';

export const NODE_ICON = {
  camp: '🏕️', battle: '⚔️', elite: '👹', shop: '🛒',
  rest: '🔥', event: '❓', treasure: '🎁', boss: '👨‍🍳',
};
export const NODE_LABEL = {
  camp: 'Camp', battle: 'Spirits', elite: 'Elite', shop: 'Shop',
  rest: 'Rest', event: 'Mystery', treasure: 'Cache', boss: 'Crater Chef',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = weight + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH, align = 'center') {
  ctx.font = '600 ' + size + 'px Georgia, serif';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, '600'));
  return lines.length;
}

function region(state, x, y, w, h, action, data) {
  state.regions.push({ x, y, w, h, action, data });
}

function button(ctx, state, x, y, w, h, label, action, data, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w
    && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.disabled ? '#5a4638' : hover ? PAL.flame : (opts.fill || PAL.ember);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PAL.ink;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 22,
    opts.disabled ? '#cbb79a' : PAL.ink, 'center', '800');
  ctx.restore();
  if (!opts.disabled) region(state, x, y, w, h, action, data);
  return hover;
}

function panel(ctx, x, y, w, h, fill = 'rgba(36,16,49,0.88)') {
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(246,196,83,0.55)';
  ctx.stroke();
}

// ---------- backdrop: dusk sky, the volcano, drifting embers ----------
function backdrop(ctx, state, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PAL.sky1);
  sky.addColorStop(0.55, PAL.sky2);
  sky.addColorStop(1, PAL.sky3);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // stars fading into dusk
  ctx.fillStyle = 'rgba(255,243,214,0.8)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W;
    const y = (i * 97) % 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.001 + i));
    ctx.globalAlpha = tw * (1 - y / 340);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.beginPath();
  ctx.arc(1120, 96, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9bd';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1102, 84, 38, 0, Math.PI * 2);
  ctx.fillStyle = PAL.sky1;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  // volcano cone, crater glow, lava seams
  ctx.beginPath();
  ctx.moveTo(120, H);
  ctx.lineTo(520, 210);
  ctx.lineTo(600, 176);
  ctx.lineTo(700, 176);
  ctx.lineTo(790, 214);
  ctx.lineTo(1180, H);
  ctx.closePath();
  ctx.fillStyle = PAL.rock;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(650, 180, 56, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ff5a2a';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(650, 178, 34, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.flame;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,122,47,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2, x3, y3] of [
    [640, 190, 600, 320, 640, 470], [680, 192, 730, 330, 700, 500],
    [610, 196, 520, 360, 560, 560],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x2, y2, x3, y3);
    ctx.stroke();
  }
  // near ridge
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 600);
  ctx.quadraticCurveTo(320, 540, 640, 596);
  ctx.quadraticCurveTo(960, 650, W, 586);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = PAL.rockDark;
  ctx.fill();
  // embers on the wind
  for (let i = 0; i < 46; i++) {
    const speed = 14 + (i % 5) * 6;
    const x = ((i * 211 + t * 0.012 * speed) % (W + 40)) - 20;
    const y = H - ((i * 131 + t * 0.02 * speed) % 560);
    ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.002 + i * 2));
    ctx.fillStyle = i % 3 ? PAL.flame : PAL.ember;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- top bar ----------
function topBar(ctx, state) {
  panel(ctx, 14, 12, W - 28, 54, 'rgba(24,11,18,0.82)');
  text(ctx, '🔥 Ember Kitchen', 34, 40, 24, PAL.cream, 'left', '800');
  const hpFrac = Math.max(0, state.hp / state.maxHp);
  rr(ctx, 300, 28, 190, 24, 12);
  ctx.fillStyle = '#4a2438';
  ctx.fill();
  if (hpFrac > 0) {
    rr(ctx, 300, 28, Math.max(24, 190 * hpFrac), 24, 12);
    ctx.fillStyle = hpFrac > 0.35 ? '#e23b2e' : '#ff8c42';
    ctx.fill();
  }
  text(ctx, '❤️ ' + state.hp + ' / ' + state.maxHp, 395, 41, 19, '#fff', 'center', '800');
  text(ctx, '🪙 ' + state.gold, 548, 40, 22, PAL.gold, 'left', '800');
  text(ctx, '⛰️ Room ' + Math.min(15, (state.roomsDone || 0) + 1) + ' / 15', 660, 40, 20, PAL.cream, 'left', '700');
  // relics
  state.relics.forEach((relic, i) => {
    const x = 850 + i * 40;
    ctx.beginPath();
    ctx.arc(x, 39, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(246,196,83,0.22)';
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, relic.icon, x, 41, 19, PAL.cream, 'center');
    region(state, x - 17, 22, 34, 34, 'relicTip', relic);
  });
  button(ctx, state, 1172, 20, 40, 38, '🃏', 'deck', null, { size: 19, fill: PAL.paper });
  button(ctx, state, 1220, 20, 40, 38, '?', 'help', null, { size: 20, fill: PAL.paper });
}

// ---------- cards ----------
const TYPE_FILL = { attack: PAL.cardAtk, skill: PAL.cardSkill, power: PAL.cardPower };
const RARITY_EDGE = { starter: '#a89880', common: PAL.common, uncommon: PAL.uncommon, rare: PAL.rare };

export function drawCard(ctx, state, x, y, w, h, inst, opts = {}) {
  const def = cardDef(inst);
  const fx = cardFx(inst);
  const hover = state.mouse.x >= x && state.mouse.x <= x + w
    && state.mouse.y >= y && state.mouse.y <= y + h;
  const lift = opts.lift && hover ? -16 : 0;
  ctx.save();
  ctx.translate(0, lift);
  if (opts.dim) ctx.globalAlpha = 0.55;
  // body
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = PAL.paper;
  ctx.fill();
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? PAL.flame : RARITY_EDGE[def.rarity];
  ctx.stroke();
  // header band by type
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = TYPE_FILL[def.type];
  ctx.fillRect(x, y, w, h * 0.24);
  ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.fillRect(x, y + h * 0.24, w, h * 0.34);
  ctx.restore();
  // heat cost orb
  ctx.beginPath();
  ctx.arc(x + 20, y + 20, 17, 0, Math.PI * 2);
  ctx.fillStyle = PAL.ember;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PAL.ink;
  ctx.stroke();
  text(ctx, String(cardCost(inst)), x + 20, y + 21, 20, '#fff', 'center', '900');
  text(ctx, '🔥', x + w - 18, y + 20, 15, '#fff', 'center');
  // name + art + rules
  const nameSize = w > 170 ? 19 : 16;
  wrap(ctx, cardName(inst), x + w / 2 + 8, y + h * 0.12 - 8, w - 56, nameSize, '#fff', nameSize + 2);
  text(ctx, def.icon, x + w / 2, y + h * 0.41, h * 0.21, PAL.ink, 'center');
  text(ctx, def.type.toUpperCase() + ' · ' + def.rarity, x + w / 2, y + h * 0.60, 12, '#8a6a4a', 'center', '700');
  const ruleText = inst.up ? upgradedText(def, fx) : def.text;
  wrap(ctx, ruleText, x + w / 2, y + h * 0.68, w - 18, w > 170 ? 16 : 14, PAL.ink, 19);
  if (opts.key) {
    ctx.beginPath();
    ctx.arc(x + w - 16, y + h - 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = PAL.ink;
    ctx.fill();
    text(ctx, opts.key, x + w - 16, y + h - 15, 14, PAL.cream, 'center', '800');
  }
  ctx.restore();
  return hover;
}

function upgradedText(def, fx) {
  const parts = [];
  if (fx.dmg) parts.push('Deal ' + fx.dmg + ' damage' + (fx.hits ? ' ' + fx.hits + ' times' : '') + (fx.all ? ' to ALL' : '') + '.');
  if (fx.burn) parts.push('Apply ' + fx.burn + ' Burn' + (fx.all && !fx.dmg ? ' to ALL' : '') + '.');
  if (fx.block) parts.push('Gain ' + fx.block + ' Block.');
  if (fx.draw) parts.push('Draw ' + fx.draw + ' cards.');
  if (fx.heal) parts.push('Heal ' + fx.heal + '.');
  if (fx.weak) parts.push('Apply ' + fx.weak + ' Weak' + (fx.all ? ' to ALL' : '') + '.');
  if (fx.vuln) parts.push('Apply ' + fx.vuln + ' Vulnerable.');
  if (fx.str) parts.push('Power: gain ' + fx.str + ' Strength.');
  if (fx.heatPerTurn) parts.push('Power: +1 Heat every turn.');
  if (fx.drawPerTurn) parts.push('Power: draw 1 extra card every turn.');
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ') || def.text;
}

// ---------- characters ----------
function drawCook(ctx, x, y, t, hurt) {
  const bob = Math.sin(t * 0.004) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  // shadow
  ctx.beginPath();
  ctx.ellipse(0, 96, 74, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  // body: apron over teal shirt
  rr(ctx, -44, -6, 88, 104, 26);
  ctx.fillStyle = PAL.teal;
  ctx.fill();
  rr(ctx, -34, 16, 68, 82, 16);
  ctx.fillStyle = PAL.cream;
  ctx.fill();
  ctx.fillStyle = PAL.chili;
  ctx.fillRect(-34, 16, 68, 12);
  text(ctx, '🌶️', 0, 62, 30, PAL.ink, 'center');
  // head + chef hat
  ctx.beginPath();
  ctx.arc(0, -38, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c79b';
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (const [hx, hy, hr] of [[-26, -76, 24], [0, -88, 30], [26, -76, 24]]) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }
  rr(ctx, -36, -72, 72, 20, 8);
  ctx.fill();
  // face
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(-12, -40, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -40, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (hurt) ctx.arc(0, -18, 9, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(0, -30, 11, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // wok arm
  ctx.strokeStyle = '#f2c79b';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 22);
  ctx.lineTo(86, 44);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(112, 48, 40, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#333';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(112, 43, 34, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ff8c42';
  ctx.fill();
  text(ctx, '🔥', 112, 30 + Math.sin(t * 0.01) * 3, 26, '#fff', 'center');
  ctx.restore();
}

function drawSpirit(ctx, enemy, x, y, t, scale = 1) {
  const def = enemy.def;
  const bob = Math.sin(t * 0.003 + x) * 6;
  const lunge = enemy.lunge > 0 ? -Math.sin((0.4 - enemy.lunge) / 0.4 * Math.PI) * 46 : 0;
  ctx.save();
  ctx.translate(x + lunge, y + bob);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.ellipse(0, 92, 66, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  const flash = enemy.flash > 0;
  const body = flash ? '#ffffff' : def.color;
  // kind silhouettes
  if (def.kind === 'bat' || def.kind === 'wraith') {
    ctx.fillStyle = body;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 18, -30);
      ctx.quadraticCurveTo(s * 96, -84 + Math.sin(t * 0.01) * 10, s * 104, -6);
      ctx.quadraticCurveTo(s * 60, -22, s * 34, 22);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (def.kind === 'snake' || def.kind === 'slug') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 62, 78, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-34, 34, 46, 30, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.kind === 'turtle' || def.kind === 'crab' || def.kind === 'boar') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 26, 82, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42,20,8,0.45)';
    ctx.lineWidth = 4;
    for (const off of [-44, 0, 44]) {
      ctx.beginPath();
      ctx.arc(off, 26, 30, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    if (def.kind === 'crab') {
      ctx.fillStyle = body;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * 92, -6, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (def.kind === 'boar') {
      ctx.fillStyle = '#fff3d6';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 34, 52);
        ctx.lineTo(s * 58, 22);
        ctx.lineTo(s * 20, 34);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // round spirit body with a wavy tail
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-56, 70);
    ctx.quadraticCurveTo(-70, -40, 0, -66);
    ctx.quadraticCurveTo(70, -40, 56, 70);
    ctx.quadraticCurveTo(38, 44, 20, 72);
    ctx.quadraticCurveTo(0, 46, -20, 72);
    ctx.quadraticCurveTo(-38, 44, -56, 70);
    ctx.closePath();
    ctx.fill();
  }
  // horns / ears / hat by kind
  ctx.fillStyle = flash ? '#fff' : '#2a1408';
  if (['imp', 'warlord', 'fox', 'pixie'].includes(def.kind)) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 30, -52);
      ctx.lineTo(s * 58, -96);
      ctx.lineTo(s * 12, -66);
      ctx.closePath();
      ctx.fillStyle = def.kind === 'fox' ? body : '#2a1408';
      ctx.fill();
    }
  }
  if (def.kind === 'chef') {
    ctx.fillStyle = '#2a1408';
    for (const [hx, hy, hr] of [[-28, -84, 25], [0, -98, 32], [28, -84, 25]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    rr(ctx, -38, -80, 76, 20, 8);
    ctx.fill();
    text(ctx, '👑', 0, -128, 34, '#fff', 'center');
  }
  // eyes + mouth: hungry
  const eyeY = def.kind === 'snake' || def.kind === 'slug' ? 6 : -18;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 20, eyeY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 20 - 3, eyeY + 1, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#2a1408';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, eyeY + 30, 17, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#571f16';
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (const fx of [-11, -4, 4, 11]) {
    ctx.beginPath();
    ctx.moveTo(fx - 3, eyeY + 21);
    ctx.lineTo(fx + 3, eyeY + 21);
    ctx.lineTo(fx, eyeY + 29);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  rr(ctx, x - w / 2, y, w, 20, 10);
  ctx.fillStyle = 'rgba(24,11,18,0.85)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x - w / 2 + 2, y + 2, Math.max(16, (w - 4) * frac), 16, 8);
    ctx.fillStyle = frac > 0.35 ? '#57a773' : '#e23b2e';
    ctx.fill();
  }
  text(ctx, hp + ' / ' + maxHp, x, y + 11, 15, '#fff', 'center', '800');
  if (block > 0) {
    ctx.beginPath();
    ctx.arc(x - w / 2 - 4, y + 10, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#2e8f86';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff3d6';
    ctx.stroke();
    text(ctx, String(block), x - w / 2 - 4, y + 11, 15, '#fff', 'center', '900');
  }
}

function statusChips(ctx, x, y, chips) {
  let cx = x;
  for (const chip of chips) {
    if (!chip) continue;
    const w = 30 + chip.length * 9;
    rr(ctx, cx - w / 2, y, w, 26, 13);
    ctx.fillStyle = 'rgba(24,11,18,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,196,83,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, chip, cx, y + 14, 15, PAL.cream, 'center', '700');
    cx += w + 8;
  }
}

const INTENT_VIEW = {
  atk: (v) => ['⚔️ ' + v, '#ff6b5e', 'will attack for ' + v],
  def: (v) => ['🛡️ ' + v, '#9fd8d2', 'will gain ' + v + ' Block'],
  buff: (v) => ['💪 +' + v, '#ffd166', 'will gain ' + v + ' Strength'],
  weak: (v) => ['🌀 ' + v, '#b8a9e8', 'will make you Weak'],
  burn: (v) => ['🔥 ' + v, '#ff8c42', 'will set you Burning'],
};

// ---------- screens ----------
function drawTitle(ctx, state, t) {
  drawCook(ctx, 300, 400, t, false);
  // a parade of spirits on the right
  const parade = ['imp', 'fox', 'chef'];
  parade.forEach((id, i) => {
    const fake = { def: { kind: id, color: ['#e2603c', '#f2762e', '#f6c453'][i] }, lunge: 0, flash: 0 };
    drawSpirit(ctx, fake, 900 + i * 130, 430 - (i === 1 ? 60 : 0), t + i * 700, i === 1 ? 1.25 : 1);
  });
  text(ctx, 'EMBER KITCHEN', W / 2, 150, 86, PAL.cream, 'center', '900');
  text(ctx, '24 Recipe Cards · 12 Hungry Spirits · 15 Rooms to the Crater',
    W / 2, 208, 27, PAL.gold, 'center', '800');
  panel(ctx, 330, 238, 620, 108);
  wrap(ctx, 'You are the cook hired to cater the crater feast. Build your deck of recipes, '
    + 'spend stove Heat, read each spirit\'s intent, and climb the volcano room by room. '
    + 'Die, and the mountain keeps your recipes.',
    W / 2, 266, 570, 19, PAL.cream, 26);
  button(ctx, state, W / 2 - 170, 540, 340, 68, '🔥  START THE CLIMB', 'start', null, { size: 27 });
  text(ctx, 'Mouse: click cards & spirits · Keys 1–9 play · E end turn · D deck · H help',
    W / 2, 648, 18, 'rgba(255,243,214,0.85)', 'center', '600');
  if (state.best > 0) {
    text(ctx, 'Best climb so far: room ' + state.best + ' of 15', W / 2, 500, 19, PAL.gold, 'center', '700');
  }
}

function nodePos(node) {
  const x = node.cols === 1 ? W / 2 : 400 + node.col * 240;
  const y = 636 - node.row * 79;
  return { x, y };
}

function drawMap(ctx, state, t) {
  text(ctx, '🗺️ The climb — choose your next room', W / 2, 104, 32, PAL.cream, 'center', '900');
  const canGo = new Set(reachable(state));
  // edges
  for (const row of state.map.rows) {
    for (const node of row) {
      const a = nodePos(node);
      for (const nextId of node.next) {
        const b = nodePos(state.map.byId[nextId]);
        const live = node.id === state.at;
        ctx.strokeStyle = live ? PAL.flame : 'rgba(255,243,214,0.4)';
        ctx.lineWidth = live ? 5 : 3;
        ctx.setLineDash(live ? [] : [7, 8]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 14, b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  for (const row of state.map.rows) {
    for (const node of row) {
      const { x, y } = nodePos(node);
      const here = node.id === state.at;
      const open = canGo.has(node.id);
      const pulse = open ? 1 + Math.sin(t * 0.006) * 0.1 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, node.type === 'boss' ? 42 : 34, 0, Math.PI * 2);
      ctx.fillStyle = here ? PAL.flame : open ? PAL.cream : node.done ? '#6b4a5a' : 'rgba(59,29,58,0.92)';
      ctx.fill();
      ctx.lineWidth = open || here ? 4 : 2;
      ctx.strokeStyle = open ? PAL.ember : PAL.gold;
      ctx.stroke();
      text(ctx, NODE_ICON[node.type], 0, 2, node.type === 'boss' ? 38 : 30, PAL.ink, 'center');
      ctx.restore();
      text(ctx, NODE_LABEL[node.type], x, y + 45, 15,
        open ? PAL.gold : 'rgba(255,243,214,0.75)', 'center', '800');
      if (here) text(ctx, '📍 you', x + 64, y, 17, PAL.flame, 'left', '900');
      if (open) region(state, x - 40, y - 40, 80, 80, 'room', node.id);
    }
  }
  panel(ctx, 24, 548, 300, 154);
  text(ctx, 'Legend', 44, 574, 20, PAL.gold, 'left', '900');
  const legend = ['⚔️ Spirits — fight for gold + a card', '👹 Elite — relic, but brutal',
    '🛒 Shop · 🔥 Rest · ❓ Mystery', '🎁 Cache · 👨‍🍳 The Crater Chef'];
  legend.forEach((line, i) => text(ctx, line, 44, 602 + i * 22, 16, PAL.cream, 'left', '600'));
  drawLog(ctx, state, 956, 548, 300, 154);
}

function drawLog(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  text(ctx, '📜 Kitchen notes', x + 18, y + 24, 18, PAL.gold, 'left', '900');
  let ly = y + 52;
  for (const line of state.log.slice(-4)) {
    const used = wrap(ctx, line, x + 18, ly, w - 32, 15, PAL.cream, 18, 'left');
    ly += used * 18 + 5;
    if (ly > y + h - 12) break;
  }
}

function enemySlots(enemies) {
  const n = enemies.length;
  const spread = n === 1 ? [880] : n === 2 ? [740, 1010] : [660, 880, 1100];
  return enemies.map((enemy, i) => ({ enemy, x: spread[i], y: 316 }));
}

function drawBattle(ctx, state, t) {
  const b = state.battle;
  const node = b.node;
  text(ctx, (node.type === 'boss' ? '👨‍🍳 The Crater — final course'
    : node.type === 'elite' ? '👹 Elite room' : '⚔️ Room ' + (node.row + 1) + ' — spirits ahead')
    + '   ·   Turn ' + b.turn, W / 2, 96, 26, PAL.cream, 'center', '900');
  // player
  drawCook(ctx, 238, 336, t, state.hp <= state.maxHp * 0.3);
  text(ctx, 'You, the Cook', 238, 452, 20, PAL.cream, 'center', '900');
  hpBar(ctx, 238, 468, 190, state.hp, state.maxHp, b.block);
  statusChips(ctx, 140, 496, [
    b.str ? '💪 ' + b.str : null,
    b.weak ? '🌀 weak ' + b.weak : null,
    b.burn ? '🔥 burn ' + b.burn : null,
    b.powers.length ? '✨ ' + b.powers.length + ' power' : null,
  ]);
  // enemies
  const slots = enemySlots(b.enemies);
  state.enemySlots = slots;
  for (const { enemy, x, y } of slots) {
    if (enemy.hp <= 0) {
      text(ctx, '💨', x, y, 54, '#fff', 'center');
      text(ctx, enemy.def.name + ' — served', x, y + 56, 16, 'rgba(255,243,214,0.6)', 'center', '700');
      continue;
    }
    const intent = intentOf(enemy);
    const [label, color] = INTENT_VIEW[intent.k](intent.v + (intent.k === 'atk' ? enemy.str : 0));
    // intent bubble
    rr(ctx, x - 52, y - 212, 104, 40, 20);
    ctx.fillStyle = 'rgba(24,11,18,0.9)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    text(ctx, label, x, y - 191, 22, color, 'center', '900');
    text(ctx, 'intent', x, y - 164, 12, 'rgba(255,243,214,0.7)', 'center', '700');
    const targeted = state.selected !== null;
    if (targeted) {
      ctx.beginPath();
      ctx.arc(x, y - 10, 104 + Math.sin(t * 0.008) * 5, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.flame;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 9]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawSpirit(ctx, enemy, x, y, t, enemy.def.boss ? 1.28 : enemy.def.elite ? 1.14 : 1);
    text(ctx, enemy.def.name, x, y + 114, 20, PAL.cream, 'center', '900');
    hpBar(ctx, x, y + 128, 180, enemy.hp, enemy.maxHp, enemy.block);
    statusChips(ctx, x - 70, y + 154, [
      enemy.burn ? '🔥 ' + enemy.burn : null,
      enemy.vuln ? '💥 vuln ' + enemy.vuln : null,
      enemy.weak ? '🌀 weak ' + enemy.weak : null,
      enemy.str ? '💪 ' + enemy.str : null,
    ]);
    region(state, x - 92, y - 130, 184, 260, 'enemy', enemy);
  }
  if (state.selected !== null) {
    text(ctx, '🎯 Choose a spirit for ' + cardName(b.hand[state.selected]) + '  (Esc to cancel)',
      W / 2, 140, 22, PAL.flame, 'center', '900');
  }
  // heat orbs + piles, bottom left
  text(ctx, 'HEAT', 58, 544, 16, PAL.gold, 'left', '900');
  const maxHeat = Math.max(3, b.heat);
  for (let i = 0; i < maxHeat; i++) {
    ctx.beginPath();
    ctx.arc(66 + i * 44, 580, 19, 0, Math.PI * 2);
    ctx.fillStyle = i < b.heat ? PAL.ember : 'rgba(59,29,58,0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PAL.ink;
    ctx.stroke();
    text(ctx, i < b.heat ? '🔥' : '·', 66 + i * 44, 582, 19, '#fff', 'center');
  }
  text(ctx, b.heat + ' energy', 58, 616, 17, PAL.cream, 'left', '800');
  const piles = [
    ['🃏 Deck', b.drawPile.length], ['♻️ Discard', b.discard.length], ['💨 Exhaust', b.exhaust.length],
  ];
  piles.forEach(([label, n], i) => {
    text(ctx, label + ' ' + n, 58, 644 + i * 24, 16, 'rgba(255,243,214,0.9)', 'left', '700');
  });
  // potions
  state.potions.forEach((potion, i) => {
    const x = 1150 - i * 62;
    ctx.beginPath();
    ctx.arc(x, 462, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(246,196,83,0.25)';
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text(ctx, potion.icon, x, 464, 26, '#fff', 'center');
    region(state, x - 26, 436, 52, 52, 'potion', i);
  });
  if (state.potions.length) {
    text(ctx, 'potions (click)', 1150 - (state.potions.length - 1) * 31, 502, 13,
      'rgba(255,243,214,0.75)', 'center', '600');
  }
  // hand
  const hand = b.hand;
  const cw = 148;
  const ch = 206;
  const spacing = hand.length > 1 ? Math.min(152, 680 / (hand.length - 1)) : 0;
  const startX = 688 - ((hand.length - 1) * spacing) / 2 - cw / 2;
  hand.forEach((inst, i) => {
    const x = startX + i * spacing;
    const y = H - ch - 8;
    const affordable = cardCost(inst) <= b.heat;
    drawCard(ctx, state, x, y, cw, ch, inst, {
      lift: true, dim: !affordable, selected: state.selected === i, key: String(i + 1),
    });
    region(state, x, y - 18, cw, ch + 18, 'hand', i);
  });
  if (!hand.length) {
    text(ctx, 'Hand empty — end the turn.', W / 2, H - 90, 22, PAL.cream, 'center', '700');
  }
  button(ctx, state, 1088, 540, 168, 64, 'END TURN ▸', 'endTurn', null, { size: 23 });
  text(ctx, 'E', 1172, 622, 15, 'rgba(255,243,214,0.8)', 'center', '700');
  drawLog(ctx, state, 24, 116, 330, 118);
}

function drawReward(ctx, state, t) {
  const r = state.reward;
  text(ctx, '🎉 Room cleared!', W / 2, 130, 46, PAL.cream, 'center', '900');
  const bits = ['🪙 +' + r.gold + ' gold'];
  if (r.potion) bits.push(r.potion.icon + ' ' + r.potion.name + ' potion');
  if (r.relic) bits.push(r.relic.icon + ' ' + r.relic.name + ' relic');
  panel(ctx, W / 2 - 400, 156, 800, 44, 'rgba(24,11,18,0.85)');
  text(ctx, bits.join('    '), W / 2, 179, 24, PAL.gold, 'center', '800');
  text(ctx, 'Choose one recipe to add to your deck (' + state.deck.length + ' cards):',
    W / 2, 222, 22, PAL.cream, 'center', '700');
  r.cards.forEach((inst, i) => {
    const x = W / 2 - 330 + i * 230;
    drawCard(ctx, state, x, 258, 200, 280, inst, { lift: true, key: String(i + 1) });
    region(state, x, 240, 200, 298, 'rewardCard', i);
  });
  button(ctx, state, W / 2 - 130, 588, 260, 56, 'Skip — keep deck lean', 'skipReward', null,
    { size: 20, fill: PAL.paper });
}

function drawTreasure(ctx, state) {
  const r = state.reward;
  text(ctx, '🎁 A supply cache!', W / 2, 170, 48, PAL.cream, 'center', '900');
  panel(ctx, W / 2 - 330, 230, 660, 210);
  text(ctx, '🪙 +' + r.gold + ' gold', W / 2, 290, 32, PAL.gold, 'center', '900');
  if (r.relic) {
    text(ctx, r.relic.icon + ' ' + r.relic.name, W / 2, 352, 34, PAL.cream, 'center', '900');
    text(ctx, r.relic.text, W / 2, 396, 21, PAL.cream, 'center', '600');
  }
  button(ctx, state, W / 2 - 150, 500, 300, 62, 'Take it and climb ▸', 'skipReward', null, { size: 23 });
}

function drawShop(ctx, state) {
  const shop = state.shop;
  text(ctx, '🛒 The Tortoise Merchant', W / 2, 112, 40, PAL.cream, 'center', '900');
  text(ctx, '"Fresh recipes, fair prices. No refunds, only seconds."   🪙 ' + state.gold,
    W / 2, 152, 21, PAL.gold, 'center', '700');
  shop.cards.forEach((item, i) => {
    const x = 120 + i * 240;
    drawCard(ctx, state, x, 190, 190, 266, item.inst, { lift: true, dim: item.sold });
    if (item.sold) text(ctx, 'SOLD', x + 95, 323, 34, PAL.chili, 'center', '900');
    else {
      button(ctx, state, x + 25, 468, 140, 46, '🪙 ' + item.price, 'buyCard', i,
        { size: 21, disabled: state.gold < item.price });
    }
  });
  // right column: relic, potion, services
  panel(ctx, 880, 190, 330, 324);
  let y = 232;
  if (shop.relic) {
    text(ctx, shop.relic.relic.icon + ' ' + shop.relic.relic.name, 1045, y, 24, PAL.cream, 'center', '900');
    wrap(ctx, shop.relic.relic.text, 1045, y + 32, 290, 17, PAL.cream, 21);
    if (shop.relic.sold) text(ctx, 'SOLD', 1045, y + 74, 22, PAL.chili, 'center', '900');
    else button(ctx, state, 965, y + 52, 160, 44, '🪙 ' + shop.relic.price, 'buyRelic', null,
      { size: 20, disabled: state.gold < shop.relic.price });
    y += 128;
  }
  text(ctx, shop.potion.potion.icon + ' ' + shop.potion.potion.name + ' — ' + shop.potion.potion.text,
    1045, y, 18, PAL.cream, 'center', '700');
  if (shop.potion.sold) text(ctx, 'SOLD', 1045, y + 40, 20, PAL.chili, 'center', '900');
  else button(ctx, state, 965, y + 20, 160, 44, '🪙 ' + shop.potion.price, 'buyPotion', null,
    { size: 20, disabled: state.gold < shop.potion.price || state.potions.length >= 3 });
  y += 92;
  button(ctx, state, 920, y, 250, 46, '🍲 Soup: heal 20 — 🪙 ' + shop.healPrice, 'buyHeal', null,
    { size: 18, fill: PAL.paper, disabled: state.gold < shop.healPrice || state.hp >= state.maxHp });
  button(ctx, state, 120, 560, 340, 54,
    shop.removing ? 'Pick a card below to forget…' : '🗑️ Forget a card — 🪙 ' + shop.removePrice,
    'toggleRemove', null, { size: 19, fill: PAL.paper, disabled: state.gold < shop.removePrice });
  button(ctx, state, 920, 560, 290, 54, 'Leave shop ▸', 'leaveShop', null, { size: 22 });
  if (shop.removing) drawDeckGrid(ctx, state, 'removeCard', 'Click a card to forget it forever');
}

function drawDeckGrid(ctx, state, action, title) {
  ctx.fillStyle = 'rgba(24,11,18,0.93)';
  ctx.fillRect(0, 70, W, H - 70);
  text(ctx, title, W / 2, 112, 30, PAL.cream, 'center', '900');
  const cols = 8;
  const cw = 132;
  const ch = 184;
  state.deck.forEach((inst, i) => {
    const x = 70 + (i % cols) * (cw + 12);
    const y = 150 + Math.floor(i / cols) * (ch + 14);
    if (y + ch > H - 8) return;
    drawCard(ctx, state, x, y, cw, ch, inst, { lift: true });
    region(state, x, y - 18, cw, ch + 18, action, i);
  });
}

function drawRest(ctx, state, t) {
  text(ctx, '🔥 A quiet ledge', W / 2, 140, 46, PAL.cream, 'center', '900');
  drawCook(ctx, W / 2, 360, t, false);
  text(ctx, 'The wok cools. Steam, stars, and a moment to breathe.', W / 2, 500, 22, PAL.cream, 'center', '600');
  if (state.restMode === 'upgrade') {
    drawDeckGrid(ctx, state, 'upgradeCard', 'Choose a recipe to perfect (+)');
    button(ctx, state, 40, 84, 150, 48, '◂ Back', 'restBack', null, { size: 20, fill: PAL.paper });
    return;
  }
  const healAmt = Math.round(state.maxHp * 0.3);
  button(ctx, state, W / 2 - 360, 548, 340, 66, '🍲 Eat & sleep: heal ' + healAmt, 'restHeal', null, { size: 23 });
  button(ctx, state, W / 2 + 20, 548, 340, 66, '✨ Perfect a recipe (+)', 'restUpgradeMode', null,
    { size: 23, fill: PAL.gold });
}

function drawEvent(ctx, state) {
  const ev = state.event;
  text(ctx, ev.icon, W / 2, 170, 84, '#fff', 'center');
  text(ctx, ev.title, W / 2, 252, 44, PAL.cream, 'center', '900');
  panel(ctx, W / 2 - 430, 292, 860, 104);
  wrap(ctx, ev.text, W / 2, 322, 800, 21, PAL.cream, 28);
  ev.choices.forEach((choice, i) => {
    button(ctx, state, W / 2 - 360, 428 + i * 78, 720, 62,
      (i + 1) + '.  ' + choice.label, 'eventChoice', i, { size: 22, fill: PAL.paper });
  });
}

function drawOver(ctx, state, t) {
  text(ctx, state.won ? '👑 FEAST OF THE CRATER' : '💀 THE MOUNTAIN KEEPS YOUR RECIPES',
    W / 2, 170, 52, state.won ? PAL.gold : '#ff6b5e', 'center', '900');
  wrap(ctx, state.message, W / 2, 232, 820, 24, PAL.cream, 32);
  if (state.won) drawCook(ctx, W / 2, 420, t, false);
  panel(ctx, W / 2 - 340, 500, 680, 96);
  text(ctx, 'Rooms climbed: ' + Math.min(15, state.roomsDone || 0) + ' / 15   ·   Spirits served: '
    + state.kills + '   ·   Cards cooked: ' + state.cardsPlayed,
    W / 2, 536, 22, PAL.cream, 'center', '800');
  text(ctx, 'Deck: ' + state.deck.length + ' cards   ·   Relics: ' + state.relics.length
    + '   ·   Gold left: ' + state.gold + '   ·   Seed: ' + state.seed,
    W / 2, 570, 20, PAL.gold, 'center', '700');
  button(ctx, state, W / 2 - 180, 622, 360, 62, '🔥  COOK AGAIN (new seed)', 'restart', null, { size: 24 });
}

function drawOverlay(ctx, state) {
  if (state.overlay === 'deck') {
    drawDeckGrid(ctx, state, 'noop', '🃏 Your deck — ' + state.deck.length + ' recipe cards (D or Esc to close)');
  } else if (state.overlay === 'help') {
    ctx.fillStyle = 'rgba(24,11,18,0.94)';
    ctx.fillRect(0, 70, W, H - 70);
    text(ctx, '🔥 How to cook your way up', W / 2, 126, 38, PAL.cream, 'center', '900');
    const lines = [
      '🔥 Heat is your energy: 3 per turn. Cards cost Heat (top-left orb).',
      '🃏 Click a card (or press 1–9). Attacks then ask you to click a spirit.',
      '👁️ Spirits declare their intent above their heads — plan Block around it.',
      '🛡️ Block absorbs damage, then fades at the start of your next turn.',
      '🔥 Burn ticks at the start of the burning side\'s turn. 💥 Vulnerable = +50% damage taken.',
      '🌀 Weak = 25% less damage dealt. 💪 Strength adds to every attack hit.',
      '🗺️ After each room, pick the next on the map: 15 rooms end at the Crater Chef.',
      '🎁 Elites and caches grant relics. Shops sell cards; rest ledges heal or upgrade (+).',
      '🧴 Click a potion to use it. E ends your turn. D shows your deck. M mutes sound.',
    ];
    lines.forEach((line, i) => text(ctx, line, 190, 190 + i * 46, 22, PAL.cream, 'left', '600'));
    button(ctx, state, W / 2 - 110, 628, 220, 54, 'Back to the climb', 'closeOverlay', null, { size: 21 });
  }
  if (state.tip) {
    panel(ctx, W / 2 - 300, 76, 600, 64, 'rgba(24,11,18,0.95)');
    text(ctx, state.tip.icon + ' ' + state.tip.name + ' — ' + state.tip.text,
      W / 2, 108, 20, PAL.cream, 'center', '700');
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    let x = 238;
    let y = 300;
    if (f.anchor !== 'player' && state.enemySlots) {
      const slot = state.enemySlots.find((s) => s.enemy === f.anchor);
      if (slot) { x = slot.x; y = slot.y - 90; }
    }
    const rise = f.age * 62;
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.15);
    text(ctx, f.text, x + f.dx, y - rise, 30, f.color, 'center', '900');
    ctx.globalAlpha = 1;
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state, t) {
    const sx = canvas.width / W;
    const sy = canvas.height / H;
    const s = Math.min(sx, sy);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#180b12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(s, 0, 0, s, (canvas.width - W * s) / 2, (canvas.height - H * s) / 2);
    state.viewScale = s;
    state.viewOx = (canvas.width - W * s) / 2;
    state.viewOy = (canvas.height - H * s) / 2;
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    }
    state.regions = [];
    backdrop(ctx, state, t);
    if (state.screen !== 'title') topBar(ctx, state);
    if (state.screen === 'title') drawTitle(ctx, state, t);
    else if (state.screen === 'map') drawMap(ctx, state, t);
    else if (state.screen === 'battle') drawBattle(ctx, state, t);
    else if (state.screen === 'reward') drawReward(ctx, state, t);
    else if (state.screen === 'treasure') drawTreasure(ctx, state);
    else if (state.screen === 'shop') drawShop(ctx, state);
    else if (state.screen === 'rest') drawRest(ctx, state, t);
    else if (state.screen === 'event') drawEvent(ctx, state);
    else if (state.screen === 'over') drawOver(ctx, state, t);
    drawFloaters(ctx, state);
    drawOverlay(ctx, state);
  }

  return { draw };
}
