import { useEffect, useRef, useState } from 'react';
import { createGame, ENTITY_SCALE, fireBullet, getViewport, resizeGame, startGame, stepGame, STEP_SECONDS } from './game';
import type { Game, Input } from './game';
import './App.css';

const SHIP_PATH = 'M -16.6 -7.6 L -16.275 -7.575 -8.875 -6.75 -14.35 -15.75 -0.625 -5.8 20.95 -3.35 M 7.9 0.225 L -0.625 -5.8 -8.875 -6.75 -3.8 -0.35 -3.475 -0.175 M -3.8 -0.35 L -16.275 -7.575 M -7.575 8.025 L -3.8 0.975 -14.45 8.75 -7.575 8.025 0.2 6.675 7.7 0.5 M -3.8 0.975 L -2.975 0.375 M 21.325 2.9 L 0.2 6.675 -12.225 16.85 -7.575 8.025';
const EXPLOSION_PATH = 'M 0 0 L -55 -8 M 0 0 L -38 -48 M 0 0 L 6 -60 M 0 0 L 43 -42 M 0 0 L 60 8 M 0 0 L 35 48 M 0 0 L -8 60 M 0 0 L -45 39';

function GameView({ game }: { game: Game }) {
  const { width, height } = game.viewport;
  const copies = [{ x: game.ship.x, y: game.ship.y }];
  const xOffset = game.ship.x < -width / 2 + 20 * ENTITY_SCALE ? width : game.ship.x > width / 2 - 20 * ENTITY_SCALE ? -width : 0;
  const yOffset = game.ship.y < -height / 2 + 20 * ENTITY_SCALE ? height : game.ship.y > height / 2 - 20 * ENTITY_SCALE ? -height : 0;
  if (xOffset) copies.push({ x: game.ship.x + xOffset, y: game.ship.y });
  if (yOffset) copies.push({ x: game.ship.x, y: game.ship.y + yOffset });
  if (xOffset && yOffset) copies.push({ x: game.ship.x + xOffset, y: game.ship.y + yOffset });

  return (
    <svg viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} aria-hidden="true">
      {game.rings.map((ring, ringIndex) => (
        <g key={ring.radius} className={`ring ring-${ringIndex}`} transform={`rotate(${ring.angle * 180 / Math.PI})`}>
          {ring.segments.map((status, index) => {
            const start = index * Math.PI * 2 / ring.segments.length;
            const end = (index + 1) * Math.PI * 2 / ring.segments.length;
            return status < 2 && <line key={index} className={status ? 'hit' : 'unhit'}
              x1={Math.cos(start) * ring.radius} y1={Math.sin(start) * ring.radius}
              x2={Math.cos(end) * ring.radius} y2={Math.sin(end) * ring.radius} />;
          })}
        </g>
      ))}
      {game.enemy.respawn === 0 && (
        <g className="enemy" transform={`rotate(${game.enemy.angle * 180 / Math.PI}) scale(${ENTITY_SCALE})`}>
          <path transform="matrix(1 0 0 1 10.75 -14.85)" d="M-26.7,14.6l-4.8-20.4L-19.2-1l-3.6-15.6L0.5-6.9l8.8,17.2 L-19.2-1l2.5,9.6L16,14.1" />
          <path transform="matrix(1 0 0 -1 10.75 14.65)" d="M-26.7,14.6l-4.8-20.3L-19.2-1l-3.6-15.6L0.5-6.9l8.8,17.1 L-19.2-1l2.5,9.6L16,14.1" />
          <path className="zapper" d="M-21.2-0.5l-4.5,15 M-21.2-0.5l-4.5-15" />
        </g>
      )}
      {game.ship.respawn === 0 && game.phase !== 'gameover' && copies.map((point, index) => (
        <path key={index} className="ship" d={SHIP_PATH} transform={`translate(${point.x} ${point.y}) rotate(${game.ship.angle * 180 / Math.PI}) scale(${ENTITY_SCALE})`} />
      ))}
      {game.bullets.map((bullet, index) => <path key={index} className="bullet" d="M -2 -2 L 2 2 M 2 -2 L -2 2" transform={`translate(${bullet.x} ${bullet.y})`} />)}
      {game.cannonball && <path className="bullet" d="M -5 -5 L 5 5 M 5 -5 L -5 5" transform={`translate(${game.cannonball.x} ${game.cannonball.y})`} />}
      {game.explosions.map((explosion, index) => <path key={index} className={`explosion ${explosion.color}`} d={EXPLOSION_PATH} transform={`translate(${explosion.x} ${explosion.y})`} />)}
    </svg>
  );
}

export default function App() {
  const [game, setGame] = useState(() => createGame(getViewport(window.innerWidth, window.innerHeight)));
  const input = useRef<Input>({ left: false, right: false, thrust: false });

  useEffect(() => {
    let frame = 0;
    let lastTime: number | undefined;
    let accumulator = 0;
    const tick = (time: number) => {
      if (lastTime !== undefined) {
        accumulator += Math.min((time - lastTime) / 1000, 0.1);
        const steps = Math.floor((accumulator + 1e-9) / STEP_SECONDS);
        if (steps > 0) {
          accumulator = Math.max(0, accumulator - steps * STEP_SECONDS);
          const currentInput = { ...input.current };
          setGame(previous => {
            let next = previous;
            for (let i = 0; i < steps; i++) next = stepGame(next, currentInput);
            return next;
          });
        }
      }
      lastTime = time;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const resize = () => setGame(previous => resizeGame(previous, getViewport(window.innerWidth, window.innerHeight)));
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) event.preventDefault();
      if (event.code === 'ArrowLeft') input.current.left = true;
      if (event.code === 'ArrowRight') input.current.right = true;
      if (event.code === 'ArrowUp') input.current.thrust = true;
      if (event.code === 'Space' && !event.repeat) setGame(previous => fireBullet(previous));
    };
    const keyup = (event: KeyboardEvent) => {
      if (event.code === 'ArrowLeft') input.current.left = false;
      if (event.code === 'ArrowRight') input.current.right = false;
      if (event.code === 'ArrowUp') input.current.thrust = false;
    };
    const blur = () => { input.current = { left: false, right: false, thrust: false }; };
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
    };
  }, []);

  return (
    <main className="game">
      <GameView game={game} />
      <div className="score"><span className="vector-text">Score:</span> {String(game.score).padStart(9, '0')}</div>
      <div className="lives"><span className="vector-text">Lives:</span> {game.lives}</div>
      {game.phase !== 'playing' && (
        <div className="overlay">
          {game.phase === 'gameover' && <p>Game over</p>}
          <div className="controls">
            <p>Left / right to rotate</p>
            <p>Up to thrust</p>
            <p>Space to fire</p>
          </div>
          <button type="button" onClick={() => setGame(previous => startGame(previous))}>
            {game.phase === 'gameover' ? 'Play again' : 'Start game'}
          </button>
        </div>
      )}
    </main>
  );
}
