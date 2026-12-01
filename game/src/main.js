// Cinderwild — the game loop: one state object, one update, one draw.
// ?shot=<name>&seed=<n> freezes a staged moment for screenshots; without it,
// the game plays live: WASD to move, click to gather or strike, 1–5 to craft.
import { CONFIG } from './config.js';
import { makeWorld, nearestNode, removeNode } from './world.js';
import { makeInput, moveVector } from './input.js';
import { makePlayer, movePlayer, tickNeeds, eatBerry, addLoot } from './player.js';
import { spawnNightWolves, tickWolves, spearHit, nearFire, wolfRngForNight } from './enemies.js';
import { craft } from './crafting.js';
import { drawWorld, drawHud, drawTitle, drawGameOver, isNight } from './render.js';
import { makeShotState } from './shots.js';
import { clamp } from './random.js';
import {
  ensureAudio,
  playChop,
  playPickup,
  playCraft,
  playHurt,
  playSwing,
  playWolf,
  playDawn,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);

function resize() {
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
}
resize();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

let state;
if (shotName) {
  state = makeShotState(shotName, shotSeed);
  if (!state) {
    document.getElementById('status').textContent = `Unknown shot: ${shotName}`;
    throw new Error(`Unknown shot: ${shotName}`);
  }
} else {
  state = {
    world: makeWorld(20261130),
    player: makePlayer(),
    wolves: [],
    cycle: 0.08,
    day: 1,
    started: false,
    paused: false,
    log: ['Welcome to Cinderwild.', 'Gather wood and stone before dusk.'],
    nearest: null,
    now: 0,
    camera: { x: 0, y: 0 },
    nightSpawned: false,
  };
}

function log(msg) {
  state.log.push(msg);
  if (state.log.length > 8) state.log.shift();
  document.getElementById('status').textContent = msg;
}

function screenToWorld(mx, my) {
  return { x: mx + state.camera.x, y: my + state.camera.y };
}

function update(dt) {
  const p = state.player;
  if (!state.started || !p.alive || state.paused) return;
  state.now += dt * 1000;

  // Day / night cycle; a new dawn starts a new day, a new night spawns wolves.
  const cycleLen = CONFIG.dayLength + CONFIG.nightLength;
  const prevCycle = state.cycle;
  state.cycle = (state.cycle + dt / cycleLen) % 1;
  if (state.cycle < prevCycle) {
    state.day += 1;
    p.daysSurvived = state.day - 1;
    state.nightSpawned = false;
    playDawn();
    log(`Day ${state.day} dawns — the valley is yours again.`);
  }
  const night = isNight(state.cycle);
  if (night && !state.nightSpawned) {
    state.nightSpawned = true;
    state.wolves = spawnNightWolves(state.world, state.day, wolfRngForNight(state.day));
    playWolf();
    log(`Night falls — ${state.wolves.length} ember wolves hunt.`);
  }
  if (!night && state.wolves.length > 0) {
    state.wolves = [];
    log('Dawn breaks — the wolves melt back into the treeline.');
  }

  // Movement.
  const mv = moveVector(input);
  movePlayer(p, mv.x, mv.y, dt);

  // Needs: hunger, starvation, rest healing.
  const fire = nearFire(state.world.structures, p.x, p.y, 60);
  const shelter = state.world.structures.find((s) => s.type === 'shelter' && Math.hypot(s.x - p.x, s.y - p.y) < 130);
  tickNeeds(p, night, Boolean(fire), Boolean(shelter), dt);
  if (!p.alive) {
    log('The embers took you.');
    return;
  }

  // Nearest gatherable, for the hint and the click.
  state.nearest = nearestNode(state.world, p.x, p.y);

  // Crafting keys 1–5, eat with E.
  for (const k of input.pressedKeys) {
    if (['1', '2', '3', '4', '5'].includes(k)) {
      const key = { 1: 'campfire', 2: 'torch', 3: 'spear', 4: 'shelter', 5: 'spikes' }[k];
      const msg = craft(p, state.world, key);
      if (msg) {
        log(msg);
        if (msg.startsWith('Need ')) playHurt();
        else playCraft();
      }
    }
    if (k === 'e') {
      if (eatBerry(p)) {
        log('Ate a berry — hunger eased.');
        playPickup();
      } else log('No berries to eat — pick a bush.');
    }
    if (k === ' ') {
      swingSpear();
    }
    if (k === 'r' && !p.alive) restart();
  }

  // Mouse click: strike a close wolf, else gather the nearest node.
  if (input.clicked) {
    ensureAudio();
    const w = screenToWorld(input.mouseX, input.mouseY);
    const wolfNear = state.wolves.find((wolf) => Math.hypot(wolf.x - w.x, wolf.y - w.y) < 60);
    if (wolfNear && p.hasSpear) swingSpear(w.x, w.y);
    else gather();
  }
  input.clicked = false;
  input.pressedKeys.clear();

  // Wolves hunt.
  state.wolves = tickWolves(state.wolves, p, state.world.structures, dt, (dmg) => {
    p.health = clamp(p.health - dmg, 0, CONFIG.playerMaxHealth);
    playHurt();
    log('A wolf bit you!');
    if (p.health <= 0) p.alive = false;
  });
  state.wolves = state.wolves.filter((w) => {
    if (w.health <= 0) {
      p.wolvesFended += 1;
      log('Wolf driven off!');
      return false;
    }
    return true;
  });
  // Spent spike traps crumble away.
  state.world.structures = state.world.structures.filter((s) => !s.spent);

  // Camera follows the player.
  state.camera.x = clamp(p.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  state.camera.y = clamp(p.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
}

function swingSpear(aimX, aimY) {
  const p = state.player;
  if (!p.hasSpear || p.attackCooldown > 0 || !p.alive) return;
  p.attackCooldown = CONFIG.spearCooldown;
  p.swing = 0.3;
  playSwing();
  const wx = aimX ?? p.x + p.facing * 80;
  const wy = aimY ?? p.y;
  const hits = spearHit(state.wolves, p.x, p.y, wx, wy);
  if (hits > 0) log(`Spear strike — ${hits} wolf${hits > 1 ? 'ves' : ''} hit.`);
}

function gather() {
  const p = state.player;
  const hit = state.nearest;
  if (!hit || p.gatherCooldown > 0) return;
  p.gatherCooldown = CONFIG.gatherCooldown;
  p.gatherFlash = 0.25;
  playChop();
  const node = hit.node;
  node.hits -= 1;
  if (hit.type === 'tree') {
    addLoot(p, 'wood', 1);
    if (node.hits <= 0) {
      addLoot(p, 'wood', 2);
      removeNode(state.world, hit);
      log('Pine felled: +3 wood.');
    } else log('Chopped pine: +1 wood.');
  } else if (hit.type === 'rock') {
    addLoot(p, 'stone', 1);
    if (node.hits <= 0) {
      addLoot(p, 'stone', 2);
      removeNode(state.world, hit);
      log('Rock broken: +3 stone.');
    } else log('Chipped rock: +1 stone.');
  } else if (hit.type === 'bush') {
    addLoot(p, 'berry', CONFIG.bushBerries);
    removeNode(state.world, hit);
    log(`Picked berries: +${CONFIG.bushBerries}.`);
    playPickup();
  } else if (hit.type === 'fiber') {
    addLoot(p, 'fiber', CONFIG.fiberYield);
    removeNode(state.world, hit);
    log(`Gathered fiber: +${CONFIG.fiberYield}.`);
    playPickup();
  }
}

function restart() {
  const fresh = {
    world: makeWorld(20261130 + state.day),
    player: makePlayer(),
    wolves: [],
    cycle: 0.08,
    day: 1,
    started: true,
    paused: false,
    log: ['A new dawn, a new valley.'],
    nearest: null,
    now: 0,
    camera: { x: 0, y: 0 },
    nightSpawned: false,
  };
  Object.assign(state, fresh);
}

function draw() {
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  if (!state.started && !shotName) {
    // Title over a quiet dawn valley.
    drawWorld(ctx, { ...state, cycle: 0.15 }, state.camera, state.now);
    drawTitle(ctx, state);
    return;
  }
  drawWorld(ctx, state, state.camera, state.now);
  drawHud(ctx, state);
  if (!state.player.alive) drawGameOver(ctx, state);
}

// Title-screen input: any click or Enter begins.
function titleInput() {
  if (state.started || shotName) return;
  if (input.clicked || input.pressedKeys.has('enter')) {
    ensureAudio();
    state.started = true;
    input.clicked = false;
    input.pressedKeys.clear();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  titleInput();
  if (shotName) {
    // Frozen pose: draw once per frame with the fixed clock.
    draw();
  } else {
    update(dt);
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
