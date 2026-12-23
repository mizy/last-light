# Last Light · Web PWA 技术选型

## 决策

Last Light 是面向浏览器的 Web PWA 游戏，唯一生产运行路径是：

- **WebGPU + Three.js**：负责 3D 场景、角色、材质、光照、相机和渲染；在不支持 WebGPU 的浏览器上提供明确的 WebGL 降级。
- **Rust/WASM**：承载高频、可复现且与 UI 解耦的核心逻辑，例如状态推进、寻路、战斗/物理计算和批量模拟。
- **mz-3d-viewer**：作为 3D 资产与场景查看、检查、离线预览层，不把它当完整游戏引擎。

像素画、纸片角色、2D sprite、Godot 工程、Storybook、独立 demo 页面和第二套运行时渲染入口都不是生产路径，必须删除或标记为历史文档，不能被构建或运行时引用。

## 目录边界

- `src/ui/GameScene.tsx` 是唯一游戏场景入口。
- `src/domain/` 是 TypeScript 领域层；`GameState`、`resetGame` 是正式命名。
- `src/assets/` 和 `public/assets/` 是唯一角色/场景资产入口。
- Rust/WASM 模块接入后放在独立 `wasm/` 包，通过窄接口被领域层调用，不反向依赖 React/Three.js。

## 验收

- PWA 只加载唯一的 3D 游戏入口，不存在 2D/Godot/demo 运行路由。
- 资产 manifest 只包含生产 3D 资产和明确标记的可替换占位资产。
- `pnpm build` 是最低构建门槛；加入 Rust/WASM 后必须同时通过 `wasm-pack build` 或项目约定的 WASM 构建命令。
- `mz-3d-viewer` 的检查能力不能引入第二套游戏渲染栈。
