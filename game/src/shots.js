// Cinderwild — screenshot poses. A ?shot= name in the URL rebuilds the same
// valley from a fixed seed and stages one honest moment of the game, frozen:
// the render loop still draws, but the simulation does not advance, so the
// frame a browser captures is the same every time.
import { CONFIG } from './config.js';
import { makeWorld } from './world.js';
import { makePlayer } from './player.js';
import { makeWolf } from './enemies.js';

function baseState(seed) {
  const world = makeWorld(seed);
  const player = makePlayer();
  return {
    world,
    player,
    wolves: [],
    cycle: 0.12,
    day: 1,
    started: true,
    paused: true,
    log: [],
    nearest: null,
    now: 1200, // fixed clock so fire flicker and sway never vary between shots
    camera: { x: 0, y: 0 },
  };
}

function stageCamp(state, count) {
  const { player, world } = state;
  const spots = [
    { type: 'campfire', dx: 120, dy: -60 },
    { type: 'shelter', dx: -160, dy: 90 },
    { type: 'spikes', dx: 170, dy: 110 },
  ];
  for (let i = 0; i < count; i++) {
    const s = spots[i];
    world.structures.push({
      type: s.type,
      x: player.x + s.dx,
      y: player.y + s.dy,
      hits: s.type === 'spikes' ? 3 : Infinity,
      spent: false,
      lit: s.type === 'campfire',
    });
  }
}

function stageWolves(state, positions) {
  state.wolves = positions.map(([dx, dy], i) => {
    const w = makeWolf(state.player.x + dx, state.player.y + dy, state.day);
    w.seed = i * 1.7;
    return w;
  });
}

// Shot catalogue, in the order shots.json lists them.
export function applyShot(state, name) {
  if (name === 'start') {
    // Morning of day 1: the survivor at the spawn clearing, fresh bars, a few
    // berries already picked, trees and a pond around.
    state.cycle = 0.1;
    state.day = 1;
    state.player.inventory = { wood: 2, stone: 1, fiber: 1, berry: 3 };
    state.log = ['Welcome to Cinderwild.', 'Gather wood and stone before dusk.'];
  } else if (name === 'gather') {
    // Midday: mid-chop on a pine, the pack filling, a campfire already built.
    state.cycle = 0.35;
    state.day = 1;
    state.player.inventory = { wood: 6, stone: 4, fiber: 2, berry: 3 };
    state.player.gathered = 15;
    const tree = state.world.trees.find((t) => Math.hypot(t.x - state.player.x, t.y - state.player.y) < 500);
    if (tree) {
      state.player.x = tree.x - 60;
      state.player.y = tree.y + 30;
      tree.hits = 1;
      state.nearest = { node: tree, type: 'tree' };
      state.player.gatherFlash = 0.2;
    }
    stageCamp(state, 1);
    state.log = ['Chopped pine: +3 wood.', 'Campfire built — its glow keeps wolves at bay.'];
  } else if (name === 'night') {
    // Night 2: three ember wolves close in while the campfire burns and the
    // shelter stands — the threat, the build and the light in one frame.
    state.cycle = 0.72;
    state.day = 2;
    state.player.inventory = { wood: 4, stone: 2, fiber: 3, berry: 2 };
    state.player.torches = 1;
    state.player.hasSpear = true;
    state.player.health = 72;
    state.player.hunger = 58;
    state.player.gathered = 41;
    state.player.wolvesFended = 2;
    stageCamp(state, 3);
    stageWolves(state, [[-190, -120], [230, 60], [120, 220]]);
    state.log = ['Night falls — ember wolves hunt.', 'The fire holds them back.'];
  } else if (name === 'craft') {
    // Dusk of day 2: the crafting panel's work on display — shelter, fire and
    // spikes all built, a wolf prowling the treeline, spear in hand.
    state.cycle = 0.55;
    state.day = 2;
    state.player.inventory = { wood: 9, stone: 5, fiber: 4, berry: 4 };
    state.player.hasSpear = true;
    state.player.health = 88;
    state.player.hunger = 71;
    state.player.gathered = 58;
    state.player.wolvesFended = 3;
    stageCamp(state, 3);
    stageWolves(state, [[-260, -40], [280, 140]]);
    state.log = ['Shelter built — rest near it to recover health.', 'Spike Trap set — wolves that step on it bleed.'];
  } else {
    return false;
  }
  // Camera centres on the player, clamped to the valley.
  const cam = state.camera;
  cam.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, state.player.x - CONFIG.viewWidth / 2));
  cam.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, state.player.y - CONFIG.viewHeight / 2));
  return true;
}

export function makeShotState(name, seed) {
  const state = baseState(seed);
  if (!applyShot(state, name)) return null;
  return state;
}
