# 进度记录

## 2026-12-20 · 3D 纵切片

- 读取 `architect_plan`，确认默认入口、领域状态和 R3F 依赖。
- 实际检查命令 `pwd && git rev-parse --show-toplevel && git status --short`，结果为目标仓库且开始时工作区干净。
- 实际检查命令 `pnpm build`，结果通过。Vite 报告主 JS gzip 前约 1,022.85 kB 的体积提示。
- 实际检查命令 `pnpm build-storybook`，结果通过。现有历史 `SettlementScene` Storybook 构建成功。
- 实际检查命令 `curl -fsS -I http://127.0.0.1:5173/`，结果返回 `HTTP/1.1 200 OK`。
- 实际边界检查确认 `src/domain` 没有 Storybook、demoController、React 或 Three 反向依赖。
- 实现程序化 3D 郊区场景、相机跟随、玩家输入、建筑碰撞、交互提示和响应式 HUD。

## 2026-12-20 · 修复收口

- 修复 `district-collision` 按 `DemoState.mode` 复用统一地图边界，物流区恢复到 `x=1550、y=980`。
- 修复建筑碰撞的水平与垂直滑动候选都经过检测，两个候选均碰撞时回退到上一位置。
- 新增 `src/domain/index.ts` 公开入口，并在 README 记录状态动作、碰撞、地图和 `WorldSnapshot` 协议。
- 实际验证 `pnpm build`、`pnpm build-storybook`、`git diff --check`，均完成构建或检查。构建仍报告既有主包体积超过 500 kB 的提示。
- 通过 Bun 领域断言验证物流区边界和建筑角落碰撞反例。精确依赖扫描确认 `src/domain` 没有 Storybook、stories 或 demoController 反向导入。
- 根据 review 修复 `DemoScene.tsx` 的领域依赖，统一从 `src/domain/index.ts` 公开入口导入。
- 将 `WorldSnapshot` 的字段、集合、集合元素和世界坐标声明为只读协议，保持 README 中的只读快照约定。
- 重新执行 `pnpm exec tsc --noEmit --pretty false`、`pnpm build`、`pnpm build-storybook`、`git diff --check`，均通过。HTTP 入口检查返回 `200 OK`。

## 已知验证限制

浏览器访问宿主不可用，`cua.getState()` 返回 `The browser access host is unavailable`，没有可用标签页。因此本轮没有取得真实 WebGL 截图、控制台和网络面板验收证据，生产构建与本地 HTTP 响应已通过。
