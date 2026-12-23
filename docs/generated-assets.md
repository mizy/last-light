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

## 2026-12-23 CAH-LL-HY-2330 download audit

The desktop Hunyuan session accepted five free text-to-3D requests (balance 5 → 0; no paid amount; the page did not expose separate API job IDs). Four additional personal-library candidates were also downloaded, for 14 GLBs and 14 previews total. All 14 GLBs passed local GLB 2.0 parsing, had one mesh/material and three embedded images, and had hashes distinct from the ten models already in this repository.

These files remain in `~/Downloads/Last-Light-CAH-LL-HY-2330` pending rights review. The web app's applicable output license was not captured and the public Hunyuan 3D product documentation does not establish it, so no file was copied into `public/` or registered for runtime use. The four visually suitable new outputs below are high density (about 2 million triangles each) and need decimation before gameplay use. The generated male survivor is standing and does not meet the requested placeable/lying pose; it remains a download-only candidate.

| Asset | Hunyuan asset ID | Free balance | Downloaded GLB | Bytes | Triangles | SHA-256 | Preview |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| Water purification pump group | `f78e5e970d284379b9d6c74605d8204a-0-380c77ad-c720-4fae-9a77-c758d625` | 5 → 4 | `pump.glb` | 61,711,444 | 1,994,614 | `598201ced53633f9c8c3e2ec4ac091e8eea501387552dc80f2a627e5fd0f2dfb` | `pump.png` |
| Male wounded survivor (standing; unsuitable pose) | `f78e5e970d284379b9d6c74605d8204a-0-be11c639-8ffc-4b14-8a0e-231aa0d9` | 4 → 3 | `male.glb` | 59,047,756 | 1,999,486 | `661cb15e13e0ba4210c893c768145bf33db652cd13c8214dd787815800a7840a` | `male.png` |
| Female wounded survivor | `f78e5e970d284379b9d6c74605d8204a-0-0cacf56c-dae6-4e4e-8eb8-28d39edc` | 3 → 2 | `female.glb` | 59,820,536 | 1,991,332 | `c528cc05e09d327e0ca2c4c68f1ea41fbeda00b7a1ce27ddc2a3a38011be68eb` | `female.png` |
| Emergency generator | `f78e5e970d284379b9d6c74605d8204a-0-f6412935-0bcd-4e4a-b5c2-a646848e` | 2 → 1 | `generator.glb` | 60,224,976 | 1,993,832 | `f6a23bdf5ce9fc96244fcd7da70e001a50df2ab8ef0f627819070f3f36d2ca57` | `generator.png` |
| Rescue sled | `f78e5e970d284379b9d6c74605d8204a-0-000d4af0-80c5-4299-9aa8-40ae530b` | 1 → 0 | `sled.glb` | 61,357,840 | 1,987,548 | `dcc4e1e7e4afda9e4fe36e1006332d293d504b511492bd3e7d97c9d07acdfc3c` | `sled.png` |

The complete 14-item inventory, including the nine existing personal-library character candidates and all absolute source paths, preview paths, sizes, hashes and triangle counts, is `~/Downloads/Last-Light-CAH-LL-HY-2330/assets.csv`; the offline preview gallery is `index.html` in the same directory. No API job IDs were shown by the site. The nine existing candidates remain download-only because project ownership and license terms were not independently established.

## 2026-12-24 · M6 本地候选复核

只读复核 `~/Downloads/Last-Light-CAH-LL-HY-2330/assets.csv` 中的 14 个原件，逐一解析 GLB 2.0 JSON 块、索引数、材质、内嵌图像和蒙皮，核对文件字节与 SHA-256。五个新增作品同时核对上表资产 ID 和摘要。原件合计 781,529,292 字节、22,381,704 三角面，14 个摘要彼此不同。每件一材质、三张内嵌图，均无蒙皮。资产元信息仅有生成器和版本。逐件结果见 `/Users/miaozhuang/Last-Light-1.0-evidence/M6-6e7f409.xd0N0o/audit.json`，复核脚本在同目录的 `audit.py`。

| 候选 | 决定 | 1.0.0 中的表现 |
| --- | --- | --- |
| pump、generator | 无项目输出许可凭证。保留下载件 | `Interior.Motor` 的原创电机、散热环、阀门、指示灯及电柜 |
| sled | 同上 | `Courtyard` 的双滑轨、束带与随队担架 |
| male、female | 同上。男性站姿也不符合床位动作 | `World.PatientBed` 的平卧伤员、包扎、被褥和照护灯 |
| 个人库其余九件 | 归属和许可均未获核实 | `Forms.Walker` 的关节式冬装角色与 `Courtyard.Keeper` 的岗位道具 |

本轮没有加工、减面、烘焙、导入或重新生成候选件，没有新增付费。九个已登记历史角色 GLB 在 `pnpm rigging:check` 中均无绑定。上文的注册与占位模型说明为历史记录，当前生产构建排除整个 `public/assets`，预缓存也不引用它。无新外部音频、贴图或模型。自制内容的来源及降级路径见根目录 `asset-manifest.md`。
