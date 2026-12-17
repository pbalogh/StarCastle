# Modernization roadmap

This is a prioritized wish list, not a claim that the prototype currently follows these practices. Tackle the reliability foundations before a broad rewrite.

The project has a TypeScript simulation, fixed-step loop, React UI, Vite build, lockfile, and initial behavior tests. Remaining priorities:

1. **Exercise the game end to end.** Add browser tests across narrow, wide, and tall viewports, including resize during play, firing, collisions, respawn, and game over. Tune the new simulation against the original's feel.
2. **Make releases repeatable.** Run type-checking, tests, and production builds in CI and automate GitHub Pages deployment. Add linting and document supported browsers.
3. **Improve accessibility and input.** Assess keyboard-only play and assistive technology, offer remappable controls and touch input, and evaluate reduced-motion behavior beyond the explosion effect.
4. **Expand the game deliberately.** Consider enemy mines, sound, progression, and saved scores only after the core gameplay is reliable.
