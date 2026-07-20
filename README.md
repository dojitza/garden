# The Quiet Garden

A small shared ASCII world that renders the same geometry in a browser and a terminal. The first garden contains a wanderer, a procedural ground surface, and one still low-poly tree.

**Live:** https://kotarski.dev/garden/

## Controls

| Action      | Browser                          | Terminal                |
| ----------- | -------------------------------- | ----------------------- |
| Move        | `WASD` or arrow keys             | `WASD` or arrow keys    |
| Change view | `Space`, `V`, or the view button | `Space` or `V`          |
| Quit        | —                                | `Q`, `Esc`, or `Ctrl-C` |

The overhead view is orthographic. The perspective view is a lower trailing camera. Both use the same player position, geometry, lighting, collision, and renderer.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run dev
npm run terminal
```

Run the complete quality gate with `npm run check`. Build both targets with `npm run build`; the browser output is written to `dist/`, and the terminal bundle to `dist-cli/garden.mjs`.

## Architecture

- `src/core/world.ts` creates the deterministic floor, tree, and player meshes.
- `src/core/simulation.ts` implements fixed-step, camera-relative movement, bounds, and tree collision.
- `src/core/cameras.ts` supplies overhead orthographic and trailing perspective matrices.
- `src/core/render/` transforms and rasterizes triangles into a z-buffer, lights them, applies ordered dithering, and chooses ASCII glyphs.
- `src/browser/` measures an HTML character grid and writes frames into a `<pre>` element.
- `src/terminal/` draws the same frames with ANSI terminal control sequences.

Three.js is used for geometry and linear algebra only. The visible scene is not rendered with Canvas or WebGL.

## Deployment

Vite builds with the `/garden/` base path. A quality workflow validates pushes and pull requests. After `main` passes, a separate workflow checks out that exact commit and deploys `dist/` to GitHub Pages beneath the existing `kotarski.dev` user-site domain.

## Current scope

This is a local, single-player prototype. There is no persistence, networking, animation, audio, mobile touch control, gardening interaction, or hosted terminal endpoint yet. The monochrome, high-contrast, ordered-dither presentation is inspired by early computer graphics and one-bit adventure games; all assets are generated in code.

MIT licensed.
