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

## M3　地堡经营、救援与人物

本地 `main`，基线 `74cfa0c`，实现 `e319e64`，浏览器脚本收尾 `e6c0d31`，应用及内容 `0.4.0`，存档 v4。证据根目录 `/Users/miaozhuang/Last-Light-1.0-evidence/M3-74cfa0c.d8wpet/`。打开 `index.html` 对照场景、账本与存档，`results.json` 汇总浏览器记录。

### 结果与入口

| 项目 | 实测结论 | 证据与限制 |
| --- | --- | --- |
| 03　首日结算到出发 | 通过。封门后在入口处理第一班，第二班回复、修车或静默，第三班接应，第四班开始可出发。自然经过 05:59、06:00、漏接和暂停走同一时间轴，未处理伤员时检查站不放行。 | `src/domain/shelter.ts`、`game-state.ts`，`check-final.log`、`shelter.log`。提前到站与错过信号用领域测试。 |
| 03、05　四种决定 | 通过。四局从新游戏实走七天准备、灾难夜、首日到第四天。每局核对决定、库存、位置和日报，再强刷续玩核对伤势与日报。 | `shelter/{accept,refuse,aid,outside}-{decision,day4}.json`、`shelter/outcomes.json`、同目录各路线 `-walk.json`。浏览器通过按键、触点和可见坐标移动，只读测试档断言。 |
| 04　实体经营与超容 | 通过。F 进堡，西侧床边换药和安置，北侧值班台修电、净水、启用医疗、修车和换人。L 或账本按钮看近七班、床位、岗位、设施及生存指标。接纳后陈川缺床，每天多耗水粮各 1，士气、安全各减 1。铺床一次耗安全 3、15 分钟。 | `desktop/accept-{beds,crowded,ward,power,dawn}.png`。净水生产、供电逐级停用、缺床整日代价、长时间分步一致性、缺药、取消和连点由 `tools/test-m3.ts` 验证。 |
| 04　库存与生存 | 通过本阶段用例。日报列日常水粮、电力、发电、过滤、燃料、治疗用药及异常，另列救援配给、设备安装和交通燃料。饥渴、疲劳、压力、寒冷会限制冲刺。短缺损失生命与士气，背包可进食饮水，休息和供电取暖可恢复。 | `check-final.log`、`desktop/accept-day4.json`。库存为零时接纳与拒绝均可徒步到物流入口，零库存仅在领域层构造。 |
| 05　四位角色 | 通过本阶段用例。塞拉近身每班代挡一次并承担伤势。伊芙可提供净水旁路、替换外勤。林知夏使一次换药多减一级伤势。许星遥免除检修电路的建材，修车 4 改 2。到医院和维修厂可邀请或婉拒。账本记录加入、留守、未会面与行动结果。岗位位置由游戏时间派生，靠近可回访。 | `desktop/accept-{crew,ward,restored}.png`、`desktop/accept-day4.json`、`aid-final/aid-sheltered.png`。守点、跟随及更换伊芙经浏览器实测。代挡、撤回、婉拒、轮诊伤势差与时间驱动位移经领域测试。 |
| 04、05　房车与外勤 | 通过。接纳路线带伊芙徒步，手动读回检查站再驾车。拒绝路线车辆待修，带塞拉徒步。乘车需修好、耐久大于零且有 3 份燃料，分配更多随行物资，出发用时 15 分钟，徒步 60 分钟。 | `desktop/accept-{garage,checkpoint,foot}.png`、`desktop/accept-{foot,rv}.json`、`shelter/refuse-foot.json`。低燃料、拆车用领域反例。这里只到现有物流入口，负重上限执行与三条路线留 M4。 |
| 06　迁移和恢复 | 通过。冻结 v3 首日已接纳档，新规保留既有收支与选择，补伤员和经历，等到第四班开放检查站。坏档、互斥决定、未来治疗时间、过期按钮、重复用药和重复安置受保护。旧版未确认的救援等菜单返回场景重新交互，历史日报从下次交班开始。 | `tools/fixtures/save-v3.json`、`migrated-v{1,2,3}.json`、`replay.ts` 和 `replay.log`。六组浏览器报告导出的 33 份存档逐份复读，核对完整状态、投影以及决定不可重放。 |
| 07　医疗区样板 | 通过本阶段样板。空床、门厅担架、铺床、伤势对应的毯子颜色、换药灯、医疗照明、供电箱和车库车灯使用自制低模。室内手机竖屏固定全室，桌面保留跟随镜头。 | `desktop/accept-{empty,crowded,ward,restored}.png`、`touch-verified/accept-{ward,ward-landscape}.png`。角色继续用现有占位和主角低模，近身交谈人物可能局部重叠，未接入候选高模。 |

### 第四班对照

信任包含第二天无线电的影响。用药为第三班至次日 06:00 报表的治疗消耗。医生和技师保留院外住处，轮班不占常住床。车库值守员沿用门廊照护。

| 路线 | 常住 / 床位 | 信任 | 用药 | 实际后果 |
| --- | --- | --- | --- | --- |
| 回应、接纳 | 5/4 → 5/5 | 53 | 2 | 救援配给另扣食物 6、水 3。周岚手动换药后伤势 3 → 1，夜间医疗后 1 → 0，陈川入床仍为 2。 |
| 静默、拒绝 | 2/4 | 45 | 0 | 三人离开，士气 57。没有伊芙的旁路图，仍可自己调查水站。 |
| 先修车、有限援助 | 2/4 | 55 | 1 | 食物另扣 3，伤势降至 2 和 1。在车库暖棚再次交谈得到水站图。 |
| 回应、外围安置 | 2/4 | 51 | 0 | 门外过夜受冻，陈川 2 → 3，周岚已为 3。`shelter/outside-exposure.png` 可见两人和异常。 |

### 技术验证、复测与边界

- `check-final.log` 通过 `pnpm check`，含 123 个流程 ID、12 个地点、17 个城区命令、10 项资产、领域测试和原主线 P0。`static.log` 记录显式非增量类型检查、Service Worker 和三个浏览器脚本语法、差异检查。`m3-build.log` 与 `verify-build.log` 为两次隔离 `pnpm build`，入口和预缓存清单相同。3D 包 1067.17 kB，gzip 301.71 kB，仍有 Vite 大包和外部目录不清空提示。
- 系统 Chrome 159.0.8154.113，独立无头上下文，生产路径 `/last-light/`。桌面 1440×900，模拟触控 390×844 和 844×390。`final/` 构建跑 `shelter/` 四局、`district/` 两种七天路线与触控、`regression/` 原主线到总结重开、三槽、战斗中断与在线缓存后禁网冷开。六组记录合计 372 次响应，未记录请求失败或控制台错误。`regression/report.json` 有一次 Three.js 上下文丢失信息和页面生命周期日志，未持续出现。
- `try1.log` 暴露测试按精确名称找不到带缺床提示的按钮。调整定位后 `try2/` 和 `shelter/` 四局通过。领域用例初次把尚有余电的区间当成停电，调整低油量输入并比较整段与分步结果。配给对账起点改为上一次交班，包含安床前实际超容时间。相关反例最终通过。
- 画面对照发现折叠床看起来已能睡人、暖棚有树遮挡、窄屏裁床。改为折叠陈设，清出前景，`candidate/` 的 `aid-final/` 复测暖棚。`touch/` 到 `touch-final/` 解决裁切后发现远雾使房间偏暗。关闭医疗区室外雾效，最终 `m3/` 构建用 `desktop/` 和 `touch-verified/` 从新游戏走到接纳、换药、安床、跨日、读档、徒步和房车，复核两床与灯光。后三次为画面相关路线复测，未对每个画面修订重跑全部浏览器套件。
- `mobile/` 触屏复测完成后测试端口释放延迟，该轮自行以 0 退出。脚本改为先关闭本轮回环监听，再等待 Chrome 收尾。`touch-verified.log` 的复测从标题走到检查站读档换交通方式，以 0 退出。`mobile-cleanup.log` 核对两轮端口均已释放。`check-harness.log` 再次通过综合检查。`check-report.log` 验证六组结果、161 张截图计数及 41 个报告链接目标。
- `baseline.txt`、`version.txt` 与 `static.log` 记录基线、实现提交和用户缓存哈希。保留 `631d77c` 与未提交的 `tsconfig.tsbuildinfo`，SHA-256 仍为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅本地 main，`stale_daemon` 提示已记录。未重启、推送、发布。

M3 核心放行条件已满足。尚未实测真机、独立后台冻结与代表性性能。M4 接续外围区域、远征携带上限、实时战斗和回程，M5 接续实时袭扰与双结局，M6 接续终版表现和性能。旧主线回归不计为全章验收。

## M4　实时战斗、三条远征与回城

从本地 main 的 `b46f37d` 继续，`0efca8b` 实现远征、战斗与回程，`ca17ea0` 修复仓库侧翼绕障并限制战斗中的普通面板。应用和内容 `0.5.0`，存档 v5。证据根目录 `/Users/miaozhuang/Last-Light-1.0-evidence/M4-b46f37d.fNU5SA/`，以下均为相对路径。测试代码在仓库的 `tools/test-m4.ts` 和 `tools/test-m4-browser.mjs`，生产浏览器入口沿用 `tools/test-m1-browser.mjs`。

| 范围 | 实现、验证与边界 | 证据 |
| --- | --- | --- |
| 03　第四班出发 | `src/domain/expedition.ts` 统一出发条件和装包。环线可选三地，北侧高架与西侧隔离带另有对应的直接入口。显示同行者、油量、耐久、负重、寒冷、耗时与撤离条件。徒步容量 18、耗时 60 分钟，修复房车容量 32、耗时 15 分钟、燃料 −3。无油拒绝发车，零库存可徒步接通中继。 | `cover-check.log`、`east-west/accept-manifest.png` |
| 04　物流 | 收费站清障、绕行或撞开，仓库搜刮、用火、放弃或守卷门，车间修电、潜入或迎击，营地谈判、威慑、潜入或交火，停车场决定是否救助司机。出口可取消备用箱搜索、折回营地拆除追踪器或撤离。司机救援扣随身药品，护送 720 游戏分钟。 | `cover-check.log`、`east-west/accept-exit.png`、`east-west/logistics-signed.json` |
| 04　通信与取证 | 北侧绕开犬群，重接中继获得电力和实验区频段，索道返回。西侧可抢样本或承担污染伤势绕岗取证，经河堤返回。技师缩短重接耗时，司机路线图或通信线索缩短取证并减伤。中途移动或主动取消不结算。 | `north/refuse-mast.png`、`east-west/accept-archive.png`、`cover-check.log` |
| 04　区域变化 | `src/domain/field-map.ts` 为据点、货箱、工棚、碰撞与视线提供共同坐标。地图种子决定物资、障碍和敌人初始位置。16 个种子对照，重复进入已搜地点不补货，撤退后未清完的敌人、已破坏掩体和守门剩余时间由 `GameState.field` 保留。 | `cover-check.log`、`east-west/retreat-signed.json`、`north/relay-combat.json` |
| 05　实时战斗 | `src/domain/combat.ts` 管理跟随、守点、撤回、停步开火、近战击退、强光、噪音、预警、倒地和救援。视线受阻、移动开枪、无弹和冷却期不得扣弹。受击打断包扎与撤退。塞拉拦截、伊芙支援，灰壳犬包抄、辐甲兽冲撞和破甲、流寇掩体射击与头目溃散、实验区掠夺者射手均有领域用例。相同射线上货箱挡下流寇火力，辐甲兽破坏货箱并读档后主角受 16 伤害，射手瞄点命中造成 22 伤害，侧移可避开。战斗时可暂停，地图和账本锁定。 | `cover-check.log`、`flank.log`、`east-west/night.json`、`north/refuse-ambush.png` |
| 03、05　第五班签收与升级 | 回程先生成单据，地堡签收时一次性入库，早到明确提示休息至 +5 的 06:00。可治疗外勤、换药、安床或复盘。医生改善治疗，技师在制造间启用时修补车身。允许补邀或错过专业人员。医疗室、制造间、净水站、防爆门、缺材料跳过、重复签收和重复升级均经领域验证。升级前可重新出发，账本保留最近十二单。 | `cover-check.log`、`east-west/accept-receipts.png`、`north/refuse-receipts.png` |
| 06　存档 | `src/storage/index.ts` 校验队员、行动、地点、在途负重及签收标记。v1–v4 迁移、旧档落入新掩体时移到路标、错误区域、假任务、过载、损坏与未来版本保护均已测。冻结 `tools/fixtures/save-v4.json`，含仓库三犬交战。`guard-replay.log` 复读 M3 的 70 份 v4 存档，70 份通过。 | `migrated-v1.json` 至 `migrated-v4.json`、`guard-replay.log`、`read-v5.log` |
| 07　物流夜战样板 | `src/ui/World.tsx` 与 `GameScene.tsx` 使用项目自制低模、暖色灯柱、蓝灰货箱、预警圈、瞄准线、敌方生命、命中反馈与撤离指向。未接入外部高模。 | `east-west/accept-night.png`、`touch-verified/accept-night.png` |

### M4 失败记录与复测

- `regression.log` 记录旧主线按时长走直线撞到新货箱。改从游戏 HUD 读取位置，持续按键沿南路通过。`field1.log` 首次接纳线在医疗投入和修车后没有材料修复车间。复测实际去维修厂、车库搜回 8 份建材再出发。`field2.log` 拒绝线败退后只够升级净水，改为按库存选可用设施。没有给测试局注入资源或坐标。
- `field1.log` 初次清仓只用 2.7 秒。保持首轮命中与伤害数值，在仓库加入 32 秒卷门守点，余 20 秒和 8 秒时各来一只侧翼犬。玩家离开灯柱范围暂停开门。潜入、照明和放弃仍可选。
- `replay-v4-initial.log` 初读成功 53 份，失败 17 份。早期 v4 账本整套缺少救援食水、安装与交通四列。仅对完全匹配旧结构的档保留库存、标注历史明细缺失。缺列不一致继续拒读，原档写保护保留。修复后 `guard-replay.log` 全部通过。
- `mobile/failure.png`、`mobile/night.json` 和 `mobile/report.json` 记录旧版触控复跑时最后一只犬在仓库后徘徊，自动操作超时。`corner-before.log` 在领域复现。`ca17ea0` 按实际可通行的相邻拐角计算绕障距离，避开掩体内部的包抄目标。`flank.log` 用失败快照重新演算并另换 100 组增援种子，均完成清场。这是领域复演，浏览器另从新游戏复跑。
- `fix-check.log` 记录绕障修复后原 M1 用例不再必然败退。塞拉可及时赶到并清场。在同一种子分别断言正常留队能守住、明确命令撤回后能败退并恢复。`cover-check.log` 两条路径都通过，并回归了治疗、重复签收、刷新恢复和无资源续玩。

### M4 浏览器与技术验证

`index.html` 汇总修复版 `retest/` 的四组独立无头 Chrome 159.0.8154.113 运行。均从标题新游戏开始，使用界面按钮、按键或触屏，按 HUD 行走，读取测试档核对结果。未使用调试入口或写入坐标。每组的 `report.json` 包含操作、网络与控制台记录，三组远征的 `outcomes.json` 保留单据、库存、升级和选择。

| 生产路径 /last-light/ | 实测结果 | 证据目录 |
| --- | --- | --- |
| 桌面 1440×900 接纳 | 伊芙同行，轮班医生与技师、修车、第四班环线出发、守点和跟随。仓库警示出现后刷新，安全点未覆盖。恢复后 31.2 秒清场，余弹 0。修复车间电源、食物谈判、救司机、取消备用箱搜索。房车带回 19.0 负重。签收前后刷新均一致。再徒步走西侧取证受伤，河堤带回 9.4，选择外勤治疗。第三次出发跳过已取空的样本库，撤退带回 7.9，无新增战利品。启用制造间，刷新复查升级。 | `east-west/`，27 张图，77 次响应 |
| 桌面 1440×900 拒绝 | 塞拉撤回，徒步从北侧高架遇犬。刷新恢复指令和三只犬。败退确认后生命 25，失去 9.1 负重，经过 180 分钟，回城治疗。再次从环线徒步，取消重接未获奖，再次维修中刷新后完成，索道带回 14.1。签收、净水站升级和刷新通过。 | `north/`，18 张图，63 次响应 |
| 模拟触控接纳 | 390×844 竖屏、844×390 横屏切换。医疗区、搜材修车、房车物流、守点、强光、近远程与撤离。夜战为横屏，刷新恢复起 30.3 秒清场，余弹 2。司机获救，带回 20.3，签收和净水站升级后刷新通过。 | `touch-verified/`，27 张图，70 次响应 |
| 旧主线与离线回归 | 徒步物流、战斗中断、潜入、回城、升级、原袭扰选择、总结重开与通关档保留。另测同日取药救人、暂停、三槽读写、跨日、在线缓存后关页禁网冷开、页面离开恢复和两种触屏往返。 | `chapter/`，18 张图，68 次响应 |

- `cover-check.log` 为最终 `pnpm check`，含 141 个流程 ID、10 项资产、M1–M4 领域正反例和原主线 P0。`guard-static.log` 为非增量类型检查、未使用声明检查和浏览器脚本、Service Worker 语法。`fix-build.log` 为隔离 `pnpm build`，3D 场景包 1098.01 kB，gzip 314.73 kB，仍提示大包与仓库外输出目录不清空。
- `report-check.log` 核实四组均通过，90 张截图，278 次响应，144 个本地链接目标，四个测试端口均释放。无请求失败和控制台错误。`chapter/report.json` 记录一次 Three.js 上下文丢失信息和两条页面生命周期信息，未持续出现。`read-v5.log` 记录本轮 17 份 v5 浏览器存档全部复读成功。
- `baseline.txt` 与 `version.txt` 记录基线、提交及用户缓存。保留 `631d77c` 和未提交的 `tsconfig.tsbuildinfo`，SHA-256 仍为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅本地 main，记录 `stale_daemon` 提示。没有重启、推送或发布。

**M4 核心放行条件已满足。** 浏览器实战及计时覆盖灰壳犬仓库守点。辐甲兽、流寇与掠夺者射手仅验证领域行为，未在浏览器逐敌击杀计时。扶起队友、四种升级全覆盖与零库存为领域实测。未测真实移动设备、独立后台冻结和代表性性能。M5 继续实时袭扰与双结局，接续 `bunkerUpgrades`、`settlement.threat`、`flags` 和人员经历。M6 接续美术、音效和性能。旧主线回归不计为整章验收。

## M5　实时袭扰、前院回访与新周目

从本地 `main` 的 `da71fa9` 接续。实现提交 `85369d5`，应用及内容 `0.6.0`，存档 v6。证据根目录为 `/Users/miaozhuang/Last-Light-1.0-evidence/M5-da71fa9.JbWPUV/`，可打开 [截图、存档与报告索引](file:///Users/miaozhuang/Last-Light-1.0-evidence/M5-da71fa9.JbWPUV/index.html)。下文相对路径均在此目录内。

| 计划 | 实现与结果 | 验证入口及证据 |
| --- | --- | --- |
| 03　第六天 | 通过。远征签收与升级后，在地堡明确等待到 18:00。迟到立即进入，不倒拨时钟。进入前院后外门有倒计时，防爆门多挡 9 秒，灾前加固、拆追踪器、营地敌意和实验区交火会改变时限和兵力。 | `src/domain/finale.ts`、`tools/test-m5.ts`、`a/accept-watch.png`、`a/accept-attack.png` |
| 05　实时防守 | 四种应对均经 Chrome。上闩后实战，或到东侧备货再到门闩下交涉，或西侧断电后回北门隐蔽，或将担架送往西侧通道。行动受击、移动、X 可中断。复用远征的掩体、失能、用药、弹药、队友指令和撤退。失守仍可继续，伤势、门损、消耗、信任和敌意留存。 | `src/domain/combat.ts`、`a/raid-interrupt.json`、`b/dark-interrupt.json`、`talk/after-raid.json`、`evac/accept-stretchers.png` |
| 03　第七天 | 通过。第七天 06:00 日报和异常通信。抄录 15 分钟后仍可回来决定。开放时两名旅人携床入住，封闭时保留接收频率。前院独立走访四个岗位，在岗人物回应或留声簿交代去向。北门可回看救援、灾夜损失、伤势、设施、远征、袭扰和第二幕线索。 | `a/accept-signal.png`、`a/accept-open.png`、`b/refuse-closed.png`、两组各四张回访图、`outcomes.json` |
| 06　归档和重开 | 通过。实时防守只能写中断。上闩和破门后刷新，断电后刷新，恢复时原安全点不变。通关按开放和封闭归档，同类新种子覆盖最近档前留存往期。重开确认、取消、新种子、清空伤势与地图及库存重置、旧手动槽与通关档原文不变。旧版观望可回看。 | `src/storage/index.ts`、`a/archiveOpen.json`、`b/archiveClosed.json`、`pair/refuse-pair.png`、`pair/report.json` |
| 07　阶段美术 | 通过阶段样板。沿用固定相机，项目自制低模门叶、裂痕、掩体、电闸、两副担架、灯和接应棚。断电后照明减弱，医疗区移除转走的伤员，维护通道与结局显示安置，次日报告一致。四人配手灯、电台、急救箱或工具。未加载新候选高模。 | `src/ui/World.tsx`、`src/domain/world-projection.ts`、`b/refuse-blackout-watch.png`、`evac/accept-open.png`、`evac/accept-summary.png` |

### 实走与交接

使用隔离 Chrome 159.0.8154.113 无头上下文，生产路径 `/last-light/`。用按钮、键鼠、模拟触屏操作，读取 HUD 行走，用只读测试档核对。没有写入坐标或调试跳转。`m5/` 是绕障修复后的最终构建。`final/` 是增加外围追击前的构建，表中分开标明。每个目录的 `report.json` 记录步骤、网络与控制台。

| 构建和目录 | 实测结果 |
| --- | --- |
| `m5/` · `a/` | 桌面 1440×900。接纳伊芙、投入医疗、修车，房车物流实战清仓 30.3 秒，救出司机，带回 21.3 负重，签收后升级防爆门。守门 42.5 秒，消耗 7 发弹药，主角受伤，门无损。开放聚落后住户 7/7，安全 57，敌意 6，伤员在医疗区，获得西侧检修井线索。 |
| `m5/` · `b/` | 桌面 1440×900。拒绝伊芙，塞拉同行，徒步通信遭遇犬群，刷新后败退，失去 9.1 负重，耗时 180 分钟。回城治疗，再次徒步重接中继、索道撤离和净水站升级。16 秒完成断电隐蔽，停电 24 小时。封闭地堡后住户 2/4，安全 58，敌意 0，保留北坡天线线索。 |
| `m5/` · `evac/`、`talk/` | 390×844 竖屏与 844×390 横屏模拟触控。横屏护送 13.9 秒，消耗燃料 3，防爆门损伤 12%，周岚与陈川都安置在维护通道。桌面谈判 12.6 秒，食物只扣 4，门无损。各完成回访、重开及档案复读。 |
| `final/` · `pair/` | 同源先后从标题实走两条指定路线，守门 42.9 秒，断电 16 秒。第二轮重开后两个通关槽同时可辨，复读首轮开放报告与原文逐字一致。 |
| `m5/` · `m5-chapter/` | 原主线、入库、升级、转移、结局、重开。另走同日取药救人、暂停、三槽读写、强制刷新、跨日、先在线缓存再关页禁网冷启动、页面离开与中断恢复、竖横模拟触屏回家存档。 |
| `m5/` · `patrol-4/` | 从新游戏进入检查站，分别从手动槽 2 出发。维修车间辐甲兽 34.9 秒、流寇营地 42 秒、样本库掠夺者 34.9 秒。均从选择交战计至清场，含警戒追兵。以任务推进、敌人清空及安全点复核结果，未单独统计各敌人击杀时间。见 `patrol-4/patrol.json` 及三组战前、追击和清场档。 |

### 缺陷、复测与限制

- `a1/`、`b1/` 初测回访按钮的可访问名称含副标题，脚本精确匹配超时。改按主标题前缀定位。`b2/` 及最终两线复测通过。失能后残留暂停、转移后仍在医疗室换药及露宿扣伤问题均已修复。超时、主动退守、失守、燃料谈判、断电期满、零资源徒手转移和同类档案轮换为领域实测。
- `patrol/` 初测三处正面遭遇 6.2、9.4、8.2 秒，低于目标。调整记录见 `docs/combat-design.md`。原头目测试假设撞杆修电后没有警戒，`m4-alert.log` 显示击倒头目后剩一犬。现在分别断言安静清场和满级警戒，追击期间撤退再进保留进度。`patrol-2/failure.png` 记录末只犬在车间后徘徊。改为对连续障碍的可通行拐角计算最短路径。`simulate-before.log`、`simulate-after.log` 用失败档复演 15 种帧间隔。`seeds.log` 对三地各 100 个种子复验后两波追击，均清场。这些是领域测试。
- `patrol-3/failure.png` 中目标已转至河堤，但包扎还有约 0.3 秒，脚本读取的是上一安全点。改为等待包扎和队友救援窗口结束，在同一构建的 `patrol-4/` 复验三处均通过。
- `m5-check.log` 的 `pnpm check` 通过 145 个流程 ID、10 项资产、M1–M5 领域正反例和 P0 原主线。`m5-static.log` 为非增量严格检查、无未使用声明、新用例单独类型检查和浏览器脚本、Service Worker 语法。单独检查工具时项目未装 Node 声明，改为只读全局类型。`full-tools.log` 暴露旧窗口模拟和备份可空值两处类型问题。修正后四份涉及的 TypeScript 测试均通过严格检查。`balanced.log` 的路径类型错误改用区域类型守卫。`build-m5.log` 隔离 `pnpm build` 通过。场景包 1127.13 kB，gzip 325.26 kB，仍提示大包与仓库外输出目录。
- `read-m5.log` 复读 M3 的 70 份 v4、M4 的 17 份 v5 和本轮 56 份 v6 测试档，全部读取、另存和复读成功，原文不变。`tools/fixtures/save-v5.json` 是 M4 签收后已升级净水站样本。`migrated-v1.json` 至 `migrated-v5.json` 保存迁移结果。损坏、未来版本、配额、错误档位和旧版观望结局用测试数据验证。
- `report-check.log` 核验七组报告共 248 张截图、614 次响应、355 个本地链接目标，七个测试端口均已释放。未见请求失败或控制台错误。`m5-chapter/` 与 `pair/` 各记录一次 Three.js 上下文丢失信息，前者另有两条页面生命周期信息，未持续出现。`evac/report.json` 已写出 `Browser passed`，端口已释放。生成索引时触控这组的 Node 仍在等待退出，未确认进程返回码，未强制终止。
- `baseline.txt`、`version.txt` 记录分支、提交与缓存。保留 `631d77c` 及用户的 `tsconfig.tsbuildinfo`，SHA-256 仍为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅提交本地 main，记录 `stale_daemon`，未重启、推送或发布。

**M5 核心放行条件已满足。** 以上是阶段实现自测。时间窗口允许迟到，失败保留伤势和门损，不做永久死亡。`focus.log`、`freeze.log` 中独立无头标签切换、最小化和冻结探测未产生可核验的后台事件，不能据此判通过。实际页面离开时的隐藏和刷新中断已实测。真机、代表性性能、首次自然游玩 30–60 分钟、M6 终版音画和整章独立验收尚未验证。

## M6 · 第一章 1.0.0 本地候选 · 2026-12-24

基于 `6e7f409`，实现 `e61220f`。应用和内容 1.0.0，存档形状沿用 v6。证据根目录为 `/Users/miaozhuang/Last-Light-1.0-evidence/M6-6e7f409.xd0N0o/`，以下路径相对于该目录。[截图与测试报告](file:///Users/miaozhuang/Last-Light-1.0-evidence/M6-6e7f409.xd0N0o/index.html) 可离线打开。所有通关操作来自独立 Chrome 测试配置中的真实键鼠或模拟触点。读取 HUD、快照和渲染统计，不注入游戏状态。

### 07　实景与音效

| 项目 | 实现与本轮复验 | 证据 |
| --- | --- | --- |
| 灾前商业街 | `District` 绘制药店、灯串、货摊、路灯和车辆。第 −1 天 07:02，商街值守点东 654 南 495，能走进药店取药 | `open/accept-before.png`、`chapter/pharmacy.png` |
| 同机位灾后 | 第 0 天 00:01，同一位置，熄灯、积雪、路肩、雪障与绕行入口可辨。画面与真实碰撞共用领域投影。两种准备损失不同，沿维护通道折返 | `open/accept-after.png`、`open/accept-passage.png`、`district/prepared-after.png`、`district/outcomes.json` |
| 地堡医疗区 | `Interior` 的电机组与分区，`World` 的平卧伤员、床位、包扎和照护灯。接纳后换药、安排床位、修电并投入医疗，复读保留。触控竖屏同时看见两床和岗位 | `open/accept-beds.png`、`open/accept-ward.png`、`rescue/accept-ward.png`、`rescue/accept-ward-landscape.png` |
| 物流夜战 | `Logistics` 增加库顶、掩体、靠灯作战范围与冷暖对比。角色旁可见敌方预警，面板指向撤离点。桌面和横屏触控实走，战斗中断后能继续，前院转移按阶段显示雪橇与伤员 | `open/accept-night.png`、`rescue/accept-night.png`、`rescue/accept-stretchers.png`、`chapter/combat-resume.png` |
| 人物、天气、材质 | `Forms.Walker` 关节表现待机、行走、冲刺、搜索、攻击、受击和倒地。共享冷暖材质、接触阴影、遮挡处理。`Stage` 依天气显示雾、冻雨、风雪、积雪和最多 36 枚步迹，切区或重开清空。少动模式减免粒子与摆动。实走覆盖相关操作，未做逐帧动作质量评分 | `district/prepared-search-pharmacy.png`、`open/accept-escort.png`、`open/accept-attack.png`、`closed/refuse-ambush.png`、`perf/options-390.png` |
| 空间声音 | 原创 Web Audio 风噪、发电机、脚步、无线电、战斗与警报，横向声像和距离衰减跟随固定镜头。实测移动声像有正负值、混音非零，医疗区出现 784 / 990 Hz、夜战出现 418 / 620 Hz 提示。测试观测信号与音频上下文，未主观试听。静音、暂停、设备拒绝时有可视提示 | `open/report.json`、`rescue/report.json` 的 samples、`perf/performance.json`、`perf/silent-retry.png` |
| 许可与适配 | 只读核对指定下载目录和 `docs/generated-assets.md`。14 件的清单、SHA-256、GLB 结构、三角面、内嵌图像与材质一致。共 781,529,292 字节、22,381,704 三角面，均无蒙皮。5 件缺使用许可依据，另外 9 件还缺项目归属依据。全部保留原件，采用自制替代，未减面、烘焙、导入、追加生成或付费。历史 9 个角色也无绑定，生产构建排除旧素材 | `audit.py`、`audit.json`、`rigging.log`、`package.json`、仓库内 `asset-manifest.md` |

### 08　性能、降级与加载

Apple M2 Pro，32 GiB，macOS arm64，Chrome 159.0.8154.113 无头模式，ANGLE Metal，DPR 1。本机回环 `/last-light/`，各视口使用全新浏览器上下文，系统文件缓存未清空。冷开记录自导航至标题可交互、WebGL 首次清屏和点确认至首次清屏的毫秒数。移动统计两次行走和两次冲刺的默认帧缓冲区提交间隔，夜战统计开门中的连续区间。未测 GPU 实际呈现延迟。触屏为同机模拟，无法推断手机帧率。

| 操作 | 画质 | 标题 / 首帧 / 确认后 ms | 秒 | 平均 fps | P50 / P95 / P99 ms |
| --- | --- | --- | ---: | ---: | --- |
| 1440×900 行走冲刺 | 自动精细 | 59.4 / 365.5 / 144.1 | 5.70 | 60.02 | 16.5 / 21.0 / 22.4 |
| 390×844 触屏 | 自动省电 | 68.1 / 276.1 / 168.0 | 5.80 | 60.00 | 16.5 / 20.9 / 22.5 |
| 844×390 触屏 | 自动省电 | 50.6 / 273.0 / 160.4 | 5.81 | 60.04 | 16.4 / 20.6 / 22.2 |
| 1440×900 物流夜战 | 精细 | — | 19.98 | 60.01 | 16.4 / 21.4 / 22.7 |
| 844×390 触屏夜战 | 省电 | — | 19.98 | 60.01 | 16.3 / 20.8 / 22.1 |

- 独立移动测量见 `perf/frames-*.json` 和 `perf/performance.json`，实走夜战见 `open/night-performance.json`、`rescue/night-performance.json`。夜战组与其他测试并行运行。四核模拟时自动从 1440 降至 1094 宽，手动精细恢复至 1440。小视口保留 1 倍清晰度。省电减少飘雪与实时阴影。自动模式在连续三秒采样均值低于 36 fps 时降级。另用 Chrome 模拟 CPU 限速，18 倍时 37.5 fps 保持精细，28 倍时区间均值 24.8 fps 并自动切到省电，渲染宽度降至 1094。解除限速后保持省电，测得 60.31 fps。极端模拟负载未达到 30 fps，该补测不代表真实手机表现。见 `throttle.cjs`、`throttle.json` 和 `throttle.png`。
- 标题延迟执行 Three.js，按需加载街区、室内、前院、外围。PWA 首次安装预取全部区域，离线时按需执行。因此分包减少初次执行成本，首次完整安装仍需下载分包。`package.json` 记录产物合计 1,234,288 字节，逐文件 gzip 合计 366,740 字节。Three.js 独立包 687.43 kB，gzip 177.15 kB，仍有大包提示。外部目录不自动清理。
- `perf/expected-faults.json` 单独刻意阻断一次 Stage 文件并让音频设备拒绝初始化，`perf/asset-fallback.png` 和 `perf/silent-retry.png` 记录错误说明、重载、恢复行走与 HUD。常规网络统计排除独立故障上下文。`reject.log` 记录向构建副本添加空 GLB 后检查器按预期拒绝。

### M1–M5 逐项回归

| 项目 | 自测结果 | 证据 |
| --- | --- | --- |
| M1 | 同日取药、救人、返家，药品 8 → 10 → 9。三槽、取消和确认覆盖、强刷、跨日一次、在线缓存后关页禁网冷开、页面离开中断及原主线走至重开。竖横屏触控均实走救援 | `chapter/report.json`、`chapter/offline.png`、`chapter/touch-home-390.png`、`chapter/touch-home-844.png` |
| M2 | 七天连续安排，12 地点、屋顶、维护通道、取消、重复拾取保护、折返封门。充分准备路线仅损失 2 电力，A 线损失净水 4、电力 12、伤势 +2 | `district.log`、`district/prepared-walk.json`、`open/outcomes.json` |
| M3 | 接纳、有限援助、外围安置和拒绝均走至日报和决策后读档。接纳投入医疗、修车，拒绝仍可徒步。有限援助发出药物，外围安置出现受冻后果 | `open/`、`aid/`、`outside/`、`closed/` 的决定、日报和路线记录 |
| M4 | 房车物流救出司机，徒步通信败退丢失 9.1 负重并耗时 180 分钟，恢复后接通中继。实验区取证、重进撤退，刷新签收核实结算。零资源、掩体、弹药耗尽、设备升级和种子回归包含领域用例 | `outing.log`、`outing/lab-signed.json`、`closed.log`、`open/logistics-signed.json`、`final-check.log` |
| M5 A | 独立开局接纳伊芙 → 医疗 → 房车物流 → 守门 42.5 秒 → 开放聚落。耗弹 6、主角受伤、住户 7/7。回访四人、取消重开、确认重开和通关档复读 | `open/report.json`、`open/outcomes.json`、`open/archiveOpen.json` |
| M5 B | 独立开局拒绝伊芙 → 徒步通信 → 败退恢复 → 断电 16.1 秒 → 封闭地堡。停电 24 小时、住户 2/4。回访四人、重开和归档复读 | `closed/report.json`、`closed/outcomes.json`、`closed/archiveClosed.json` |
| M5 其他应对 | 前院谈判 12.7 秒，食物 −4。触控转移 13.9 秒，燃料 −3，门损 12%，无新增伤势 | `trade/report.json`、`rescue/report.json` |
| 禁网独立回归 | 只访问标题后关页禁网，使用同一个浏览器配置连通 A、B 两周目。禁网后 269 次响应全部由 Service Worker 提供。四个分区按需进入，中途可强刷。第二次重开后新旧种子不同，复读开放档报告与第一次一致 | `offline/report.json`、`offline/outcomes.json`、`offline/refuse-pair.png` |
| 独立后台冻结 | 默认焦点模拟使 Chrome 持续返回 visible。关闭焦点模拟后用第二个测试标签和 CDP 冻结实测，无页面跳转。观察到 hidden → freeze → resume → visible，后台和返回时音频均挂起，玩家确认后才继续，位置一致且自动安全点未变 | `suspend/background.json`、`suspend/background-interrupt.json`、`suspend/back.png` |

### 存档、构建和失败复测

- `final-check.log` 的 `pnpm check` 通过 145 个流程 ID、10 条资产清单、领域正反例、M1–M6 与 P0。`final-static.log` 的非增量类型检查、未使用声明检查、单独 M6 测试类型检查、Service Worker 及浏览器脚本语法通过。`rc1.log` 与 `confirmation.log` 的两次 `pnpm build` 都通过，`compare.log` 核对两目录逐文件相同。构建目录、Vite 缓存和证据均在仓库外。
- `tools/fixtures/save-v6.json` 为 M5 前院中断样本。格式 v6 的 0.6.0 旧内容只更新内容版本，验证暂停状态、实时计时、投影和再存。旧字段冲突、未来版本、配额不足、损坏档及错误写槽有拒绝与保护测试。`migrated-v1.json` 至 `migrated-v6.json` 为迁移结果。`replay.sh`、`replay.log` 用内存存储复读 70 份 v4、17 份 v5、56 份旧 v6 和 58 份本轮 v6，201 份读取、另存中断及复读均成功，原文不变。
- `initial.log` 和 `split.log` 中配置缺 Node 声明、拆分后 Beacon 与天气引用缺失。改用构建工具自带读文件接口并补齐依赖。`first/failure.png` 的维护通道切场漏键改为场景就绪后消费移动输入，HUD 和时钟同步等待。`review/accept-ward.png` 发现室内残留室外脚印，分开实例键并随区域销毁，终测桌面和竖屏室内仅剩 39 件装饰实例。`review/accept-night.png` 的地面重复纹理已调整，省电小视口恢复 1 倍渲染。`review/failure.png` 中刷新前院后测试误判战斗结束，已等待战斗面板重新出现。对应终测见 `district/`、`open/`、`rescue/` 和 `offline/`。
- `background/`、`tabs/` 中焦点模拟导致切页仍显示可见，`lifecycle/`、`tabtest/` 有窗口被遮挡、未取得前台的记录。改在测试专用无头 Chrome 的临时配置中通过 `noDefaults` 关闭焦点覆盖。`background-cdp/` 复现真实事件后，`suspend/` 增加事件序列断言再次通过。未触碰日常浏览器数据。
- `summary.log`、`browser-totals.json` 统计 12 组最终 Chrome 用例共 299 张截图、1,216 次响应。普通请求失败及控制台错误均为 0，12 个本地页面端口已释放。原主线与离线双周目各有一条 Three.js 上下文丢失信息，未持续出现，后续转场和重开成功。其他信息为可见性及冻结事件。故障注入、性能补测及排查过程不并入常规网络统计。
- `index-check.log`、`gallery.png` 为报告本地打开复核。452 个链接目标存在，主图均可解码，三种视口无横向溢出。`baseline.txt`、`version.txt` 记录分支、提交和缓存。保留 `631d77c`，用户未提交的 `tsconfig.tsbuildinfo` SHA-256 仍为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。只在本地 main 提交。记录 `stale_daemon`，未重启、推送或发布。

**本节点结果**　1.0.0 本地候选已实现。桌面与模拟触控、四景对照、存档迁移、离线复读、独立标签冻结和本机性能报告已完成。真机触控、真机 30 fps、手机切应用、实际扬声器听感和首次自然游玩 30–60 分钟未测。后续整章独立审查、E2E、UI 与交付验收仍待执行。上述记录仅为 M6 实现自测。

## 首轮审查修复 · 2026-12-24

基线 `9ebf2c7`，本地 main 修复 `c6e301f`。应用与内容维持 1.0.0，存档格式仍为 v6，未增加持久化字段。本节为修复节点自测，等待独立复审。下列证据相对于 [复测目录](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix-9ebf2c7.AH9diB/index.html)。

| 审查项 | 修复和正反例结果 | 证据 |
|---|---|---|
| M1–M2 事件与恢复 | 通过。`validShelterEvent` 从日期、阶段、地点与资源重建选项并校验顺序和禁用状态。读档与 `chooseEvent` 共用规则。基线把无关的 `upgrade.medical` 当作灾前安排或当夜回应，修复后拒读，提交无副作用。坏主档回到上一备份，坏当夜中断回到主档。正常安排、晚间休息、封门仍可完成。 | `strict-before.log`、`strict-after.log`、`final-check.log`、`chapter2/report.json` |
| M4 营地交涉 | 通过。`nodeEvent` 要求塞拉跟随、能行动且距营地小于 82 地图单位。撤退、守点、越界、失能、倒地或旧菜单均不增加敌意。Chrome 中命令撤退后出面禁用，重新跟随后等待她实际到场，交涉并继续原主线。 | `chapter2/sela-away.png`、`chapter2/sela-present.png`、`final-check.log` |
| M5 归档与重开 | 通过。`archiveEnding` 按结局和种子幂等，支持续读、暂停重试及重开前补写。专用槽配额失败时拦截覆盖，轮换失败不留下重复往期副本。开放路线保留自动档，刷新后读档补写。封闭路线解除故障后在暂停菜单重试。另测仅剩中断、旧档重读与连续重试。 | `open/accept-protected.png`、`open/accept-recovered.png`、`closed/refuse-quota.png`、`closed/refuse-recovered.png`、`open/archiveOpen.json`、`closed/archiveClosed.json` |
| M6 标题冷启 | 通过。首包中设置 `EntryBoundary`，场景边界仍独立。拦截 GameScene 或 Stage 后均能重新载入。390×844 模拟触屏同样拦截标题分包，旧版空白且有 1 次未捕获异常，修复版 0 次，轻触重载后可开始新游戏。 | `cold-9ebf2c7.json`、`cold-c6e301f.json`、`cold-tap.png`、`recovery/title-fallback.png`、`recovery/asset-fallback.png`、`recovery/injection.json` |
| M6 供电、音效与投影 | 通过。`backupPower` 表示有电，`generatorRunning` 驱动机组动画与声音。通过游戏内休息耗尽燃料，蓄电剩余 118.21，照明保留。53 与 107 Hz 两路增益从 0.1052、0.0376 归零，强刷后仍归零。`WorldSnapshot` 嵌套类型只读，战斗与敌人仅复制呈现所需字段。验证坐标和数组不共享，类型检查拒绝写入及访问未投影字段。 | `motor/accept-ward.png`、`motor/accept-battery.png`、`motor/outcomes.json`、`final-static.log`、`strict-after.log` |

### 验证过程与修正

- `pnpm check` 通过 145 个内容 ID、10 项资产、M1–M6 领域正反例及 P0。非增量类型检查、6 份改动的 TS 测试严格检查、浏览器脚本和 Service Worker 语法均通过。模块导入只经声明入口。见 `final-check.log`、`final-static.log`、`modules.log`。
- 两次 `pnpm build` 使用仓库外的 `dist`、`rc2` 与独立 Vite 缓存。两次构建间仅缩短入口故障提示，测试脚本改为按实际拦截核对。前三项与机组实走使用首构建，标题故障和禁网双周目使用最终构建。`build.log`、`build2.log`、`package-final.json` 保留产物清单，Three.js 687.43 kB 体积警告仍在。
- `first-check.log` 复现旧领域样例仅移主角导致同行者缺席，改用模拟步等待队友到场。`check3.log` 暴露当夜反例误用安全槽，改测独立中断。初次临时对照脚本未确认写成功，灾难夜结果作废，改用 `strict-repro.sh` 断言来源事件并通过 `baseline.ts` 从 Git 只读加载旧代码重测。`check4.log` 的蓄电样例改至灾后第一天，覆盖运行、仅蓄电与无电三态。
- `chapter.log` 的按钮匹配同时命中交涉说明，按名称开头定位后 `chapter2` 通过。`polish.log` 预设两次失败请求，`perf/expected-faults.json` 确认 Chrome 对同一标题分包请求两次。`recovery` 逐条核对两次标题和一次场景拦截，无额外请求失败或未捕获异常。故障注入与旧版对照单独统计。

### 主线与留存

- `open` 与 `closed` 独立实走。接纳伊芙、医疗投入、修车后房车物流、守门、开放聚落。拒绝伊芙、徒步通信、败退丢失 9.1 负重、恢复后修复中继、断电隐蔽、封闭地堡。均完成四人回访、手动档保留、重开和通关档复读。
- `offline/report.json` 复验同源双周目。仅在标题联网缓存，关页禁网冷启动，两局均叠加专用槽配额失败与自动档恢复。禁网后 292 次响应全部由 Service Worker 提供，第二次重开后第一份通关报告一致。双档见 `offline/refuse-pair.png` 和 `offline/outcomes.json`。
- `replay.log` 在隔离内存中读取、另存中断、复读并校验原文。历史 201 份和本轮 34 份，共 235 份，其中 v4 为 70 份，v5 为 17 份，旧内容 v6 为 56 份，1.0.0 v6 为 92 份。v1–v6 样例迁移结果见 `migrated-v1.json` 至 `migrated-v6.json`。
- Chrome 159 在 Apple M2 Pro 上完成六组实走，`browser-totals.json` 统计 188 张截图、776 次常规响应，常规失败与控制台错误均为 0。原主线和禁网测试各出现一条 Three.js Context Lost 信息，未持续出现，后续操作成功。六个测试端口已释放。`recovery/performance.json` 中 1440×900、模拟触屏 390×844、模拟横屏 844×390 的短程移动均值分别为 60.04、60.00、60.03 fps。`index-check.log` 记录 307 个链接目标与 16 张主图验证通过，三种视口均无横向溢出。
- 保留 `631d77c` 和未提交的 `tsconfig.tsbuildinfo`，SHA-256 仍为 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。见 `baseline.txt`、`version.txt`。只提交本地 main，记录 `stale_daemon`，未重启、推送或发布。

**待独立复审**　五项拒绝原因已修复并自行复验。真机触控与帧率、实际扬声器听感、首次自然游玩时长仍未实测。本轮未复测上轮 28 倍 CPU 限速下的 24.8 fps，保留低于目标的记录。整章验收仍待后续节点完成。

## 第二轮审查修复 · 2026-12-24

基线 `f716d3d`，本地 main 修复 `e21e7f5`。应用与内容版本 1.0.0、存档格式 v6 不变。以下为修复节点自测，[独立复测目录](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix2-f716d3d.SLUaUH/index.html)。

### M1 / M4　旧版营地中断

- 用 `9ebf2c7` 对应的 M6 生产包，在隔离 Chrome 从灾前第七天走到物流车间，命令塞拉撤回。第四天打开营地菜单后刷新，旧版读回仍允许出面。`tools/fixtures/save-v6-camp.json` 是浏览器写出的原始中断，未改坐标、世界种子或内容，和 `legacy/camp-v6.json` 的 SHA-256 相同。见 `capture.mjs`、`fixture.log`、`legacy/withdrawn-reloaded.png`。
- `old.log`、`before.log`、`after.log` 对照只放这一份快照时的结果。旧版可读，上一轮判损坏，本轮正常恢复并禁用出面。`storage` 读取 v6 时调用 `domain.migrateCampEvent`，仅替换旧规则允许但现场已禁用的出面选项。其余 ID、顺序、状态与位置继续按当前规则校验。写入和直接提交仍拒绝过期资格。
- 通过单档恢复、时钟、位置、队伍及远征物资对照、强刷和潜入绕过。敌意未增加。无关升级选项、错误禁用状态、异地菜单和负库存均拒读。重新跟随到场后可正常出面。见 `verified/camp-migrated.png`、`verified/camp-restored.json`、`verified/camp-continued.png`、`verified/sela-present.png`。

### M5　最近通关槽损坏

- `before.log` 重现有无可读往期档均被阻止重开。现在先按种子及结局查重。找到即复用，无匹配则另存独立往期槽，返回 `pastEnding`。遇到已占用的时间戳继续查找空位，保留损坏、未来版本与迁移失败原文。空间不足时继续阻止覆盖，解除故障后确认可重试。
- 用本轮新游戏经原主线、转移伤员与开放聚落获得的 `verified/completed.json` 测试。390×844 模拟触屏复用已有往期档，1440×900 桌面缺少副本时注入配额失败再恢复。两组均验证旧原文未覆盖、仅一份可读往期档、重开种子独立、从列表复读回到同一结局。见 `verified/duplicate-slots.png`、`verified/alternate-quota.png`、`verified/alternate-restored.png`、`verified/report.json`。

### 回归、失败与留存

- `final-check.log`、`final-static.log`、`modules.log` 的 `pnpm check`、非增量类型检查、两份新增用例所在 TS 文件的严格检查、浏览器脚本及 Service Worker 语法、跨模块入口检查均通过。`focused.log` 记录新增用例的局部变量重名，改名后 `focused2.log` 与综合检查均通过。
- 两次 `pnpm build` 分别输出至仓库外 `dist` 和 `final`，Vite 缓存独立。首次兼容测试 `compat/duplicate-slots.png` 发现旧提示暂时遮住竖屏槽位时间，打开读档列表时清除旧提示，最终构建重跑 `M1_ROUTE=compat` 通过。见 `build.log`、`final-build.log`、`final-package.json`。Three.js 独立包仍为 687.43 kB，有体积警告。
- 首次构建在标题联网缓存后关页禁网冷开，同源连走接纳伊芙、医疗投入、房车物流、守门开放和拒绝伊芙、徒步通信、败退恢复、断电封闭。两次专用槽配额失败均恢复。第二次重开后复读第一周目报告一致。禁网后 291 次响应全部来自 Service Worker。见 `offline/report.json`、`offline/outcomes.json` 和 `offline/refuse-pair.png`。终构建只追加打开读档列表时的提示清理，未再跑整套禁网双周目。
- `replay.log` 复读历史 235 份及本轮 21 份，合计 256 份。v4 为 70 份，v5 为 17 份，旧内容 v6 为 56 份，1.0.0 v6 为 113 份。全部成功读取、另存中断和复读，原文未变。`migrated-v1.json` 至 `migrated-v6.json` 为各版本迁移结果。
- `browser-totals.json` 汇总旧版取样、最终兼容复测和禁网双周目，共 88 张截图与 414 次响应，无请求失败或控制台错误。两组修复版用例各出现一条 Three.js Context Lost 信息，后续流程成功。三个端口均已释放。`index-check.log` 检查报告 154 个链接、10 张主图及三种视口。
- `baseline.txt` 与 `version.txt` 核对本地 main、`631d77c` 祖先与用户未提交文件。`tsconfig.tsbuildinfo` SHA-256 保持 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅记录 `stale_daemon`，未重启、推送或发布。

**待复审**　两项存档阻塞已修复并自行复验。真机触控与帧率、扬声器听感、首次自然通关时长未测。本轮未复测上轮极端 CPU 限速下的低帧率。整章独立验收尚未完成。

## 第三轮审查修复 · 2026-12-24

本地 main 基线 `e46b361`，修复 `b0fb468`。应用及内容版本 1.0.0，存档格式 v6。下列结果为修复节点自测。[浏览器对照、日志及存档](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix3-e46b361.asnS1Q/index.html) 均在本轮独立目录，`commands.txt` 记录复测命令。

### M1 / M4　M4 单份中断档续玩

- 用 M4 最后生产包在独立 Chrome 从新游戏走到物流车间，命令塞拉撤回，再走到营地、打开菜单并刷新。M4 仍允许出面。`ca17ea0` 至 `da71fa9` 的生产源码一致。`tools/fixtures/save-v5-camp.json` 与浏览器原样写入的 `legacy/camp-v5.json` 字节一致。见 `fixture.log`、`legacy/withdrawn-reloaded.png`。
- 通过 `git show` 读取 `da71fa9` 的公开入口，载入该档后选择暂时离开，再另存关闭菜单的对照档 `closed-v5.json`。`old.log` 两份单档均可续玩，`before.log` 的 `e46b361` 仅能续玩关闭菜单的档，开启菜单返回 `migration`。`after.log` 修复后两份都能恢复。
- `storage` 在版本迁移后、严格校验前统一调用 `domain.migrateCampEvent`，仅在读取时更新因塞拉未到场等原因失效的出面资格。v5、v6 旧菜单均验证过期写入和直接选择无效，异地菜单、无关 ID、其他错误禁用状态、负库存仍拒读，原文不变。见 `tools/test-m4.ts`、`final-check.log`。

### M5　回退与归档同时发生

- 在中断及最近开放通关槽都损坏、自动档已通关时点击继续。`before-ui/combined.png` 只剩往期槽提示。`final-ui/combined.png` 使用相同输入，`GameScene` 将读档消息与归档结果合并，同时显示中断损坏、回退到第一章尾声和往期档去向。
- `tools/test-m5.ts` 同时注入损坏和配额失败，确认未产生副本、恢复后仅补写一份、重复归档复用且保留三个槽的原文。新增用例首次运行时变量重名，修正后专项和综合检查通过。见 `focused.log`、`focused2.log`。
- 首构建 390×844 回退提示盖住触控按钮。`layout-before/report.json` 的遮挡断言重现失败。调整尾声提示位置及宽度后，`layout-final/report.json` 的 390×844 与 844×390 模拟触控验证通过，提示完全位于屏内且与按钮无交集。

### 技术与主流程复验

- 两次 `pnpm build` 分别输出至仓库外 `dist` 和 `final`，类型检查禁用增量写入，Vite 缓存隔离。最终包检查、`pnpm check`、源码和两份改动测试的类型检查、脚本语法、模块公开入口及差异检查通过。见 `build-id.log`、`final-build.log`、`final-package.json`、`final-check.log`、`final-static.log`、`modules.log`。Three.js 独立包仍有 687.43 kB 体积警告。
- 终构建 `final-compat/report.json` 验证 v5 和 v6 单档恢复，比较强刷前后种子、坐标、远征携带物、时钟和队伍，潜入抵达停车场且敌意不增加。另从新游戏实走七天准备、灾难、伊芙、物流、转移伤员、开放及重开，撤回后禁用出面，跟随到场后可用。见 `final-compat/v5-camp-away.png`、`final-compat/v5-camp-restored.json`、`final-compat/sela-present.png`。
- 使用同次实走的 `final-compat/completed.json` 验证自动档回退与往期补写、空间不足、已有往期档复用、重开和复读。1440×900 桌面与模拟触控通过。见 `final-compat/fallback-history.png`、`final-compat/fallback-quota.png`、`final-compat/fallback-landscape.png`。
- 首构建与终构建均通过标题联网缓存后关页禁网冷启动及同源双周目。以终构建 `final-offline/report.json`、`final-offline/outcomes.json` 为准。接纳伊芙、医疗投入、房车物流、守门 30.5 秒、开放聚落。拒绝伊芙、徒步通信、败退丢失 9.1 负重、恢复后完成中继、断电 24 小时、封闭地堡。两次通关槽写入不足都阻止覆盖，重载自动档后补写成功。第二次重开后复读第一周目，报告一致。禁网后 291 次响应全部来自 Service Worker。
- `replay.log` 共 278 份测试存档读取、另存中断和复读通过，来源原文未变。v4 共 70 份、v5 共 19 份、0.6.0 v6 共 56 份、1.0.0 v6 共 133 份。含历史档 256 份、本轮 M4 取样 2 份及终构建两组流程 20 份。`migrated-v1.json` 至 `migrated-v6.json` 为各版本迁移样本。
- `browser-totals.json` 统计 M4 取样、修复前复现及终构建的单击续玩、兼容、禁网共五组。Chrome 159 共 96 张截图、460 次响应，无请求失败或控制台错误。兼容流程有一条、禁网流程有两条 Three.js Context Lost 信息，后续均正常完成。首构建、布局反例及其单项复测单列。`ports.log` 核对临时端口已释放，`index-check.log` 检查报告 186 个链接、12 张主图及三种视口。
- `baseline.txt`、`version.txt` 核对本地 main 及 `631d77c` 祖先。用户未提交的 `tsconfig.tsbuildinfo` 保持原 SHA-256 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅记录 `stale_daemon`，未重启、推送或发布。

**待独立复审**　第三轮两项反馈已修复并自行复验。真机触控及性能、扬声器听感、首次自然通关时长未实测。未复测此前 28 倍 CPU 限速的 24.8 fps，保留低于目标的记录。整章独立验收尚未完成。

## UI 修复第 1 轮 · 2026-12-24

本地 main 基线 `0b78406`，实现 `c6e9e4b`，1.0.0、存档 v6。按 ui_accept 的 P1、P2 收口。运行时仅改 `src/ui`，沿用只读世界投影和互动入口。未修改战斗判定、存档、经济或结局逻辑。

[截图对照及自测报告](file:///Users/miaozhuang/Last-Light-1.0-evidence/fix-ui-0b78406.wG9YTq/index.html)　目录 `/Users/miaozhuang/Last-Light-1.0-evidence/fix-ui-0b78406.wG9YTq/`。命令见 `commands.txt`，终构建目录为 `ready/`。

### 反馈与自测

| 项目 | 修复及复测 | 证据 |
| --- | --- | --- |
| P1 · 844×390 物流混战 | 旧版两只 45 生命灰壳犬互相遮挡，伊芙与第三只敌标重叠。改用稳定编号、错位标签和指向单位的连线。青绿菱形标同伴，三角标预警，虚线标下一次互动，琥珀实心标及准星标当前锁定。交火时收起非撤离地名，保留地标、撤离方向和出口。 | `before/touch-start.png`、`ready-cases/touch-locked.png`、`ready-cases/touch-warning.png`、`mainline/accept-exit.png` |
| P1 · 目标切换 | 同一验收存档的桌面 1440×900 按 E、模拟 844×390 与 390×844 点互动，均先锁定 03 再切换到 01。校验场内编号、当前准星、底卡待选和队友。新游戏另一次实走从 01 切至 03。 | `ready-geometry.log`、`ready-cases/cases.json`、`mainline/accept-locked.png`、`mainline/accept-switched.png` |
| P2 · 保存与战果 | 旧包提示遮住谈判食物代价、战果和下一幕。改入事件标题行，短横屏袭扰四个方案分两列，结局操作同行。打开时读到食物 −4、伤势与弹药。消息消失前后逐行比较坐标，战果和按钮没有移动。封闭线多一行败退损失也无滚动溢出。 | `before/watch.png`、`before/first.png`、`ready-cases/watch.png`、`ready-cases/first.png`、`ready-cases/clear.png`、`ready-closed/cases.json` |
| P2 · 北门和中断 | 竖屏北门记录避开事件横幅，回退原因、地点及配额失败仍显示。战斗中的恢复提示避开按键和敌标。另测前院断电与守门，退守点同时避开队友面板和门闩操作。 | `ready-layout/fallback-quota.png`、`ready-cases/portrait-start.png`、`ready-cases/yard-fight.png`、`ready-yard/cases.json` |
| P2 · 输入提示 | 触屏按可见按钮名显示互动、攻击、强光、救助、队友命令、取消与撤离。旧档提示只在显示时适配。桌面继续显示快捷键。场景、选择和快捷键的回归断言在 `tools/test-m4-browser.mjs`、`tools/test-m5-browser.mjs` 和 `tools/test-storage-browser.mjs`。 | `ready-cases/desktop-locked.png`、`ready-cases/negotiate.png`、`ready-defend/accept-attack.png`、`closed-line/refuse-ambush.png` |

### 失败与复测

- 旧版生产包取自 `verify-0b78406.M5eoB3/dist`。读入 UI 验收实走的仓库中断、前院、签收与结局存档。仓库样本仅补齐中断档外层元数据。旧包五项遮挡反例在 `before/cases.json` 复现。终包 16 个场景采样的相关控件未检出交叠，弹层只比较前景。另用此前 E2E 的封闭档、verify 的通关档定向回放。
- 初版中断提示碰到竖屏按钮和前院敌标。脚本一度把 °C 误判为按键，另因“开门”同时出现在两个按钮的说明中而停下。调整提示、文案和断言后复测。见 `first/portrait-start.png`、`first/yard-fight.png`、`cases.log`、`touch.log`。
- 开放、封闭面板先后多出 1、6 像素滚动留白，调整宽度及标题间距。竖屏袭扰时北门还会碰到队友面板，单纯下移又碰到门闩，最终将该标记移到指令栏侧边。见 `compare.log`、`closed.log`、`yard-before.log`、`yard-after.log`、`ready-yard.log`。

### 主线与技术复测

- Chrome 159.0.8154.113，Apple M2 Pro、32 GiB。本轮用两份隔离的空存储从标题新游戏实走。`candidate` 构建的接纳线完成医疗、修车、房车物流、守门、开放及重开。`mainline/night-performance.json` 在模拟 844×390 省电画质下采样 19.98 秒，浏览器提交平均 60.01 fps，P95 21.5 ms，实战清仓 30.5 秒。去掉短屏标题下边距后的 `ui` 构建实走拒绝线，完成徒步通信、败退损失 9.1 负重、恢复中继、断电、封闭及重开。见 `mainline/report.json`、`closed-line/report.json`。
- 最后调整前院退守标记后，终包 `ready` 复测三视口战斗、横屏两结局、竖屏前院两方案、v5/v6 营地单档、回退与归档提示。用本轮两线第 5 天原始签收档及同种子早期存档重走升级到结局。横屏守门 30.5 秒，弹药 −4，住户 7/7。竖屏断电隐蔽 16.5 秒，停电 24 小时，住户 2/4。均完成四人回访、取消及确认重开、刷新、手动槽保留、通关档复读与回标题。见 `ready-defend/`、`ready-hide/` 的 `outcome.json`、`report.json`。
- 两次从头实走及终包六组定向复测共 134 张截图、585 次 HTTP 200，无请求失败、页面异常或控制台错误。`ready-layout/report.json` 一条 Three.js Context Lost 信息，后续操作正常。早期失败、基线复现与中间复测独立留存。`totals.json`、`ports.log`、`index-check.log` 记录统计、临时端口释放及报告 69 个链接、34 张主图和三种视口的检查。
- `pnpm check`、`pnpm exec tsc --noEmit --incremental false --noUnusedLocals --noUnusedParameters`、三个改动脚本的 `node --check`、`pnpm build --configLoader runner`、`node tools/check-m6-build.mjs`、模块入口及差异检查均通过。构建与 Vite 缓存独立置于证据目录。见 `ready-check.log`、`ready-build.log`、`ready-stats.json`、`modules.log`。Three.js 仍有 687.43 kB 体积警告。
- `baseline.txt`、`version.txt` 核对 `631d77c` 祖先及用户 `tsconfig.tsbuildinfo` 的 SHA-256 `2f8884e87fead98f8ef98780ade3991c09c1f9a01b97869f4a44a60d239e5fc9`。仅记录 `stale_daemon`，未重启、推送或发布。

**仅交回 ui_accept**　以上是 UI 修复自测。终包从签收档复演后段，未再从标题重走整章或复跑禁网整章。未重跑 review、verify 或 e2e_verify 节点。真机触控与帧率、扬声器听感和首次自然通关时长未实测。未复测 28 倍 CPU 限速。等待 Designer 独立复验。
