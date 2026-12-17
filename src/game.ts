export const STEP_SECONDS = 1 / 60;
export const ENTITY_SCALE = 0.85;
const RING_RADII = [103, 136, 169].map(radius => radius * ENTITY_SCALE);
const SEGMENTS = 12;
const SHIP_RADIUS = 179 * ENTITY_SCALE;
const CANNONBALL_SPEED = 20;

export interface Point { x: number; y: number }
export interface Viewport { width: number; height: number }
export interface Input { left: boolean; right: boolean; thrust: boolean }
export interface Ring { radius: number; angle: number; segments: number[] }
export interface Projectile extends Point { angle: number; age: number }
export interface Explosion extends Point { color: 'blue' | 'yellow'; age: number }
export interface Game {
  viewport: Viewport;
  phase: 'ready' | 'playing' | 'gameover';
  ship: Point & { angle: number; speed: number; respawn: number };
  rings: Ring[];
  bullets: Projectile[];
  cannonball: Projectile | null;
  cannonCooldown: number;
  enemy: { angle: number; respawn: number };
  explosions: Explosion[];
  score: number;
  lives: number;
  spawnSide: number;
}

export function getViewport(width: number, height: number): Viewport {
  const scale = Math.min(Math.max(width, 1) / 800, Math.max(height, 1) / 600);
  return { width: Math.max(width, 1) / scale, height: Math.max(height, 1) / scale };
}

function freshRings(): Ring[] {
  return RING_RADII.map(radius => ({ radius, angle: 0, segments: Array(SEGMENTS).fill(0) }));
}

export function createGame(viewport: Viewport): Game {
  return {
    viewport, phase: 'ready',
    ship: { x: 259, y: 0, angle: Math.PI, speed: 0, respawn: 0 },
    rings: freshRings(), bullets: [], cannonball: null, cannonCooldown: 0,
    enemy: { angle: 0, respawn: 0 }, explosions: [], score: 0, lives: 3, spawnSide: 1,
  };
}

export function startGame(game: Game): Game {
  return { ...createGame(game.viewport), phase: 'playing' };
}

export function fireBullet(game: Game): Game {
  if (game.phase !== 'playing' || game.ship.respawn > 0 || game.bullets.length >= 7) return game;
  return {
    ...game,
    bullets: [...game.bullets, { x: game.ship.x, y: game.ship.y, angle: game.ship.angle, age: 0 }],
  };
}

export function resizeGame(game: Game, viewport: Viewport): Game {
  return { ...game, viewport };
}

function wrap(value: number, size: number): number {
  return ((value + size / 2) % size + size) % size - size / 2;
}

function segmentAt(ring: Ring, point: Point): number {
  const angle = Math.atan2(point.y, point.x) - ring.angle;
  return Math.floor((((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * SEGMENTS);
}

// Find crossings in travel order so an outer ring absorbs an inward shot first.
function circleCrossings(from: Point, to: Point, radius: number): number[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const a = dx * dx + dy * dy;
  if (a === 0) return [];
  const b = 2 * (from.x * dx + from.y * dy);
  const c = from.x * from.x + from.y * from.y - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  const root = Math.sqrt(discriminant);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)].filter(t => t >= 0 && t <= 1);
}

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (from.x + t * dx), point.y - (from.y + t * dy));
}

export function stepGame(previous: Game, input: Input): Game {
  const game = structuredClone(previous);
  const dt = STEP_SECONDS;
  game.explosions = game.explosions.map(explosion => ({ ...explosion, age: explosion.age + dt })).filter(explosion => explosion.age < 0.4);
  game.rings.forEach((ring, index) => { ring.angle += (index % 2 ? 1 : -1) * 1.1 * Math.PI / 180; });
  if (game.phase !== 'playing') return game;

  if (game.ship.respawn > 0) {
    game.ship.respawn = Math.max(0, game.ship.respawn - dt);
    if (game.ship.respawn === 0) {
      game.spawnSide *= -1;
      game.ship = { x: game.spawnSide * 259, y: 0, angle: game.spawnSide > 0 ? Math.PI : 0, speed: 0, respawn: 0 };
    }
  } else {
    game.ship.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 3 * Math.PI / 180;
    if (input.thrust) game.ship.speed = Math.min(game.ship.speed + 0.3, 9);
    game.ship.speed *= 0.98;
    game.ship.x = wrap(game.ship.x + Math.cos(game.ship.angle) * game.ship.speed, game.viewport.width);
    game.ship.y = wrap(game.ship.y + Math.sin(game.ship.angle) * game.ship.speed, game.viewport.height);
    const distance = Math.hypot(game.ship.x, game.ship.y);
    if (distance < SHIP_RADIUS && distance > 0) {
      const normal = Math.atan2(game.ship.y, game.ship.x);
      game.ship.angle = 2 * normal - game.ship.angle + Math.PI;
      game.ship.x = Math.cos(normal) * SHIP_RADIUS;
      game.ship.y = Math.sin(normal) * SHIP_RADIUS;
    }
  }

  if (game.enemy.respawn > 0) {
    game.enemy.respawn = Math.max(0, game.enemy.respawn - dt);
    if (game.enemy.respawn === 0) game.rings = freshRings();
  } else if (game.ship.respawn === 0) {
    const target = Math.atan2(game.ship.y, game.ship.x);
    const delta = Math.atan2(Math.sin(target - game.enemy.angle), Math.cos(target - game.enemy.angle));
    game.enemy.angle += delta * 0.03;
    game.cannonCooldown = Math.max(0, game.cannonCooldown - dt);
    const direction = { x: Math.cos(game.enemy.angle), y: Math.sin(game.enemy.angle) };
    const blocked = game.rings.some(ring => ring.segments[segmentAt(ring, direction)] < 2);
    if (!blocked && !game.cannonball && game.cannonCooldown === 0) {
      game.cannonball = { x: 0, y: 0, angle: game.enemy.angle, age: 0 };
    }
  }

  game.bullets = game.bullets.filter(bullet => {
    const from = { x: bullet.x, y: bullet.y };
    const to = { x: from.x + Math.cos(bullet.angle) * 22, y: from.y + Math.sin(bullet.angle) * 22 };
    const crossings = game.rings.flatMap(ring => circleCrossings(from, to, ring.radius).map(t => ({ ring, t }))).sort((a, b) => a.t - b.t);
    for (const { ring, t } of crossings) {
      const segment = segmentAt(ring, { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      if (ring.segments[segment] < 2) {
        game.score += (ring.segments[segment] + 1) * 10;
        ring.segments[segment]++;
        if (ring.segments.every(status => status === 2)) ring.segments = Array(SEGMENTS).fill(0);
        return false;
      }
    }
    if (game.enemy.respawn === 0 && distanceToSegment({ x: 0, y: 0 }, from, to) < 60 * ENTITY_SCALE) {
      game.enemy.respawn = 4;
      game.explosions.push({ x: 0, y: 0, color: 'yellow', age: 0 });
      return false;
    }
    bullet.x = wrap(to.x, game.viewport.width);
    bullet.y = wrap(to.y, game.viewport.height);
    bullet.age += dt;
    return bullet.age < 25 * dt;
  });

  if (game.cannonball) {
    const from = { x: game.cannonball.x, y: game.cannonball.y };
    const to = { x: from.x + Math.cos(game.cannonball.angle) * CANNONBALL_SPEED, y: from.y + Math.sin(game.cannonball.angle) * CANNONBALL_SPEED };
    game.cannonball.x = to.x;
    game.cannonball.y = to.y;
    if (game.ship.respawn === 0 && distanceToSegment(game.ship, from, to) < 30 * ENTITY_SCALE) {
      game.lives--;
      game.explosions.push({ x: game.ship.x, y: game.ship.y, color: 'blue', age: 0 });
      game.ship.respawn = 4;
      game.cannonball = null;
      game.cannonCooldown = 1;
      if (game.lives === 0) game.phase = 'gameover';
    } else if (Math.abs(to.x) > game.viewport.width / 2 + 20 || Math.abs(to.y) > game.viewport.height / 2 + 20) {
      game.cannonball = null;
      game.cannonCooldown = 1;
    }
  }
  return game;
}
