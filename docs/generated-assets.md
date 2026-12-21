# Last Light · First asset drop

The current 2D slice uses a generated top-down scene image as a visual production asset while the interaction and simulation remain data-driven. It gives the prototype a readable residential district without introducing unverified third-party licenses.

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

- Eve, protagonist and Sera now have Hunyuan 3D V3.6 GLBs under `public/assets/generated/characters/glb/`.
- Two wounded survivors are included as small original procedural fallbacks. They are deliberately marked replaceable until a successful remote image-to-3D export is available.
- Old water station: direct modeled environment set after the first scene layout is accepted.
- Snow, rocks, trees and fire VFX: candidate free assets, license verification required before import.
- Split the generated district image into production-ready tiles and independently controllable sprites.

## Acceptance notes

- `pnpm build` passes.
- No external asset or unverified license was added.
- Runtime sprite assets are copied into `public/` and are used without overwriting the source images in `docs/assets/`. The full gameplay effect image remains a concept reference and is no longer used as the district runtime background.
- The kit keeps metric-ish scene proportions and has named collision-ready groups for the future asset manifest.
- The 2026-12-21 character drop is recorded in `public/assets/generated/characters/manifest.json`; every binary has a SHA-256 entry and a source/status label.
