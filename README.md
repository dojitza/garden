# The Quiet Garden

A small cozy pixel-art world that renders the same geometry in a browser and a terminal. The first garden holds a wanderer, a grassy floor, and one still low-poly tree.

**Live:** https://kotarski.dev/garden/

## Controls

| Action     | Browser                          | Terminal                |
| ---------- | -------------------------------- | ----------------------- |
| Move       | `WASD` or arrow keys             | `WASD` or arrow keys    |
| Cycle view | `Space`, `V`, or the view button | `Space` or `V`          |
| Zoom       | `+` / `-`, or the mouse wheel    | `+` / `-`               |
| Quit       | —                                | `Q`, `Esc`, or `Ctrl-C` |

There are three cameras, cycled in order:

- **Overhead** — orthographic straight down, a map of the garden.
- **Isometric** — orthographic at a 45 degree yaw and 30 degree pitch, the classic two-to-one pixel-art angle.
- **Perspective** — a trailing camera that shows the horizon.

Each view has four zoom steps and remembers where you left it. The orthographic
views tighten their frustum; the perspective view walks the camera in. Zooming
all the way into the perspective view arrives at **first person**, where the
camera sits at eye height, the wanderer's body is hidden, and only their shadow
remains on the grass.

All views follow the player and share the same world, geometry, lighting,
collision, and renderer. Movement is always relative to the camera you are
looking through, and the wanderer turns smoothly toward wherever you walk.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run dev
npm run terminal
```

Run the complete quality gate with `npm run check`. Build both targets with `npm run build`; the browser output is written to `dist/`, and the terminal bundle to `dist-cli/garden.mjs`.

## How it renders

There is one CPU rasterizer and no GPU rendering. It fills an RGBA framebuffer, and each front end simply presents that buffer:

- The browser draws it to a small 2D canvas that CSS upscales by a whole number, so every art pixel stays a crisp square.
- The terminal draws two pixel rows per character row using an upper half block with truecolor foreground and background.

The pixel-art look comes from a fixed set of shade ramps rather than smooth lighting:

- `src/core/palette.ts` holds every colour ramp, ordered from shadow to highlight.
- `src/core/render/pixelRenderer.ts` rasterizes triangles with a depth buffer, picks a flat ramp step per fragment, adds blob shadows and banded fog, then darkens silhouette edges into hand-drawn outlines.
- `src/core/render/geometry.ts` projects and clips triangles against the near plane so large surfaces still draw when they straddle the camera.
- `src/core/render/shading.ts` adds grass, bark, and foliage texture plus the ordered dither used for sky bands.

## Architecture

- `src/core/world.ts` builds the deterministic floor, tree, and wanderer, and assembles the scene with its shadow casters.
- `src/core/simulation.ts` implements fixed-step, camera-relative movement, bounds, and tree collision.
- `src/core/cameras.ts` supplies the overhead, isometric, perspective, and first-person cameras, along with the zoom steps for each.
- `src/core/view.ts` holds the shared view controller: the cycle order and the zoom step remembered per view.
- `src/browser/` sizes the canvas, handles keyboard input, and runs the frame loop.
- `src/terminal/` encodes frames as half blocks and drives the ANSI screen.

Three.js is used for geometry and linear algebra only.

## Deployment

Vite builds with the `/garden/` base path. A quality workflow validates pushes and pull requests. After `main` passes, a separate workflow checks out that exact commit and deploys `dist/` to GitHub Pages beneath the existing `kotarski.dev` user-site domain.

## Current scope

This is a local, single-player prototype. There is no persistence, networking, animation, audio, mobile touch control, gardening interaction, or hosted terminal endpoint yet. All art is generated in code; there are no image assets.

MIT licensed.
