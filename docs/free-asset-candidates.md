# Free background asset candidates

The first small replacement pass is now imported. The scene still keeps procedural geometry as a fallback, while the downloaded maps are used on the snow platform and rock mounds.

## Recommended first pass

- [Poly Haven Snow 02](https://polyhaven.com/a/snow_02) — CC0 snow material
- [Poly Haven Rock Ground](https://polyhaven.com/a/rock_ground) — CC0 rocky ground material
- [ambientCG Snow006](https://ambientcg.com/view?id=Snow006) — CC0 snow material
- [ambientCG Rocks001](https://ambientcg.com/view?id=Rocks001) — CC0 rock material
- [Poly Haven Pine Tree 01](https://polyhaven.com/a/pine_tree_01) — CC0 tree model, but too large for the first bundle unless a lower-LOD export is selected

## Imported now

`Snow006` and `Rocks001` 1K JPG packs are stored under `public/assets/source-free/ambientcg` with SHA-256 records. Runtime Color, NormalGL and Roughness maps are copied to `public/assets/textures/ambientcg` and wired into `CampKit`.

## Integration rule

Use the smallest useful download, convert only when needed, and keep the original source URL, license page, asset version, thumbnail and checksum in the manifest. Do not import a 1GB tree just to fill the background of a 10-minute vertical slice.

## Current fallback

`src/assets/campKit.tsx` now includes original low-poly snow mounds and pine silhouettes. They are placeholders with stable `assetId`s and can be replaced by the CC0 candidates without changing the scene contract.
