import { describe, expect, it } from 'vitest';
import { createGame, fireBullet, getViewport, resizeGame, startGame, stepGame } from './game';
import type { Game, Input } from './game';

const idle: Input = { left: false, right: false, thrust: false };
const viewport = { width: 800, height: 600 };
const playing = () => startGame(createGame(viewport));

function advance(game: Game, steps: number, input = idle): Game {
  for (let i = 0; i < steps; i++) game = stepGame(game, input);
  return game;
}

describe('viewport and input', () => {
  it('scales the same logical area on larger screens and expands for wide screens', () => {
    expect(getViewport(1600, 1200)).toEqual(viewport);
    expect(getViewport(1920, 1080).width).toBeCloseTo(1066.67, 2);
    expect(resizeGame(playing(), getViewport(1920, 1080)).viewport.height).toBe(600);
  });

  it('turns and accelerates only after starting, and wraps at logical edges', () => {
    const ready = createGame(viewport);
    expect(stepGame(ready, { ...idle, thrust: true }).ship.x).toBe(259);
    const moved = advance(playing(), 30, { ...idle, thrust: true });
    expect(moved.ship.x).toBeLessThan(259);
    const game = playing();
    game.ship = { x: 399, y: 250, angle: 0, speed: 9, respawn: 0 };
    expect(stepGame(game, idle).ship.x).toBeLessThan(-390);
  });
});

describe('combat and game lifecycle', () => {
  it('limits bullets and lets the outer ring absorb a shot and award points', () => {
    let game = playing();
    for (let i = 0; i < 10; i++) game = fireBullet(game);
    expect(game.bullets).toHaveLength(7);
    game.bullets = [{ x: 160, y: 0, angle: Math.PI, age: 0 }];
    const next = stepGame(game, idle);
    expect(next.bullets).toHaveLength(0);
    expect(next.rings[2].segments.filter(status => status === 1)).toHaveLength(1);
    expect(next.score).toBe(10);
    expect(game.score).toBe(0);
  });

  it('destroys the enemy through ring gaps and regenerates rings after respawn', () => {
    const game = playing();
    game.rings.forEach(ring => ring.segments.fill(2));
    game.bullets = [{ x: 65, y: 0, angle: Math.PI, age: 0 }];
    const hit = stepGame(game, idle);
    expect(hit.enemy.respawn).toBe(4);
    expect(hit.bullets).toHaveLength(0);
    const respawned = advance(hit, 241);
    expect(respawned.enemy.respawn).toBe(0);
    expect(respawned.rings.every(ring => ring.segments.every(status => status === 0))).toBe(true);
  });

  it('fires through a gap, loses lives on impact, and stays over until restarted', () => {
    const game = playing();
    game.rings.forEach(ring => ring.segments.fill(2));
    expect(stepGame(game, idle).cannonball).not.toBeNull();
    game.lives = 1;
    game.cannonball = { x: 230, y: 0, angle: 0, age: 0 };
    const over = stepGame(game, idle);
    expect(over.lives).toBe(0);
    expect(over.phase).toBe('gameover');
    expect(advance(over, 300).phase).toBe('gameover');
    const restart = startGame(over);
    expect(restart.phase).toBe('playing');
    expect(restart.lives).toBe(3);
    expect(restart.score).toBe(0);
  });

  it('moves enemy fire more slowly while still detecting collisions along its path', () => {
    const game = playing();
    game.cannonball = { x: 0, y: 200, angle: 0, age: 0 };
    expect(advance(game, 10).cannonball?.x).toBeCloseTo(200);
    game.cannonball = { x: 225, y: 0, angle: 0, age: 0 };
    expect(stepGame(game, idle).lives).toBe(2);
  });

  it('respawns after a nonfatal hit and prevents firing during the delay', () => {
    const game = playing();
    game.cannonball = { x: 230, y: 0, angle: 0, age: 0 };
    const hit = stepGame(game, idle);
    expect(hit.lives).toBe(2);
    expect(fireBullet(hit).bullets).toHaveLength(0);
    expect(advance(hit, 241).ship.respawn).toBe(0);
  });
});
