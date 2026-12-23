# Last Light · First asset drop

The current slice is a 3D presentation direction. Pixel-art source images and pixel-style character assets are not part of the target visual language; legacy sprite references are rejected and are not shipped. It gives the prototype a readable residential district without introducing unverified third-party licenses.

## Added

| assetId | asset | source | license | status |
| --- | --- | --- | --- | --- |
| `env.camp.platform.v1` | snow camp platform | original procedural | original | in scene |
| `env.camp.tent.v1` | shelter tent and entrance | original procedural | original | in scene |
| `env.camp.firepit.v1` | firepit, ember, point light | original procedural | original | in scene |
| `env.camp.crate.v1` | supply crate | original procedural | original | in scene |
| `env.camp.signal-flag.v1` | white-cloth signal flag | original procedural | original | in scene |

The runtime source is `src/ui/GameScene.tsx`; assets are registered in the character manifest and presented through the mz-3d-viewer selection. Procedural geometry remains only for temporary environment placeholders.

## Still pending

- Eve v2, Sera v2, the protagonist v2, Lin Zhixia v1 and Xu Xingyao v1 are non-pixel Hunyuan 3D API GLBs and are registered as the runtime character assets. They remain high-density exports pending decimation/compression.
- The five Hunyuan exports currently contain no GLTF skin, joints or `JOINTS_0` vertex weights. They are therefore **not rig-ready** and cannot be described as animation- or ragdoll-ready. Run `pnpm rigging:check` before any rigging integration. The two wounded-survivor GLBs remain procedural placeholders.
- Old water station: direct modeled environment set after the first scene layout is accepted.
- Snow, rocks, trees and fire VFX: candidate free assets, license verification required before import.
- Replace remaining procedural environment placeholders with licensed or project-owned GLB assets when the visual slice requires them.

## Acceptance notes

- `pnpm build` passes.
- No external asset or unverified license was added.
- Runtime 3D assets are copied into `public/` and are tracked by the manifest. The full gameplay effect image remains a concept reference and is no longer used as the district runtime background.
- The kit keeps metric-ish scene proportions and has named collision-ready groups for the future asset manifest.
- The 2026-12-22 Eve, Sera, protagonist, Lin Zhixia and Xu Xingyao API exports are recorded in `public/assets/generated/characters/manifest.json` with job IDs, 20-credit-per-character free-package consumption, SHA-256, and source/status labels. The runtime registry defaults to the low-poly `protagonist-v1.glb` for the player; heavy `*-v2.glb` / NPC exports stay registered as staged assets and are not auto-loaded.
- `pnpm rigging:check` is an informational gate until a verified skeleton/weight pass is added; current audit result is 0 rigged and 5 unrigged Hunyuan exports.
