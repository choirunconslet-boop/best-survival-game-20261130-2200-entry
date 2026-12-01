// Cinderwild — the survivor: movement, hunger, health, inventory and the
// actions that spend them. Everything the HUD shows comes from this object.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

export function makePlayer() {
  return {
    x: CONFIG.worldWidth / 2,
    y: CONFIG.worldHeight / 2,
    facing: 1, // -1 left, 1 right
    moving: false,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 0 },
    torches: 0,
    hasSpear: false,
    gatherCooldown: 0,
    attackCooldown: 0,
    swing: 0, // spear swing animation timer
    gatherFlash: 0, // node-hit flash timer
    daysSurvived: 0,
    gathered: 0,
    wolvesFended: 0,
    alive: true,
  };
}

export function movePlayer(player, vx, vy, dt) {
  player.moving = vx !== 0 || vy !== 0;
  if (!player.moving) return;
  player.x = clamp(player.x + vx * CONFIG.playerSpeed * dt, 30, CONFIG.worldWidth - 30);
  player.y = clamp(player.y + vy * CONFIG.playerSpeed * dt, 30, CONFIG.worldHeight - 30);
  if (vx !== 0) player.facing = vx > 0 ? 1 : -1;
}

export function tickNeeds(player, isNight, nearFire, nearShelter, dt) {
  const drain = (isNight ? CONFIG.hungerDrainNight : CONFIG.hungerDrainPerSec) * dt;
  player.hunger = clamp(player.hunger - drain, 0, CONFIG.playerMaxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - CONFIG.starveDamagePerSec * dt, 0, CONFIG.playerMaxHealth);
  } else if (nearFire) {
    player.health = clamp(player.health + CONFIG.campfireHealPerSec * dt, 0, CONFIG.playerMaxHealth);
  } else if (nearShelter) {
    player.health = clamp(player.health + CONFIG.shelterHealPerSec * dt, 0, CONFIG.playerMaxHealth);
  }
  if (player.health <= 0) player.alive = false;
  player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.swing = Math.max(0, player.swing - dt);
  player.gatherFlash = Math.max(0, player.gatherFlash - dt);
}

export function eatBerry(player) {
  if (player.inventory.berry <= 0) return false;
  player.inventory.berry -= 1;
  player.hunger = clamp(player.hunger + CONFIG.berryHunger, 0, CONFIG.playerMaxHunger);
  player.health = clamp(player.health + CONFIG.berryHeal, 0, CONFIG.playerMaxHealth);
  return true;
}

export function addLoot(player, kind, amount) {
  player.inventory[kind] = (player.inventory[kind] || 0) + amount;
  player.gathered += amount;
}
