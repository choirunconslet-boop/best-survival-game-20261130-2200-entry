// Cinderwild — tuning constants. One place for every number the game balances on,
// so a tweak here retunes the whole survival loop without touching the systems.
export const CONFIG = {
  // World
  worldWidth: 2600,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 800,
  treeCount: 90,
  rockCount: 46,
  bushCount: 34,
  fiberCount: 40,
  pondCount: 3,

  // Player
  playerRadius: 18,
  playerSpeed: 235,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSec: 0.55,
  hungerDrainNight: 0.85,
  starveDamagePerSec: 4,
  campfireHealPerSec: 3,
  shelterHealPerSec: 5,

  // Day / night (seconds)
  dayLength: 75,
  nightLength: 50,

  // Gathering
  interactRange: 78,
  treeWood: 3,
  treeHits: 3,
  rockStone: 3,
  rockHits: 3,
  bushBerries: 2,
  fiberYield: 2,
  gatherCooldown: 0.32,

  // Combat
  spearRange: 92,
  spearArc: 1.9,
  spearDamage: 34,
  spearCooldown: 0.45,
  wolfSpeed: 150,
  wolfHealth: 60,
  wolfDamage: 9,
  wolfAttackCooldown: 0.9,
  wolvesPerNightBase: 2,

  // Crafting recipes: { wood, stone, fiber, berry }
  recipes: {
    campfire: { wood: 5, stone: 3, fiber: 0, berry: 0, label: 'Campfire', key: '1', desc: 'Light + warmth. Wolves keep their distance.' },
    torch: { wood: 2, stone: 0, fiber: 1, berry: 0, label: 'Torch', key: '2', desc: 'Carried light. Night is less dark near you.' },
    spear: { wood: 4, stone: 2, fiber: 0, berry: 0, label: 'Wooden Spear', key: '3', desc: 'Attack wolves: click or Space.' },
    shelter: { wood: 8, stone: 0, fiber: 4, berry: 0, label: 'Shelter', key: '4', desc: 'Restores health while you stand near it.' },
    spikes: { wood: 6, stone: 2, fiber: 0, berry: 0, label: 'Spike Trap', key: '5', desc: 'Hurts wolves that step on it.' },
  },

  // Eating
  berryHunger: 22,
  berryHeal: 4,

  // Look
  grassBase: '#5d7d3a',
  grassDark: '#4c6a30',
  grassLight: '#6f9046',
};
