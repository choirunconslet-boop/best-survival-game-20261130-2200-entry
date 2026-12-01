// Cinderwild — everything the eye sees: the valley, its light, the survivor,
// the wolves, and a HUD drawn in the same art as the world. No images anywhere:
// every tree, wolf and flame is canvas paths.
import { CONFIG } from './config.js';
import { clamp, lerp } from './random.js';

// 0 = dawn, 0.5 = noon, 1 = dusk; night is timeOfDay >= 1 in cycle terms.
export function daylightAmount(cycle) {
  // cycle: 0..1 across one full day+night. Day occupies the first dayFrac.
  const dayFrac = CONFIG.dayLength / (CONFIG.dayLength + CONFIG.nightLength);
  if (cycle < dayFrac) {
    const t = cycle / dayFrac;
    return 0.55 + 0.45 * Math.sin(t * Math.PI);
  }
  const t = (cycle - dayFrac) / (1 - dayFrac);
  return lerp(0.16, 0.3, Math.sin(t * Math.PI));
}

export function isNight(cycle) {
  return cycle >= CONFIG.dayLength / (CONFIG.dayLength + CONFIG.nightLength);
}

export function drawWorld(ctx, state, cam, now) {
  const { world, player } = state;
  const light = daylightAmount(state.cycle);
  // Grass: paint the whole viewport in screen space (the camera only shifts
  // the world drawn on top of it).
  ctx.fillStyle = CONFIG.grassBase;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (const tuft of world.grassTufts) {
    if (tuft.x < cam.x - 20 || tuft.x > cam.x + CONFIG.viewWidth + 20) continue;
    if (tuft.y < cam.y - 20 || tuft.y > cam.y + CONFIG.viewHeight + 20) continue;
    ctx.fillRect(tuft.x - cam.x, tuft.y - cam.y, 3 * tuft.s, 6 * tuft.s);
  }
  // Ponds.
  for (const p of world.ponds) {
    ctx.fillStyle = '#3f6d8e';
    ctx.beginPath();
    ctx.ellipse(p.x - cam.x, p.y - cam.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x - cam.x - p.rx * 0.15, p.y - cam.y - p.ry * 0.2, p.rx * 0.55, p.ry * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Berry bushes.
  for (const b of world.bushes) drawBush(ctx, b, cam);
  // Fiber tufts.
  ctx.strokeStyle = '#c9d68a';
  ctx.lineWidth = 2;
  for (const f of world.fibers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 4);
    ctx.lineTo(x - 3, y - 8);
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x, y - 10);
    ctx.moveTo(x + 6, y + 4);
    ctx.lineTo(x + 3, y - 8);
    ctx.stroke();
  }
  // Rocks.
  for (const r of world.rocks) drawRock(ctx, r, cam);
  // Structures (campfire, shelter, spikes) sit on the ground.
  for (const s of world.structures) drawStructure(ctx, s, cam, now);
  // Trees (trunk + pine crown), swaying a touch.
  for (const t of world.trees) drawTree(ctx, t, cam, now);
  // Wolves, then the player on top.
  for (const w of state.wolves) drawWolf(ctx, w, cam, now);
  drawPlayer(ctx, player, cam, now, state);
  // Ember motes drift at night; fireflies in the dusk.
  drawMotes(ctx, state, cam, now);
  // Night darkness, punched through by firelight and the torch.
  drawNightOverlay(ctx, state, cam, light);
}

function drawBush(ctx, b, cam) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.fillStyle = '#3d6b2f';
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.arc(x + 14, y + 6, 14, 0, Math.PI * 2);
  ctx.arc(x - 14, y + 6, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8404a';
  for (let i = 0; i < b.berries; i++) {
    ctx.beginPath();
    ctx.arc(x - 10 + i * 10, y - 4 + (i % 2) * 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, r, cam) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  ctx.fillStyle = '#8b8f96';
  ctx.beginPath();
  ctx.moveTo(x - r.size, y + r.size * 0.5);
  ctx.lineTo(x - r.size * 0.4, y - r.size * 0.7);
  ctx.lineTo(x + r.size * 0.6, y - r.size * 0.5);
  ctx.lineTo(x + r.size, y + r.size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x - r.size * 0.4, y - r.size * 0.7);
  ctx.lineTo(x + r.size * 0.2, y - r.size * 0.6);
  ctx.lineTo(x - r.size * 0.1, y - r.size * 0.1);
  ctx.closePath();
  ctx.fill();
  // Wear: chipped rocks show cracks as hits land.
  if (r.hits < r.maxHits) {
    ctx.strokeStyle = 'rgba(40,40,40,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 8);
    ctx.lineTo(x + 2, y + 2);
    ctx.lineTo(x - 2, y + 10);
    ctx.stroke();
  }
}

function drawTree(ctx, t, cam, now) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  const sway = Math.sin(now / 900 + t.sway) * 2;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 4, y - 6, 8, 26);
  ctx.fillStyle = '#2e5d2a';
  ctx.beginPath();
  ctx.moveTo(x - 26 + sway, y - 4);
  ctx.lineTo(x + sway, y - 62);
  ctx.lineTo(x + 26 + sway, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a7a34';
  ctx.beginPath();
  ctx.moveTo(x - 20 + sway, y - 22);
  ctx.lineTo(x + sway, y - 72);
  ctx.lineTo(x + 20 + sway, y - 22);
  ctx.closePath();
  ctx.fill();
  if (t.hits < t.maxHits) {
    ctx.strokeStyle = 'rgba(255,220,120,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 30);
    ctx.lineTo(x - 2, y - 14);
    ctx.stroke();
  }
}

function drawStructure(ctx, s, cam, now) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (s.type === 'campfire') {
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.arc(x - 12, y + 6, 7, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 6, 7, 0, Math.PI * 2);
    ctx.arc(x, y + 10, 7, 0, Math.PI * 2);
    ctx.fill();
    const flick = Math.sin(now / 110) * 3 + Math.sin(now / 47) * 2;
    ctx.fillStyle = '#e2701d';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 4);
    ctx.quadraticCurveTo(x - 6, y - 26 + flick, x, y - 34 + flick);
    ctx.quadraticCurveTo(x + 6, y - 26 + flick, x + 12, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 4);
    ctx.quadraticCurveTo(x - 2, y - 16 + flick, x, y - 20 + flick);
    ctx.quadraticCurveTo(x + 2, y - 16 + flick, x + 6, y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (s.type === 'shelter') {
    ctx.fillStyle = '#8a6b3f';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16);
    ctx.lineTo(x, y - 34);
    ctx.lineTo(x + 34, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(x - 10, y - 2, 20, 18);
    ctx.strokeStyle = '#3d2f1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16);
    ctx.lineTo(x, y - 34);
    ctx.lineTo(x + 34, y + 16);
    ctx.stroke();
  } else if (s.type === 'spikes' && !s.spent) {
    ctx.fillStyle = '#b8b0a0';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 14 - 6, y + 10);
      ctx.lineTo(x + i * 14, y - 16);
      ctx.lineTo(x + i * 14 + 6, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWolf(ctx, w, cam, now) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  const bob = Math.sin(now / 160 + w.seed) * 2;
  const flash = w.biteFlash > 0;
  ctx.fillStyle = flash ? '#5a3a3a' : '#2b2626';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout.
  ctx.beginPath();
  ctx.arc(x + 24, y - 6 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 14 + bob);
  ctx.lineTo(x + 22, y - 24 + bob);
  ctx.lineTo(x + 27, y - 14 + bob);
  ctx.closePath();
  ctx.fill();
  // Ember eyes — the threat reads at a glance, even in the dark.
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath();
  ctx.arc(x + 27, y - 8 + bob, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = flash ? '#5a3a3a' : '#2b2626';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 24, y + bob);
  ctx.quadraticCurveTo(x - 38, y - 6 + bob, x - 34, y - 16 + bob);
  ctx.stroke();
  // Health ticks above a hurt wolf.
  if (w.health < w.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 20, y - 34 + bob, 40, 5);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(x - 20, y - 34 + bob, 40 * (w.health / w.maxHealth), 5);
  }
}

function drawPlayer(ctx, player, cam, now, state) {
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  const bob = player.moving ? Math.sin(now / 90) * 2 : Math.sin(now / 700) * 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak (the survivor's rust-red hooded cloak).
  ctx.fillStyle = '#a03d2d';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 14);
  ctx.quadraticCurveTo(x - 18, y - 10, x, y - 14);
  ctx.quadraticCurveTo(x + 18, y - 10, x + 14, y + 14);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#7e2f22';
  ctx.beginPath();
  ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + player.facing * 3, y - 15, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Torch in hand, when carried.
  if (player.torches > 0) {
    const tx = x + player.facing * 20;
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + player.facing * 12, y + 2);
    ctx.lineTo(tx, y - 12);
    ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(tx, y - 16, 6 + Math.sin(now / 120) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spear swing arc.
  if (player.swing > 0) {
    const prog = 1 - player.swing / 0.3;
    const ang = -1.2 + prog * 2.4;
    ctx.strokeStyle = 'rgba(230,220,190,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 64, ang - 0.5, ang + 0.5);
    ctx.stroke();
  }
  if (player.hasSpear && player.swing <= 0) {
    ctx.strokeStyle = '#b8b0a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + player.facing * 10, y + 10);
    ctx.lineTo(x + player.facing * 26, y - 22);
    ctx.stroke();
  }
  void bob;
}

function drawMotes(ctx, state, cam, now) {
  // Drifting embers at night, pale fireflies near dusk.
  const night = isNight(state.cycle);
  if (!night && daylightAmount(state.cycle) > 0.5) return;
  ctx.fillStyle = night ? 'rgba(255,120,40,0.8)' : 'rgba(220,255,150,0.7)';
  for (let i = 0; i < 26; i++) {
    const mx = ((i * 173 + now * 0.02) % (CONFIG.viewWidth + 40)) - 20;
    const my = (i * 97 + Math.sin(now / 800 + i) * 30 + 400) % CONFIG.viewHeight;
    ctx.beginPath();
    ctx.arc(mx, my, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The night darkness lives on its own offscreen canvas, so the light holes
// punched into it erase only darkness — never the world painted underneath.
let nightCanvas = null;

function drawNightOverlay(ctx, state, cam, light) {
  const darkness = clamp(1 - light, 0, 1) * 0.78;
  if (darkness < 0.03) return;
  if (!nightCanvas) {
    nightCanvas = document.createElement('canvas');
    nightCanvas.width = CONFIG.viewWidth;
    nightCanvas.height = CONFIG.viewHeight;
  }
  const off = nightCanvas.getContext('2d');
  off.globalCompositeOperation = 'source-over';
  off.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  off.fillStyle = `rgba(8,12,38,${darkness.toFixed(3)})`;
  off.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  // Punch light holes: campfires and the carried torch.
  off.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const s of state.world.structures) {
    if (s.type === 'campfire') holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: 210 });
  }
  if (state.player.torches > 0) holes.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: 150 });
  for (const h of holes) {
    const g = off.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    off.fillStyle = g;
    off.beginPath();
    off.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    off.fill();
  }
  ctx.drawImage(nightCanvas, 0, 0);
}

// ---- HUD ----

export function drawHud(ctx, state) {
  const { player } = state;
  const pad = 16;
  // Top bar.
  ctx.fillStyle = 'rgba(20,26,18,0.82)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, 86);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 86);
  ctx.lineTo(CONFIG.viewWidth, 86);
  ctx.stroke();
  // Day + time dial.
  const night = isNight(state.cycle);
  const dayFrac = CONFIG.dayLength / (CONFIG.dayLength + CONFIG.nightLength);
  const t = night ? (state.cycle - dayFrac) / (1 - dayFrac) : state.cycle / dayFrac;
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Day ${state.day}`, pad, 32);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = night ? '#9db8ff' : '#ffd97a';
  ctx.fillText(night ? '☾ Night — wolves hunt' : '☀ Day — gather & build', pad, 58);
  // Sun/moon arc.
  const cx = 250;
  const cy = 46;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + t * Math.PI;
  const sx = cx + Math.cos(ang) * 24;
  const sy = cy - Math.sin(ang) * 24;
  ctx.fillStyle = night ? '#dfe8ff' : '#ffd97a';
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();
  // Health + hunger bars.
  bar(ctx, 330, 20, 220, 18, player.health / CONFIG.playerMaxHealth, '#c0392b', 'Health');
  bar(ctx, 330, 48, 220, 18, player.hunger / CONFIG.playerMaxHunger, '#d98e32', 'Hunger');
  // Inventory slots.
  const inv = player.inventory;
  const items = [
    ['Wood', inv.wood, '#8a6b3f'],
    ['Stone', inv.stone, '#8b8f96'],
    ['Fiber', inv.fiber, '#c9d68a'],
    ['Berry', inv.berry, '#d8404a'],
  ];
  let ix = 600;
  ctx.font = 'bold 13px Georgia, serif';
  for (const [label, count, color] of items) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(ix, 16, 96, 54);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.strokeRect(ix, 16, 96, 54);
    ctx.fillStyle = color;
    ctx.fillRect(ix + 8, 26, 14, 14);
    ctx.fillStyle = '#f5edd8';
    ctx.fillText(label, ix + 28, 38);
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(String(count), ix + 28, 60);
    ctx.font = 'bold 13px Georgia, serif';
    ix += 104;
  }
  // Score line.
  ctx.fillStyle = '#f5edd8';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Gathered ${player.gathered}  •  Wolves fended ${player.wolvesFended}`, CONFIG.viewWidth - pad, 34);
  ctx.fillText(player.hasSpear ? 'Spear ready — click / Space' : 'No spear yet — craft one [3]', CONFIG.viewWidth - pad, 58);
  ctx.textAlign = 'left';
  // Crafting panel (bottom left).
  drawCraftPanel(ctx, state);
  // Message log (bottom right).
  drawLog(ctx, state);
  // Gather / interact hint near the player.
  if (state.nearest) {
    const names = { tree: 'Chop tree [Click]', rock: 'Mine rock [Click]', bush: 'Pick berries [Click]', fiber: 'Gather fiber [Click]' };
    ctx.fillStyle = 'rgba(20,26,18,0.85)';
    const label = names[state.nearest.type] || 'Interact';
    ctx.font = '15px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    ctx.fillRect((CONFIG.viewWidth - w) / 2, CONFIG.viewHeight - 132, w, 30);
    ctx.fillStyle = '#f5edd8';
    ctx.textAlign = 'center';
    ctx.fillText(label, CONFIG.viewWidth / 2, CONFIG.viewHeight - 111);
    ctx.textAlign = 'left';
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#f5edd8';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`${label} ${Math.round(clamp(frac, 0, 1) * 100)}`, x + w + 8, y + h - 4);
}

function drawCraftPanel(ctx, state) {
  const { player } = state;
  const x = 16;
  const y = CONFIG.viewHeight - 252;
  const w = 330;
  const h = 236;
  ctx.fillStyle = 'rgba(20,26,18,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Craft  —  spend one resource to save another', x + 12, y + 22);
  ctx.font = '13px Georgia, serif';
  let ry = y + 48;
  for (const [key, recipe] of Object.entries(CONFIG.recipes)) {
    const afford = player.inventory.wood >= recipe.wood && player.inventory.stone >= recipe.stone && player.inventory.fiber >= recipe.fiber;
    ctx.fillStyle = afford ? '#f5edd8' : 'rgba(245,237,216,0.45)';
    ctx.fillText(`[${recipe.key}] ${recipe.label}`, x + 12, ry);
    ctx.fillStyle = 'rgba(245,237,216,0.6)';
    const cost = [];
    if (recipe.wood) cost.push(`${recipe.wood} wood`);
    if (recipe.stone) cost.push(`${recipe.stone} stone`);
    if (recipe.fiber) cost.push(`${recipe.fiber} fiber`);
    ctx.fillText(cost.join(' + '), x + 150, ry);
    ry += 20;
    ctx.fillStyle = 'rgba(245,237,216,0.55)';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(recipe.desc, x + 12, ry);
    ctx.font = '13px Georgia, serif';
    ry += 12;
  }
  ctx.fillStyle = 'rgba(245,237,216,0.6)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Eat a berry: [E]  •  Craft: click a row or press its key', x + 12, y + h - 10);
}

function drawLog(ctx, state) {
  const x = CONFIG.viewWidth - 420;
  const y = CONFIG.viewHeight - 120;
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'left';
  let ly = y;
  for (const msg of state.log.slice(-4)) {
    ctx.fillStyle = 'rgba(20,26,18,0.75)';
    const w = ctx.measureText(msg).width + 16;
    ctx.fillRect(x, ly - 16, w, 22);
    ctx.fillStyle = '#f5edd8';
    ctx.fillText(msg, x + 8, ly);
    ly += 26;
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(12,18,10,0.78)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('CINDERWILD', CONFIG.viewWidth / 2, 210);
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Survive the ember night. Gather by day, build by dusk, hold the fire.', CONFIG.viewWidth / 2, 258);
  ctx.font = '18px Georgia, serif';
  const lines = [
    'Move: WASD / arrows      Gather: click a tree, rock, bush or fiber tuft',
    'Craft: keys 1–5 or click the crafting panel      Eat a berry: E',
    'Attack with a spear: click a wolf, or Space      Rest near fire or shelter to heal',
    'Night brings ember wolves. Firelight keeps them back. Survive as many days as you can.',
  ];
  let ly = 330;
  for (const line of lines) {
    ctx.fillText(line, CONFIG.viewWidth / 2, ly);
    ly += 32;
  }
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(state.started ? '' : 'Click or press Enter to begin', CONFIG.viewWidth / 2, 540);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,6,0.8)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5484d';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE EMBERS TOOK YOU', CONFIG.viewWidth / 2, 300);
  ctx.fillStyle = '#f5edd8';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(
    `You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} — ${state.player.gathered} gathered, ${state.player.wolvesFended} wolves fended.`,
    CONFIG.viewWidth / 2,
    360,
  );
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press R to try again', CONFIG.viewWidth / 2, 430);
  ctx.textAlign = 'left';
}
