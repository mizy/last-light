# Last Light · Web 原型

这是一个独立的 Web 游戏原型工作区。当前默认入口是《雪停之前》的 Web 3D 第一阶段纵切片，玩家在程序化郊区住宅区中移动、观察建筑和居民，并靠近目标触发现有领域交互。主角、同伴和 NPC 共用角色底层，未来可以接入人操控、NPC AI 或 Agent 控制。

完整企划见 [`docs/game-design.md`](docs/game-design.md)《雪停之前》完整游戏企划。设计树见 [`docs/design-tree.md`](docs/design-tree.md)，首个可玩版本蓝图见 [`docs/vertical-slice-design.md`](docs/vertical-slice-design.md)，首个可玩版本详细规格见 [`docs/vertical-slice-spec.md`](docs/vertical-slice-spec.md)，首个可玩版本内容实现包见 [`docs/vertical-slice-content.md`](docs/vertical-slice-content.md)，首个可玩版本路线平衡见 [`docs/vertical-slice-balance.md`](docs/vertical-slice-balance.md)，设计冻结审查见 [`docs/design-freeze-review-v0.1.md`](docs/design-freeze-review-v0.1.md)，世界设计见 [`docs/world-design.md`](docs/world-design.md)，核心循环见 [`docs/core-loop.md`](docs/core-loop.md)，经济设计见 [`docs/economy-design.md`](docs/economy-design.md)，角色设计见 [`docs/character-design.md`](docs/character-design.md)，地堡设计见 [`docs/bunker-design.md`](docs/bunker-design.md)，探索设计见 [`docs/exploration-design.md`](docs/exploration-design.md)，敌人设计见 [`docs/enemy-design.md`](docs/enemy-design.md)，故事设计见 [`docs/story-design.md`](docs/story-design.md)，Roguelite 设计见 [`docs/roguelite-design.md`](docs/roguelite-design.md)，表现设计见 [`docs/presentation-design.md`](docs/presentation-design.md)，技术与生产设计见 [`docs/technical-production-design.md`](docs/technical-production-design.md)，设计与开发计划见 [`docs/development-plan.md`](docs/development-plan.md)，待确认决策见 [`docs/design-decisions.md`](docs/design-decisions.md)。

## 快速运行

```bash
pnpm install
pnpm dev
```

`pnpm build` 验证生产构建，`pnpm check` 验证内容、资产和领域规则。

## 当前切片

`src/ui/GameScene.tsx` 是当前默认 3D 可玩切片。它使用 React Three Fiber、程序化低模、跟随相机、基础建筑碰撞、空间交互提示、桌面键盘和移动端触控输入。仓库只保留这条 Web 3D 运行时入口。

## 目录协议

- `src/domain` 拥有游戏规则、状态和纯函数，不依赖 `content`、`storage`、React、mz-3d-viewer 或渲染实现。
- `src/domain/index.ts` 是领域公开入口。`src/ui` 通过它调用状态动作、地图数据、碰撞边界和世界投影，避免依赖领域内部文件。
- `src/domain/game-state.ts` 的输入是 `GameState` 与原子动作参数，输出是新的 `GameState`。`GameState` 保存 `schemaVersion`、`contentVersion`、`worldSeed` 和完整世界状态。`movePlayer`、`interact`、`stepSimulation`、`togglePause` 和 `chooseEvent` 都是纯状态变换，副作用由调用方管理。
- `src/domain/district-collision.ts` 提供 `getMapBounds(mode)` 和 `resolvePlayerPosition`。边界协议随 `district` 或 `logistics` 模式变化，建筑碰撞只作用于 `district` 模式，移动失败时保留上一位置。
- `src/domain/district-map.ts` 输出固定郊区的道路、地块与环境物件数据。渲染器只读取这些数据，不写回地图状态。
- `src/domain/world-projection.ts` 接收 `GameState`，输出只读 `WorldSnapshot`，其中包含玩家、建筑、角色的 Three.js 世界坐标和附近交互列表。`district` 模式投影 active 城区角色，`logistics` 模式只投影远征队 `party` 成员。它只负责像素坐标到世界坐标的投影，不改变领域状态。
- `src/content/index.ts` 是内容 ID 的公开入口，再导出 `src/domain/content-ids.ts` 的协议常量与类型。`pnpm content:check` 会校验文档清单、内容登记和领域/UI 运行时 ID，当前覆盖 97 个流程 ID。
- `src/storage/index.ts` 是版本化存档的公开入口，负责 envelope、主存档、备份恢复、完整字段形状校验和损坏结果；拒绝高于当前 schema 的未知版本。`src/settings/index.ts` 负责可访问性设置的读取和保存，保存失败由 UI 提示降级。
- `src/assets/index.ts` 是角色资产的公开入口，`src/assets/manifest.ts` 负责运行时 assetId、URL 和降级状态，`pnpm assets:check` 通过公开入口核对它与公开 manifest。
- `WorldSnapshot.mode` 区分城区和物流区投影，物流区使用独立地图尺寸和道路数据，渲染器不复用城区地块。
- 允许依赖：`content → domain`、`storage → domain`、`ui → domain + storage + settings + assets`；`domain` 不依赖 `content`、`storage` 或 UI。
- `src/ui/GameScene.tsx` 是唯一运行时场景入口，负责基于 Canvas/WebGL 的 React Three Fiber 场景渲染。
- `docs` 记录美术、机制、资产管线和后续验收标准。

## 当前假设

第一阶段采用mz-3d-viewer 驱动的 Web 3D 作为验证视觉。场景物件使用程序化低模，避免引入来源不明的外部模型。字体使用远程 Google Fonts，离线发行前需要把字体转成本地资源。
