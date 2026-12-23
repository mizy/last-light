# 《雪停之前》第一章进度

## M1　生命周期、连续时钟与首条街区

本地 main 从 `631d77c` 继续，实施提交 `e932253`，应用与内容 `0.2.0`，存档 v2。实施证据在仓库外 `/Users/miaozhuang/Last-Light-1.0-evidence/M1-631d77c.sXucJw/`，下表使用相对路径。这里只记录 M1 实测，不替代独立审查或整章验收。

| 范围 | 本次结果 | 证据 |
| --- | --- | --- |
| 02　统一时间 | 通过。实时、准备、休息、跨区和事件按绝对分钟结算。选择维修记录耗时 30 分钟，开门、取药、包扎分别 10、15、20 分钟。跨午夜切换准备日，06:00 记净收支，每个边界只报一次。暂停、取消、缺材料、连续等待和灾难截停已测。 | `check.log`、`web-4/daily.png` |
| 02、08　首条街区 | 通过。桌面从地堡步行穿过卷门，查看伤势，去商街取药再返回，包扎值守员后送回家。第 -7 天约 12:06 返家，药品 8 → 10 → 9。关闭卷门碰撞、远距、无药、重复取药或治疗均有反例。调查地图记已知地点，地堡第二盏灯、伤员位置、药柜和道路状态从同一档恢复。 | `web-4/{gate,pharmacy,rescued,map,offline}.png`、`web-4/home-v2.json` |
| 06　标题、设置与暂停 | 通过。新游戏和手动覆盖需确认，可取消。三槽独立写入，回读槽 2，暂停中刷新后快照与手动档状态逐字段相同，自动档未变。设置复用系统字体与原可访问性开关。 | `web-4/{title,pause,slots,restored}.png` |
| 06　旧档与失败 | 领域验证通过。使用 631d77c 生成的 `tools/fixtures/save-v1.json` 只读迁移，入口冲突转移到门前。模拟主档损坏、备份损坏、快照回退、未来版本、迁移失败、禁止存储、主档及备份配额失败。未在真实用户存储制造故障。 | `migrated-v1.json`、`check.log`、`tools/test-m1.ts` |
| 06　过区、战斗与结算 | 通过。出发后刷新恢复物流入口，遭遇三只灰壳犬后再次刷新，独立快照保存敌人和携带物，主档与收费站选择后的安全点一致。另有领域败退、重复结算、退回城区不重刷用例。区域转换同步完成，未模拟浏览器进程在同步写入的指令之间崩溃。 | `web-4/combat.json`、`web-4/combat-resume.png`、`check.log` |
| 06　离线 | 通过。首次在线安装并确认 10 个缓存项，关闭页面，保持同一独立上下文，禁网新开生产路径，恢复存档、GLB 和场景。未测清空缓存后首次离线安装。 | `web-4/report.json`、`web-4/offline.png` |
| 08　原主线 | 通过。Chrome 实际键鼠操作七次准备及休息、灾难回家、无线电、有限援助、徒步到物流、战斗快照后读安全点、潜入、救司机、撤离、入库、净水、迎战、开放、总结。确认重开后通关记录保留。另跑原 P0 领域回归。未用调试坐标或写入浏览器游戏状态。 | `web-4/summary.png`、`web-4/report.json`、`check.log` |
| 07、08　美术基线 | 已实现首条街区。固定跟随相机、程序化低模、药柜与卷门、暖灯和原创主角占位。未接入待授权高模，未完成终版美术、骨骼和音频。 | `asset-manifest.md`、`web-4/home.png`、`web-4/pharmacy.png`、`rigging.log` |
| 06　页面隐藏 | 离线导航离开触发 `pagehide` 和 `visibilitychange hidden`，返回标题继续后暂停，快照原因 visibility，安全点未改。单独切后台冻结未能实测。 | `web-5/pagehide.png`、`web-5/report.json` |
| 08　模拟触屏 | 两种视口都以触摸事件操作卷门、取药、救人、返回地堡、暂停并写槽 1。返家时均仍在第 -7 天，药品 9。 | `web-5/touch-home-390.png`、`web-5/touch-home-844.png` |

### 技术验证与复测

- `pnpm check` 通过，100 个流程 ID，10 个资产登记项，原领域、新 M1 正反例和 P0 均执行。`pnpm rigging:check` 完成审计，9 个被审资产均无绑定。`pnpm build` 在独立 `build-2/` 完成，3D 场景包 1001.34 kB，gzip 277.14 kB，保留 Vite 大包提示。输出在项目外，Vite 不清空目标目录。`baseline.txt`、`check.log`、`rigging.log`、`build-2.log`。
- Chrome 159.0.8154.113，无头隔离配置，生产地址 `http://127.0.0.1:61265/last-light/` 仅测试期间有效。桌面 1440×900，竖屏 390×844 与横屏 844×390 均为模拟。`web-4/report.json` 记录 56 条响应，控制台错误、页面异常、失败请求 0。记录一次 Three.js 上下文释放信息，后续新游戏和离线场景可用。真机和代表性帧率未测。
- 初次 P0 未进入休息分支，已补事件分发。`m1-first.log` 发现旧用例将损坏档留给下一测试，已隔离模拟数据。`m1-second.log` 发现无说话人的对话含 undefined 字段，构造事件时已省去，`m1-third.log` 及综合检查复测通过。
- `web-1` 的标题按钮装饰字符影响无障碍名称，已改纯 CSS 箭头。`web-2` 曾把两个手动槽的时间戳一并比较，改为对照同一槽和独立世界状态。`web-3` 复测主流程通过。截图发现药店标签消失与主角偏暗，修正标牌、材质和 GLB 位置范围后 `web-4` 再测通过。
- `web-touch/report.json` 记录单独冻结的失败尝试。Chrome 测试会话在 CDP 冻结和切测试页时未发出 hidden，未判通过，诊断见 `chrome-lifecycle.txt`、`chrome-focus.txt`。`web-5` 在 `http://127.0.0.1:62203/last-light/` 新增页面离开和完整触屏往返复测，47 条响应，错误与失败请求 0。独立后台冻结、真机切应用留到 M6 复核。
- `node --check public/sw.js`、`node --check tools/test-m1-browser.mjs`、`pnpm exec tsc --noEmit --incremental false --pretty false` 和暂存差异检查通过。删除新文件末尾空行后重建，`build-final/` 的入口与预缓存清单同浏览器实测包一致。用户文件 `tsconfig.tsbuildinfo` 未暂存，SHA-256 一直为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。见 `preflight.log`、`build-final.log` 和 `final.txt`。
- `stale_daemon` 提示仅记录。未操作 CAH 服务，无推送或发布。

### 交接

M2 扩城区、两种准备和灾难夜。M3 扩地堡与角色。M4 扩远征与战斗。M5 扩袭扰和结局。M6 扩美术、声音及性能。以上和全章 E2E、UI、审查、交付均未在本节点验收。当前沿用原切片的灾后节拍和总结，不据此认定首章两条最终路线通过。

## M2　城区、灾前七天与灾难夜

本地 main 实施提交 `10fac7a`，基线 `512c7fe`，应用与内容 `0.3.0`，存档 v3。证据根目录 `/Users/miaozhuang/Last-Light-1.0-evidence/M2-512c7fe.VC5Ud8/`，以下路径均相对该目录。`index.html` 可离线对照同一局、同一站位停电前后的画面。

| 范围 | 实测情况 | 证据 |
| --- | --- | --- |
| 03　七天准备 | 两条桌面路线均从标题新游戏开始，按 -7 至 -1 每天执行准备和显式休息，最后一天接班，到商街等至午夜。另测错过七天安排、无材料、无食物和药品、自然跨午夜。 | `district-final.log`、`check-final.log` |
| 03　护契与封门 | 0 日 00:00 断电，塞拉先入堡，名单缺人。玩家敲铃，在坡道与折返的塞拉会合，下车库，向东开闸，向北协力封门。两局均在 +1 日 06:00 进入地堡结算并可选无线电。提前封门、跳过会合、反向退出和重复结算均有领域反例。 | `district-final/{lean,prepared}-{blackout,escort,passage,seal,home}.png`、`tools/test-m2.ts`（仓库内） |
| 04　地点和通路 | 同一局键鼠进出地堡、车库、药店、住宅楼、物业、河岸水站、超市、咖啡厅、医院、检查站、维修厂和变电站，逐个调查拾取。回地堡前救助值守员。屋顶走住宅到物业，B1 走车库到地堡，双向返回和走廊碰撞另有领域测试。 | `district-final/prepared-{map,roof,warehouse,bag}.png`、`prepared-v3.json`（同目录） |
| 04　地图、耗时与行动 | 路牌提供地点，移动记录走过的道路，目标和地图来自领域投影。准备充分局记录 62 段方向输入，含 9 段冲刺，按住合计约 128 秒。储备局从地堡到商街按键约 4.87 秒，B1 横穿约 3.39 秒，均不含菜单与交互。地图为 1672 × 1200 规划坐标，沿用压缩比例，室内、连桥和地下通道独立切换。 | `district-final/{lean,prepared}-walk.json`。这些是自动化实走记录，不能推断真机性能或玩家通关时长。 |
| 04　交互与日结 | 执行开门、搜索、取消、拾取、装包、入库、用药、交谈、救人、休息、射击和撤退。重按不重复领物资，撤退丢包。缺床日报、加床代价和资源不足有领域用例。 | `district-final/lean-retreat.png`、`check-final.log`、`regression-final/report.json` |
| 06　存档 | 保留 `tools/fixtures/save-v2.json`。v1、v2 只读迁移，测试旧地图墙内重定位、两区标记、旧夜间和已过夜分流、损坏与未来版本保护。搜索、通道中、封门后强刷，前两处保留安全点，最后读手动槽。检查伤势、背包、柜台、雪障、灯光和 HUD 投影。 | `migrated-v1.json`、`migrated-v2.json`、`district-final/*-v3.json`、`check-final.log` |
| 07　固定机位 | 保留 42° 镜头。每局在商街同位置拍摄值守与停电，地面积雪、路灯、药店十字、雪障和绕行路标可辨。准备充分时保留地堡暖灯和值守员，储备局值守员仍在车库。使用自制几何体和已有角色占位，未引入候选高模。 | `district-final/{prepared,lean}-{before,after}.png`、`index.html` |
| 08　切片回归 | 七天准备、封门、伊芙有限援助、物流、战斗中断、返程、升级、袭扰、总结与重开均走通。另测 M1 取药救人、三槽、备份、强刷、在线缓存 10 项后禁网冷开、页面离开恢复，两种移动视口触摸往返。 | `regression-final/report.json`、`regression-final/{combat-resume,offline,summary}.png` |

### 两条路线的停电结算

| 实走路线 | 站位（东、南） | 食物损失 | 水损失 | 电力损失 | 新增伤势 | 后续 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| lean · 调查实验设施、扩仓、工作、联络旧识、忽略线索、暂缓修车、取燃料 | 654、496 | 0 | 4 | 12 | 2 | 电网离线，手摇开闸 25 分钟 |
| prepared · 地堡检查、发电机、采购食物、调查路线、准备药品、修车、加固入口及十二地调查 | 656、496 | 0 | 0 | 2 | 0 | 应急供电，备用钥匙开闸 2 分钟 |

两组均按各自站位前后对照。表中仅列停电瞬间损失，等待和日常消耗另计。动作输入只用键鼠、触屏、可见坐标及按钮，浏览器测试读取隔离上下文中的存档做断言。领域用例可构造边界状态。

### 技术检查及复测

- `pnpm check` 通过。100 个既有流程 ID、12 个地点、15 个城区动作、7 个阶段、10 个资产登记项、领域正反例和 P0 都已执行。`pnpm exec tsc --noEmit --incremental false --pretty false`、两个浏览器脚本与 Service Worker 的 `node --check`、`git diff --check`、暂存检查通过。详见 `check-final.log`、`preflight.log`、`review.log`。
- `pnpm build` 使用仓库外 `LAST_LIGHT_CACHE` 和 `LAST_LIGHT_OUTPUT`。`final/` 经过完整浏览器套件，重复构建 `rebuild/` 的入口与预缓存清单一致。竖屏样式收尾后产物在 `portrait/`，排除入口文件名哈希后游戏 JS 内容一致，已重跑受影响的触控路线。场景包 1033.38 kB，gzip 288.72 kB，仍有 Vite 大包和外部目录不清空提示。见 `final-build.log`、`rebuild.log`、`portrait-build.log`、`css-review.log`。
- 无头 Chrome 159.0.8154.113，隔离上下文，本地生产路径 `/last-light/`。桌面 1440×900，模拟触控 390×844 切换到 844×390。`district-final/report.json` 76 条响应，`regression-final/report.json` 68 条，`touch-final/report.json` 28 条。三轮均无页面异常、失败请求、控制台错误或 WebGL 绘制警告。原主线报告另有一次 Three.js 上下文释放信息、两条页面离开诊断，后续场景正常。共保留 57 张截图。
- 触控实测竖屏地堡开门、取消搜索、刷新后继续、拾取、入库、七天选择和商街会合，切横屏穿过 B1、暂停恢复、开闸封门、手动存读、用药、射击、丢包撤退。`touch-final/touch-{after,passage,seal,retreat}.png`。桌面额外验证十二地点，近战命中和体力不足仅做领域测试。
- 首次浏览器启动在当前 Node 根目录未找到 Playwright，改用本机现有 CLI 对应的模块目录。`regression2.log` 发现南环路误触变电站遭遇，收窄到南门。`district1.log` 的医院北行被实墙挡住，脚本改走东侧通路。`test2.log` 的快照时间早于上一轮自动档，修正测试时间戳。`regression3/report.json` 初测警告暴露粒子数量切换导致顶点缓冲不足，切换时重建粒子并将 WebGL 警告纳入自动失败条件。`district-final/touch-after.png` 的药店标牌曾被损失栏遮挡，调整竖屏样式后复核 `touch-final/touch-after.png`。上述问题已复测。
- 用户原有 `tsconfig.tsbuildinfo` 未暂存，SHA-256 为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。保留 `631d77c` 与 M1 提交。`stale_daemon` 仅记录，未操作服务，未推送或发布。

### 交接

M2 两条准备路径及灾难夜可交给 M3。旧档处于 0 日事件时从停电开始，已过夜的旧档不补扣。午夜仍在室内会转到对应室外入口。当前 12 处采用共用房间布局及分地点陈设，楼层通过楼梯交互切换。独立后台冻结、真机、代表性性能和全章两条最终路线未测。完整地堡经营与人物交给 M3，三条外围远征与战斗交给 M4，袭扰与结局交给 M5，终版美术、音频和性能交给 M6。未作整章验收。
