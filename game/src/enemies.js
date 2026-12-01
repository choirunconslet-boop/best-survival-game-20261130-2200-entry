// Cinderwild — ember wolves, the night threat. They spawn at the map edge when
// night falls, stalk the player, and shy away from lit campfire glow unless the
// player is far from any fire. Spike traps hurt them; a spear drives them off.
import { CONFIG } from './config.js';
import { clamp, dist, makeRng, range } from './random.js';

export function makeWolf(x, y, day) {
  return {
    x,
    y,
    health: CONFIG.wolfHealth + day * 8,
    maxHealth: CONFIG.wolfHealth + day * 8,
    speed: CONFIG.wolfSpeed + Math.min(40, day * 6),
    attackCooldown: 0,
    biteFlash: 0,
    growl: 0,
    seed: Math.random() * Math.PI * 2,
  };
}

export function spawnNightWolves(world, day, rng) {
  const count = Math.min(8, CONFIG.wolvesPerNightBase + day);
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = range(rng, 100, CONFIG.worldWidth - 100); y = 80; }
    else if (edge === 1) { x = range(rng, 100, CONFIG.worldWidth - 100); y = CONFIG.worldHeight - 80; }
    else if (edge === 2) { x = 80; y = range(rng, 100, CONFIG.worldHeight - 100); }
    else { x = CONFIG.worldWidth - 80; y = range(rng, 100, CONFIG.worldHeight - 100); }
    wolves.push(makeWolf(x, y, day));
  }
  return wolves;
}

// A campfire's glow radius: wolves will not willingly enter it.
export function fireGlowRadius(fire) {
  return 210;
}

export function nearFire(structures, x, y, radius) {
  for (const s of structures) {
    if (s.type === 'campfire' && dist(s.x, s.y, x, y) < fireGlowRadius(s) + radius) return s;
    if (s.type === 'shelter' && dist(s.x, s.y, x, y) < 130) return s;
  }
  return null;
}

export function tickWolves(wolves, player, structures, dt, onBite) {
  for (const wolf of wolves) {
    wolf.attackCooldown = Math.max(0, wolf.attackCooldown - dt);
    wolf.biteFlash = Math.max(0, wolf.biteFlash - dt);
    const dPlayer = dist(wolf.x, wolf.y, player.x, player.y);
    // Fire shyness: a wolf inside a campfire's glow backs off toward the edge
    // unless the player is also inside that glow (then it circles, waiting).
    let tx = player.x;
    let ty = player.y;
    for (const s of structures) {
      if (s.type !== 'campfire') continue;
      const dFire = dist(wolf.x, wolf.y, s.x, s.y);
      if (dFire < fireGlowRadius(s) && dPlayer > 130) {
        const away = Math.atan2(wolf.y - s.y, wolf.x - s.x);
        tx = s.x + Math.cos(away) * (fireGlowRadius(s) + 60);
        ty = s.y + Math.sin(away) * (fireGlowRadius(s) + 60);
      }
    }
    const d = dist(wolf.x, wolf.y, tx, ty);
    if (d > 1) {
      wolf.x += ((tx - wolf.x) / d) * wolf.speed * dt;
      wolf.y += ((ty - wolf.y) / d) * wolf.speed * dt;
    }
    wolf.x = clamp(wolf.x, 20, CONFIG.worldWidth - 20);
    wolf.y = clamp(wolf.y, 20, CONFIG.worldHeight - 20);
    // Spike traps bite back.
    for (const s of structures) {
      if (s.type === 'spikes' && s.hits > 0 && dist(wolf.x, wolf.y, s.x, s.y) < 46) {
        wolf.health -= 26 * dt * 4;
        s.hits -= dt * 2;
        if (s.hits <= 0) s.spent = true;
      }
    }
    // Bite when close to the player.
    if (dPlayer < 42 && wolf.attackCooldown <= 0) {
      wolf.attackCooldown = CONFIG.wolfAttackCooldown;
      wolf.biteFlash = 0.25;
      onBite(CONFIG.wolfDamage);
    }
  }
  return wolves.filter((w) => w.health > 0);
}

// The spear sweep: wolves inside range and in front of the aim take damage.
export function spearHit(wolves, px, py, aimX, aimY) {
  const aim = Math.atan2(aimY - py, aimX - px);
  let hits = 0;
  for (const wolf of wolves) {
    const d = dist(px, py, wolf.x, wolf.y);
    if (d > CONFIG.spearRange) continue;
    const ang = Math.atan2(wolf.y - py, wolf.x - px);
    let diff = Math.abs(ang - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < CONFIG.spearArc) {
      wolf.health -= CONFIG.spearDamage;
      wolf.biteFlash = 0.3;
      // Knockback: the hit drives the wolf away from the player.
      const kb = 90;
      wolf.x += Math.cos(ang) * kb;
      wolf.y += Math.sin(ang) * kb;
      hits++;
    }
  }
  return hits;
}

export function wolfRngForNight(day) {
  return makeRng(9000 + day * 131);
}
