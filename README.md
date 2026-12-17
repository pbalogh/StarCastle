# Star Castle

Star Castle is a small browser-based arcade game prototype built with React and SVG. It is an experiment in animating and interacting with SVG using React, rather than a finished or production-ready game.

[Play the GitHub Pages demo](https://pbalogh.github.io/StarCastle/).

## Gameplay

Select **Start game** to begin. Use the keyboard:

- **Left / Right arrows** to rotate the ship
- **Up arrow** to thrust
- **Space** to fire

Shoot the rotating, segmented rings; each segment takes two hits to break. The central enemy tracks the ship and fires cannonballs through openings in the rings. A cannonball hit costs a life, and the ship respawns after a short delay. The game starts with three lives and displays a score.

## Run locally

Install Node.js 22.12 or later on a supported release line (22, 24, or 26+) and npm.

```sh
npm ci
npm start
```

Open the URL printed by Vite. Run `npm run build` to type-check and create a production build in `dist/`, `npm run typecheck` to check types, and `npm test` to run the simulation and UI tests. The build uses `/StarCastle/` as its base path for GitHub Pages.

The TypeScript game model owns the simulation and collision rules. A fixed-step animation loop advances it independently of the display refresh rate, and React renders the resulting state. The project no longer uses `micro-emitter` or jQuery.

## Project status and limitations

This is an early prototype. It has basic movement, ring combat, an enemy, scoring, and lives, but does not include enemy mines, levels or progression, pause controls, saved scores, or sound. Gameplay and browser behavior have limited automated test coverage.

Treat it as an educational experiment, not a production-ready game.

## Modernization roadmap

See [ROADMAP.md](ROADMAP.md) for a prioritized list of improvements to bring the prototype toward a maintainable, modern TypeScript and React codebase.
