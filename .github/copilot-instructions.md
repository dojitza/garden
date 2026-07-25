# Copilot Instructions

- Keep `src/core/` platform-neutral; it must not import browser or Node APIs.
- Browser and terminal adapters must use the same world, simulation, camera, view controller, and pixel renderer. Put shared behaviour in `src/core/` rather than duplicating it in an adapter.
- The browser deploys below `/garden/`; preserve the Vite base path and subpath-safe assets.
- Preserve strict TypeScript, formatting, lint, tests, and both production builds.
- Keep files focused; extract shared helpers and split files approaching 300 lines.
- Rendering is a CPU rasterizer that fills an RGBA framebuffer. The browser presents it on a 2D canvas and the terminal with half-block cells; do not introduce WebGL or GPU rendering.
- Colours come from the ramps in `src/core/palette.ts`. Shade by picking ramp steps so the art stays flat and quantized rather than smoothly blended.
