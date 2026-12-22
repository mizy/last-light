# Last Light · First asset drop

The current slice is a 3D presentation direction. Pixel-art source images and pixel-style character assets are not part of the target visual language; any legacy top-down sprite references are temporary placeholders only. It gives the prototype a readable residential district without introducing unverified third-party licenses.

## Added

| assetId | asset | source | license | status |
| --- | --- | --- | --- | --- |
| `env.camp.platform.v1` | snow camp platform | original procedural | original | in scene |
| `env.camp.tent.v1` | shelter tent and entrance | original procedural | original | in scene |
| `env.camp.firepit.v1` | firepit, ember, point light | original procedural | original | in scene |
| `env.camp.crate.v1` | supply crate | original procedural | original | in scene |
| `env.camp.signal-flag.v1` | white-cloth signal flag | original procedural | original | in scene |
| `env.district.gameplay-effect.v1` | top-down snow residential district scene | generated project asset | project-generated | in 2D demo |
| `env.district.asset-atlas.v1` | top-down buildings, roads, characters, enemies and props atlas | generated project asset | project-generated | reference and future slicing |
| `char.topdown.survivor-sprites.v1` | player, companions, civilian, raider and mutant sprites | generated project asset | project-generated | in 2D demo |
| `env.topdown.building-sprites.v1` | apartment, clinic, cafe, repair, bunker and supermarket sprites | generated project asset | project-generated | in 2D demo |
| `ui.topdown.icon-sheet.v1` | HUD resource and status icons | generated project asset | project-generated | in 2D demo |
| `ui.topdown.interaction.v1` | scene prompt, HUD, interaction markers and mobile controls | original CSS / canvas | original | in 2D demo |

The runtime source is `src/assets/campKit.tsx`. It is intentionally a component kit rather than a baked GLB so the first slice can change proportions and materials quickly. Each group has a stable name and can later be replaced by a GLB without changing the scene contract.

## Still pending

- Eve v2 is a non-pixel Hunyuan 3D API GLB and is now loaded by the runtime. The former Eve v1 from the pixel source remains rejected and archived only.
- Sera and the protagonist now use non-pixel Hunyuan 3D API GLBs and are loaded by the runtime. Lin Zhixia and Xu Xingyao are now also integrated as ready non-pixel Hunyuan GLBs. The two wounded-survivor GLBs remain procedural placeholders.
- Old water station: direct modeled environment set after the first scene layout is accepted.
- Snow, rocks, trees and fire VFX: candidate free assets, license verification required before import.
- Split the generated district image into production-ready tiles and independently controllable sprites.

## Acceptance notes

- `pnpm build` passes.
- No external asset or unverified license was added.
- Runtime sprite assets are copied into `public/` and are used without overwriting the source images in `docs/assets/`. The full gameplay effect image remains a concept reference and is no longer used as the district runtime background.
- The kit keeps metric-ish scene proportions and has named collision-ready groups for the future asset manifest.
- The 2026-12-22 Eve, Sera, protagonist, Lin Zhixia and Xu Xingyao API exports are recorded in `public/assets/generated/characters/manifest.json` with job IDs, 20-credit-per-character free-package consumption, SHA-256, and source/status labels. The runtime registry loads `eve-v2.glb`, `sera-v2.glb`, `protagonist-v2.glb`, `lin-zhixia-v1.glb` and `xu-xingyao-v1.glb`.
