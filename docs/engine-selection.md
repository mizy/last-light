# Last Light · Rendering selection

## Decision

Last Light uses **mz-3d-viewer** as the canonical 3D asset and scene viewing layer. Pixel-art, paper/cardboard characters, 2D sprites, Godot experiments, and obsolete demo shells are not production paths.

The game domain remains data-driven TypeScript. Character and environment GLBs are registered in `public/assets/generated/characters/manifest.json`; the viewer layer is responsible for loading, inspecting and presenting those 3D assets.

## Acceptance

- The shipped asset manifest contains only production 3D assets plus explicitly marked replaceable placeholders.
- No runtime route depends on 2D sprite atlases or Storybook/demo scenes.
- `pnpm build` is the minimum build gate.
- Viewer integration must preserve local/offline asset loading and must not reintroduce a second rendering stack without an explicit decision.
