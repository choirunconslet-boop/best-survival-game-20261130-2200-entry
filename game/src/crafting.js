// Cinderwild — gathering that leads to crafting that answers the danger.
// Recipes come from CONFIG; this file only checks costs, spends them, and
// places the built thing in the world beside the player.
import { CONFIG } from './config.js';

export const RESOURCE_LABELS = {
  wood: 'Wood',
  stone: 'Stone',
  fiber: 'Fiber',
  berry: 'Berry',
};

export function canAfford(player, recipe) {
  return (
    player.inventory.wood >= recipe.wood &&
    player.inventory.stone >= recipe.stone &&
    player.inventory.fiber >= recipe.fiber &&
    player.inventory.berry >= recipe.berry
  );
}

export function missingText(player, recipe) {
  const parts = [];
  if (player.inventory.wood < recipe.wood) parts.push(`${recipe.wood - player.inventory.wood} more wood`);
  if (player.inventory.stone < recipe.stone) parts.push(`${recipe.stone - player.inventory.stone} more stone`);
  if (player.inventory.fiber < recipe.fiber) parts.push(`${recipe.fiber - player.inventory.fiber} more fiber`);
  if (player.inventory.berry < recipe.berry) parts.push(`${recipe.berry - player.inventory.berry} more berries`);
  return parts.join(', ');
}

export function costText(recipe) {
  const parts = [];
  if (recipe.wood) parts.push(`${recipe.wood} wood`);
  if (recipe.stone) parts.push(`${recipe.stone} stone`);
  if (recipe.fiber) parts.push(`${recipe.fiber} fiber`);
  if (recipe.berry) parts.push(`${recipe.berry} berry`);
  return parts.join(' + ');
}

// Spend the cost and place the structure. Returns a message for the log, or
// null when the player cannot afford it.
export function craft(player, world, key) {
  const recipe = CONFIG.recipes[key];
  if (!recipe) return null;
  if (!canAfford(player, recipe)) return `Need ${missingText(player, recipe)} for ${recipe.label}.`;
  player.inventory.wood -= recipe.wood;
  player.inventory.stone -= recipe.stone;
  player.inventory.fiber -= recipe.fiber;
  player.inventory.berry -= recipe.berry;
  if (key === 'torch') {
    player.torches += 1;
    return 'Torch lit — the night pulls back a little.';
  }
  if (key === 'spear') {
    player.hasSpear = true;
    return 'Wooden Spear crafted — click or Space to strike.';
  }
  // Structures land just in front of the player.
  const angle = player.facing === 1 ? 0 : Math.PI;
  const x = player.x + Math.cos(angle) * 64;
  const y = player.y + Math.sin(angle) * 10;
  const structure = {
    type: key,
    x: Math.max(50, Math.min(CONFIG.worldWidth - 50, x)),
    y: Math.max(50, Math.min(CONFIG.worldHeight - 50, y)),
    hits: key === 'spikes' ? 3 : Infinity,
    spent: false,
    lit: key === 'campfire',
  };
  world.structures.push(structure);
  if (key === 'campfire') return 'Campfire built — its glow keeps wolves at bay.';
  if (key === 'shelter') return 'Shelter built — rest near it to recover health.';
  if (key === 'spikes') return 'Spike Trap set — wolves that step on it bleed.';
  return `${recipe.label} built.`;
}
