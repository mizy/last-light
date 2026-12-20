# Last Light · Web 原型

这是一个独立的 Web 游戏原型工作区。当前运行入口是《雪停之前》的 2D 俯视实时玩法 Demo，玩家在灾后郊区住宅小区中移动、搜刮、交涉、战斗并带领同伴行动。主角、同伴和 NPC 共用角色底层，未来可以接入人操控、NPC AI 或 Agent 控制。核心角色的加入必须有契约、恩情或共同经历作为来源。

完整企划见 [`docs/game-design.md`](docs/game-design.md)《雪停之前》完整游戏企划。设计树见 [`docs/design-tree.md`](docs/design-tree.md)，首个可玩版本蓝图见 [`docs/vertical-slice-design.md`](docs/vertical-slice-design.md)，首个可玩版本详细规格见 [`docs/vertical-slice-spec.md`](docs/vertical-slice-spec.md)，首个可玩版本内容实现包见 [`docs/vertical-slice-content.md`](docs/vertical-slice-content.md)，首个可玩版本路线平衡见 [`docs/vertical-slice-balance.md`](docs/vertical-slice-balance.md)，设计冻结审查见 [`docs/design-freeze-review-v0.1.md`](docs/design-freeze-review-v0.1.md)，世界设计见 [`docs/world-design.md`](docs/world-design.md)，核心循环见 [`docs/core-loop.md`](docs/core-loop.md)，经济设计见 [`docs/economy-design.md`](docs/economy-design.md)，角色设计见 [`docs/character-design.md`](docs/character-design.md)，地堡设计见 [`docs/bunker-design.md`](docs/bunker-design.md)，探索设计见 [`docs/exploration-design.md`](docs/exploration-design.md)，敌人设计见 [`docs/enemy-design.md`](docs/enemy-design.md)，故事设计见 [`docs/story-design.md`](docs/story-design.md)，Roguelite 设计见 [`docs/roguelite-design.md`](docs/roguelite-design.md)，表现设计见 [`docs/presentation-design.md`](docs/presentation-design.md)，技术与生产设计见 [`docs/technical-production-design.md`](docs/technical-production-design.md)，设计与开发计划见 [`docs/development-plan.md`](docs/development-plan.md)，待确认决策见 [`docs/design-decisions.md`](docs/design-decisions.md)。

## 快速运行

```bash
pnpm install
pnpm dev
pnpm storybook
```

`pnpm build` 验证生产构建，`pnpm build-storybook` 验证组件文档构建。

## 当前切片

`src/ui/DemoScene.tsx` 是当前 2D 可玩切片。它使用俯视像素场景、角色跟随镜头、生成的郊区住宅区场景资产、实时资源变化、同伴跟随、场景内交互提示、移动端虚拟控制、战斗、远征节点和 Agent 操控接口。旧的 `SettlementScene` 仍保留为历史 Storybook 入口，不是当前游戏主入口。

## 目录协议

- `src/domain` 拥有游戏规则、状态和纯函数，不依赖 React、Storybook 或渲染实现。
- `src/ui` 拥有场景投影和交互编排，只调用 `domain` 的公开类型与函数。
- `src/*.stories.tsx` 只负责 Storybook 入口和展示参数。
- `docs` 记录美术、机制、资产管线和后续验收标准。

## 当前假设

第一版采用严格俯视 2D 像素风作为验证视觉。场景中的生成资产用于确定整体美术方向和 Demo 的可玩画面，后续可逐步拆分成地图瓦片、建筑对象、角色精灵和 UI 图标。字体使用远程 Google Fonts，离线发行前需要把字体转成本地资源。
