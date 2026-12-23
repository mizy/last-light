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

## 2026-12-22 · 商业化切片收口

- 修复 `src/ui/GameScene.tsx` 的 Hook 顺序错误。`useMemo(createWorldSnapshot)` 现在在标题页和游戏页都按同一顺序执行，点击“开始新游戏”不会再清空页面。
- 修复 `public/sw.js` 的响应缓存副作用。缓存副本使用安全的 `Response.clone()` 路径，缓存失败会被吞掉，不阻断导航或资源响应。
- 增加 `index.html` 的 `mobile-web-app-capable` 元标签，清除 Chrome 对旧版 Apple PWA 元标签的重复提示。
- 真实 Chrome 页面验收完成。桌面截图确认 WebGL 非空，角色、建筑、标签、跟随相机和 HUD 可见。地堡首次事件可打开并推进到下一天，设置面板、减少动效、Esc 暂停/恢复和手动存档反馈均可操作。
- 刷新恢复验证完成。刷新后标题页显示“继续游玩”，继续后显示“已读取存档”，保存的阶段、资源和设置仍然存在。
- Chrome DevTools Responsive 390×844 仿真确认窄屏 AX 树包含四向移动、互动、近战和远程触控按钮。点击移动端“互动”成功打开地堡事件。
- 控制台复查只剩 React DevTools 提示和 Chrome 扩展注入的 `unload` 权限提示。应用自身的 Hook 错误和 service worker `Response body is already used` 错误已消失。
- 实际验证命令通过 `pnpm check`、`pnpm exec tsc --noEmit --pretty false`、`node --check public/sw.js`、`pnpm build`、`git diff --check` 和 `curl -fsS -I http://127.0.0.1:5173/`。内容检查覆盖 96 个流程 ID，资产检查覆盖 8 个 manifest 条目，领域烟测覆盖准备期、避难所、远征、返回、升级、袭扰、第二幕总结和备份恢复。

### 当前限制和风险

- 仓库没有有效的 Storybook 脚本或非空 stories，本轮以真实 Chrome 页面和 DevTools 视口仿真作为视觉验收证据。
- `GameScene` 懒加载 chunk 仍为约 974.53 kB，已与入口 chunk 分离，尚未继续拆分 Three.js、React Three Fiber 和 Drei 运行时。
- `char.eve.v1` 仍保留在公开 manifest 中并标记 `rejected-pixel-source`，两个 wounded survivor 条目是可替换占位资源。资产检查会显式报告这些状态，运行时继续使用程序化降级模型。
- 移动端完整事件流程尚未验证。DevTools 390×844 仅确认触控按钮可见和“互动”能打开地堡事件；最后一个移动事件选项未重新点击，完整事件推进目前只有桌面页面和领域烟测证据，需在后续 `e2e_verify` / `ui_accept` 节点补齐。
- 桌面验收使用当前 Chrome 原生窗口，未固定到 1440×900；网络面板没有独立导出文件。两项证据缺口需在后续 `e2e_verify` / `ui_accept` 节点补齐。

## 2026-12-22 · Review 修复

- `GameScene` 读档不再覆盖 `mode`；标题页存档存在性改为在保存、读取和退出时更新；`visibilitychange` 持久化暂停后的状态；设置保存失败会在标题页和 HUD 提示；`chooseEvent` 在暂停时拒绝推进。
- 新增 `src/domain/content-ids.ts`，领域层不再反向导入 `content`。补登记 `disaster.enter_shelter` 并更新内容清单；`pnpm content:check` 改为按清单分节校验，并扫描领域/UI 运行时 ID，当前覆盖 97/97 个流程 ID（`region.logistics.entrance` 为已登记未引用节点）。
- `storage` 增加枚举与完整字段形状校验并拒绝未来 schema；`tools/check-assets.ts` 改走 `src/assets` 公开入口；物流区快照只投影远征队 `party` 成员；`public/sw.js` 批量缓存改为逐项校验同源与 2xx，并隔离单资源失败。
- 领域烟测新增暂停选择、物流区快照/存档往返、畸形与未来版本存档回退备份断言。
- 实际验证 `pnpm check`、`pnpm exec tsc --noEmit --pretty false`、`node --check public/sw.js`、`pnpm build`、`git diff --check` 均通过。SW 行为烟测确认 404 资源不会阻断整批缓存，跨域 URL 被过滤。生产构建场景 chunk 约 977.89 kB，仍保留体积提示。
- 本轮未在浏览器重跑 UI 主流程；桌面 1440×900 固定、网络导出和移动端完整事件推进仍需在后续 `e2e_verify` / `ui_accept` 节点补齐。

## 2026-12-22 · Review 修复（第二轮）

- 修复 `bunker.upgrade` 资源不足死锁：仅列出可负担升级；全部不可负担时自动进入 `raid` 阶段并保留日志。
- 修复 `shelter1.organize_supplies` 未设置 `signal` 的目标与触发漂移；检查站增加灾后结算与 Eve 事件前置条件。
- 新增 `retreatAfterDefeat` 失败恢复协议与 UI 败退面板（读取存档/结束远征返回地堡安全点），`togglePause` 不再恢复死亡状态；`summary.exit` 改由 UI 保存成功后切回标题。
- 存档校验复用领域公开枚举及内容 ID 集合，补充未知内容 ID 反例；`localStorage` 访问纳入异常边界并返回 `unavailable`。
- 自动存档、安全点、`pagehide`、`visibilitychange` 和手动退出统一处理 `SaveResult` 失败提示。
- 运行时默认角色资产改用 4KB 低模 `protagonist-v1.glb`，NPC 停止自动加载 29-33MB GLB；首屏角色模型请求从约 57MB 降至约 4KB。`GameScene` RAF 状态更新降频至 80ms，移动端方向键支持按住持续移动。
- 实际验证命令：`pnpm check`、`pnpm exec tsc --noEmit --pretty false`、`pnpm build`、`node --check public/sw.js`、`git diff --check`。结果均通过；领域烟测覆盖资源不足升级、整理仓库、提前进入检查站反例、死亡恢复、内容 ID 反例和存储阻断异常。
- 隔离临时 Chrome 配置以 390×844 打开生产构建并点击“开始新游戏”：标题页与游戏 HUD 正常，首屏角色 GLB 只请求 `protagonist-v1.glb`（4,156 bytes），没有自动拉取 29-33MB 的 `*-v2.glb` 或 NPC GLB，控制台错误数为 0。
- 剩余风险：真实移动设备帧率与加载网络面板证据仍需在后续浏览器验收节点取得；`GameScene` 3D chunk 约 983KB 尚未继续拆分。

## 第一章 M1

从 631d77c 冻结本地生成的旧存档，开始时钟、生命周期、街区与画面基线。逐项实测和遗留统一见 docs/last-light-1.0-progress.md。

M1 实现了准备日程与明确休息、三手动槽和安全点、中断与旧档保护、生产离线缓存、车库与取药救援闭环。领域、原主线与生产 Chrome 结果及失败复测详见上述进度文件。全章范围仍分期推进。

## 第一章 M2

基于 512c7fe 冻结模拟存档 tools/fixtures/save-v2.json。`10fac7a` 完成十二处室内、七天准备与护契折返，存档 v3。两局桌面封门并读档，另测模拟触屏、原主线和离线。修复变电站误触、粒子缓冲区和竖屏遮挡后复测通过。证据与遗留统一记在 docs/last-light-1.0-progress.md。

## 第一章 M3

从 74cfa0c 冻结 v3，并对照 vertical-slice-spec 的三日流程、连续收支和四种决定。测试、复测和交接见 docs/last-light-1.0-progress.md。

实现 `e319e64`，0.4.0 / v4。四种决定均经 Chrome 跨日、刷新复验，接纳和拒绝可徒步，接纳线手动读回后可改乘房车。实测修正了缺床按钮定位、折叠床辨识、暖棚遮挡和窄屏室内取景。领域、构建、M1 与 M2 浏览器回归通过。`/Users/miaozhuang/Last-Light-1.0-evidence/M3-74cfa0c.d8wpet/index.html` 汇总证据。真机和性能未测，下一阶段处理三条远征与战斗。仅记录 `stale_daemon`。

## 第一章 M4

从 b46f37d 的 v4 冻结远征中断状态，按三条路线验证往返与回城账目。

实现 `0efca8b`，修复 `ca17ea0`，0.5.0 / v5。三入口、房车与徒步、战斗与撤退、败退重返、回城签收、治疗和升级经过复验。触控复测发现增援犬在工棚拐角来回移动，修复后原快照、100 组增援种子和独立浏览器新游戏均可清场。最终四组 Chrome 报告、90 张截图、17 份 v5 浏览器档与 70 份 v4 复读记录见 `/Users/miaozhuang/Last-Light-1.0-evidence/M4-b46f37d.fNU5SA/index.html` 和 `docs/last-light-1.0-progress.md`。其他敌人仅做领域战斗验证，真机与性能未测。下一步为 M5 实时袭扰和双结局。仅记录 `stale_daemon`。

## 第一章 M5

从 da71fa9 冻结 v5 地堡袭扰前存档。目标为同一前院的实时应对、两种可走访结局与可独立读取的新旧周目。

本地实现 `85369d5`，0.6.0 / v6。两条独立新游戏路线分别守门开放、败退恢复后断电封闭。谈判与触控转移、四人回访、中断、重开和同源双通关档复读均有实走记录。补测车间、营地和实验区，满级警戒下整场用时 34.9、42、34.9 秒。`pnpm check`、隔离 `pnpm build`、类型检查通过。复读 v4–v6 测试档 143 份，七组浏览器报告、248 张截图和失败复测见 `/Users/miaozhuang/Last-Light-1.0-evidence/M5-da71fa9.JbWPUV/index.html`、`docs/last-light-1.0-progress.md`。触控转移报告和端口已核实，生成索引时该组 Node 仍在等待退出。真机、独立后台冻结、自然游玩时长和代表性性能未测。M6 接续终版音画与性能，全章独立验收待执行。仅记录 `stale_daemon`。

## 第一章 M6

基于 6e7f409，在隔离目录建立资产核对、场景对照、存档与帧时间记录。目标为 1.0.0 本地候选。

`e61220f` 完成 1.0.0 本地候选，保留 v6。四景、关节动作、空间音效、按区域加载、离线预取和画质降级已接入。14 个候选 GLB 权属或许可证据不足，使用自制几何。`pnpm check`、两次隔离构建、类型检查和 201 份测试档复读通过。12 组 Chrome 测试留存 299 张截图，含双路线、离线双周目、模拟触控和独立切页冻结。M2 Pro 移动与夜战约 60 fps，28 倍 CPU 限速触发降级时 24.8 fps。Three.js 单包仍有体积提示。真机、扬声器试听及自然时长未测。进度与复测见 `docs/last-light-1.0-progress.md`、`/Users/miaozhuang/Last-Light-1.0-evidence/M6-6e7f409.xd0N0o/index.html`。下一步为独立整章验收。仅记录 `stale_daemon`，未发布。

## 首章复审 1
基线 `9ebf2c7`。处理事件校验、队友在场、归档重试、标题恢复与机组投影。证据目录 `/Users/miaozhuang/Last-Light-1.0-evidence/fix-9ebf2c7.AH9diB/`。

`c6e301f` 修复五项反馈。保持 1.0.0 和存档 v6。`pnpm check`、严格类型、隔离生产构建和 235 份存档复读通过。Chrome 复验营地出面、机组停转、标题与场景恢复、两条归档重试路线及禁网双周目。六组实走 188 张截图、776 次常规响应，故障注入另计。真机、扬声器听感、自然通关时长未测，仍有 Three.js 体积提示。细项及失败复测见 `docs/last-light-1.0-progress.md`。等待独立复审，记录 `stale_daemon`，未重启或发布。

## 首章复审 2
从 f716d3d 复现旧版营地中断与损坏通关槽。独立证据目录 `/Users/miaozhuang/Last-Light-1.0-evidence/fix2-f716d3d.SLUaUH/`。

`e21e7f5` 完成两项存档兼容修复。旧版营地中断按现场重算出面资格，损坏通关槽旁的有效往期档可复用或独立补写。`pnpm check`、两次隔离构建、类型检查、256 份存档复读、原主线、模拟触控及禁网双周目通过。后者使用提示清理前的首构建。详见 `docs/last-light-1.0-progress.md`。真机、听感和自然时长未测。待独立复审。记录 `stale_daemon`，未重启、推送或发布。

### 首章复审 3
基线 e46b361。核对 M4 快照读取及中断损坏后通关归档提示。

`b0fb468` 修复 M4 营地单档迁移和回退提示覆盖。M4 实走产出 `tools/fixtures/save-v5-camp.json`。调整尾声提示位置后，终构建重跑 v5/v6 单档、组合故障、模拟触控、原主线和禁网双周目通过。`pnpm check`、隔离构建、类型检查及 278 份存档复读通过。见 `docs/last-light-1.0-progress.md` 第三轮及[证据](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix3-e46b361.asnS1Q/index.html)。真机、听感及自然时长未测，待独立复审。仅记录 `stale_daemon`，未重启或发布。

### 第一章 UI 修复 1
从 0b78406 复核横屏仓库混战、事件弹层和竖屏北门。

`c6e9e4b` 完成战斗标记、当前与待选目标、触屏提示、事件栏和北门避让。本轮模拟触控两次新游戏通关。终包从两条签收档复演至重开复读，三视口及组合故障定向自测通过。`pnpm check`、严格类型检查和隔离构建通过。详情见 `docs/last-light-1.0-progress.md` 及[截图对照](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix-ui-0b78406.wG9YTq/index.html)。真机、听感及自然时长未测，待 ui_accept 复验。
