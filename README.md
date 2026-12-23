# Last Light · 雪停之前

第一章 1.0.0 本地候选。玩家从灾前七天的地堡出发，穿过停电的商街，接应伤员、经营避难所、出城远征，最后在袭扰后决定是否对外开放。

完整企划见 [`docs/game-design.md`](docs/game-design.md)《雪停之前》完整游戏企划。设计树见 [`docs/design-tree.md`](docs/design-tree.md)，首个可玩版本蓝图见 [`docs/vertical-slice-design.md`](docs/vertical-slice-design.md)，首个可玩版本详细规格见 [`docs/vertical-slice-spec.md`](docs/vertical-slice-spec.md)，首个可玩版本内容实现包见 [`docs/vertical-slice-content.md`](docs/vertical-slice-content.md)，首个可玩版本路线平衡见 [`docs/vertical-slice-balance.md`](docs/vertical-slice-balance.md)，设计冻结审查见 [`docs/design-freeze-review-v0.1.md`](docs/design-freeze-review-v0.1.md)，世界设计见 [`docs/world-design.md`](docs/world-design.md)，核心循环见 [`docs/core-loop.md`](docs/core-loop.md)，经济设计见 [`docs/economy-design.md`](docs/economy-design.md)，角色设计见 [`docs/character-design.md`](docs/character-design.md)，地堡设计见 [`docs/bunker-design.md`](docs/bunker-design.md)，探索设计见 [`docs/exploration-design.md`](docs/exploration-design.md)，敌人设计见 [`docs/enemy-design.md`](docs/enemy-design.md)，故事设计见 [`docs/story-design.md`](docs/story-design.md)，Roguelite 设计见 [`docs/roguelite-design.md`](docs/roguelite-design.md)，表现设计见 [`docs/presentation-design.md`](docs/presentation-design.md)，技术与生产设计见 [`docs/technical-production-design.md`](docs/technical-production-design.md)，设计与开发计划见 [`docs/development-plan.md`](docs/development-plan.md)，待确认决策见 [`docs/design-decisions.md`](docs/design-decisions.md)。

## 快速运行

```bash
pnpm install
pnpm dev
```

`pnpm build` 验证生产构建，`pnpm check` 验证内容、资产和领域规则。

## 运行时

`src/ui/GameScene.tsx` 是第一章场景入口。它使用 React Three Fiber、程序化低模、跟随相机、基础建筑碰撞、空间交互提示、桌面键盘和移动端触控输入。仓库只保留这条 Web 3D 运行时入口。

## 目录协议

- `src/domain` 拥有游戏规则、状态和纯函数，不依赖 `content`、`storage`、React、mz-3d-viewer 或渲染实现。
- `src/domain/index.ts` 是领域公开入口。`src/ui` 通过它调用状态动作、地图数据、碰撞边界和世界投影，避免依赖领域内部文件。
- 领域动作的输入是 `GameState` 与原子动作参数，输出是新的 `GameState`。`GameState` 保存 `schemaVersion`、`contentVersion`、`worldSeed` 和完整世界状态。`movePlayer`、`interact`、`stepSimulation`、`togglePause` 和 `chooseEvent` 都是纯状态变换，副作用由调用方管理。
- `src/domain/district-collision.ts` 提供 `getMapBounds(mode)` 和 `resolvePlayerPosition`。城区使用楼层与建筑碰撞，三个外围区域共用掩体碰撞及射线遮挡，移动失败时保留上一位置。
- 地图定义道路、地块与环境物件。`WorldSnapshot` 额外投影卷门、药柜和地堡灯的状态。渲染器只读。
- `src/domain/world-projection.ts` 接收 `GameState`，输出只读 `WorldSnapshot`，其中包含玩家、建筑、角色的 Three.js 世界坐标和附近交互列表。室外按阶段投影出场人物，地堡按值班时间投影岗位和伤员，其余室内按指令显示同行人，外围投影队伍和敌方预警。它只负责像素坐标到世界坐标的投影，不改变领域状态。
- `src/content/index.ts` 是内容 ID 的公开入口，再导出 `src/domain/content-ids.ts` 的协议常量与类型。`pnpm content:check` 会校验文档清单、内容登记和领域/UI 运行时 ID，M6 覆盖 145 个流程 ID。
- `src/storage/index.ts` 是版本化存档的公开入口，负责 envelope、主存档、备份恢复、完整字段形状校验和损坏结果；拒绝高于当前 schema 的未知版本。`src/settings/index.ts` 负责可访问性设置的读取和保存，保存失败由 UI 提示降级。
- `src/assets/index.ts` 是角色资产的公开入口，`src/assets/manifest.ts` 负责运行时 assetId、URL 和降级状态，`pnpm assets:check` 通过公开入口核对它与公开 manifest。
- `WorldSnapshot.mode` 区分城区与 `logistics`、`relay`、`lab`，外围路线有各自的节点、障碍和道路数据，渲染器不复用城区地块。
- 允许依赖：`content → domain`、`storage → domain`、`ui → domain + storage + settings + assets`；`domain` 不依赖 `content`、`storage` 或 UI。
- `src/ui/GameScene.tsx` 是唯一运行时场景入口，负责基于 Canvas/WebGL 的 React Three Fiber 场景渲染。
- `docs` 记录美术、机制、资产管线和后续验收标准。

## 第一章 M1–M6

从标题确认新游戏，E 查看地堡维修记录。向西走到车库坡道，向北升卷门、穿过车库，在商街药店取药。原路返回包扎值守员，向南出车库，再往东回家。按 M 查看已知地点，Esc 暂停、存读档或返回标题。触屏按住方向，点「互动」或场景动作。地堡可继续探索或明确休息。按天开放的安排只能领一次。

走到建筑南侧，F 或点「开门」进入。向北走到工作台，E 调查，移动或再次互动取消。完成后再按 E 拾取。I 打开背包，食物和水恢复体力，药品治疗，地堡内外可转移物资。南门出屋，住宅、物业、车库和地堡另有东侧楼梯。M 检查已知地点、走过的路、目标、准备和日报。J、K 攻击，变电站南门遇险时 E 丢包撤回。触屏可直接点场景动作和背包，用方向键和冲刺键移动。

第 -1 天接下夜班，去药店南侧斑马线值守。也能自由行动到午夜。停电后敲响警铃，等塞拉从车库折返，向南下坡道，沿 B1 向东开闸，到地堡北侧控制台封门。雪障封住商街东口，可从西面绕行。备用回路、净水、门禁、广播、医药和仓储影响夜间损失或救援耗时。

封门后在地堡门口按 E 处理首日事务、收听次日广播、接应第三天的来客，也可主动休息到 06:00。F 入堡，北侧值班台检修、提前投入医疗或更换外勤人员，西侧床边安置、换药。靠近值班者交谈，医院和维修厂可邀请轮班。按 L 或点账本可查收支、床位、人员经历、设施与生存状态。在街区可命令同行者跟随、守点或撤回。处理来客后第四天 06:00 起可在环线检查站徒步出发。房车要修好且至少有 3 份燃料，车库可查看车况。

第四天 06:00 起，在环线检查站选东部物流、北侧高架通信或西侧实验区，也可以亲自走到北侧高架和西侧隔离带。紧急撤离 R 需 3 秒，受击或移动会中断，X 取消。Z 跟随、C 守点、V 让同伴撤向入口。E 切换锁定，J 或鼠标左键近战，K 或右键停步射击。1 包扎、2 强光驱犬、3 扶起倒地同伴。触屏点同行人面板和「近战」「射击」。仓库正面作战要守住卷门 32 秒，离开灯柱范围暂停开门。攻击线路会被货箱和工棚挡住。交火和守门期间暂停键仍可用，地图与账本在脱战后开放。

交战时，青绿菱形标出队友，敌人编号旁的三角符号表示即将发动攻击。实心琥珀色标签和准星指向已锁定的敌人，虚线框标出下一目标。对照底部编号，按 E、点「互动」或直接点锁定卡切换。撤离方向留在同行人面板。

车间、营地、实验区交战达到满级警戒时，首批敌人退走后沿枪声追来的犬群会分批出现。追击期间可以移动、包扎或按 R 撤退。

绿灯处撤离或紧急撤回后，到地堡门前签收。回程单据会显示带回或丢失的物资。签收时可先治疗、加床或清点，早到会休息到第五天 06:00。升级前可再次出发，已取空的地标不会补货。账本的「远征」页保留最近十二张单据。选定升级后在门外按 E，可以值守到第六天 18:00。已经过时的活动直接开始，不会倒拨日期。

进入前院后，南侧横闩可加固，东侧是配给与伤员接应点，西侧有电闸和维护通道，北侧是内门。沿目标方位行走，在灯圈中按 E 开始操作。守门时守在闩旁或击退来敌。谈判先备货再到闩下举旗。断电后退至北门静候。转移时把担架从东送到西。移动、X 或受击中断手头操作。R 退守内门，留下损失后继续。战斗、掩体和队友指令沿用远征按键，消耗地堡库存。

回门前收听至第七天 06:00。抄录频率可稍后回来决定。选择开放聚落或封闭地堡后，在前院按 M 看岗位，E 与同伴说话或听留言，北门看第一章记录。尾声可以随时回访。重开需要确认。

### 运行时约定

- UI 经 `src/domain/index.ts` 调用 `stepSimulation(state, elapsedMs)`、`interact(state, targetId)`、`chooseEvent(state, choiceId)`。纯函数返回新状态，暂停、过期选择或不可用操作保留状态或给出日志。绝对分钟派生日期。实时、行动和等待共用结算，遇灾难事件停下。地图、HUD 和存档共用 `knownBuildings`、`getNearbyInteractions`、`districtGoal`、`getLocation` 与 `roomHint`。`buildings` 随当前区域切换，出发时城区存入 `inactiveBuildings`，回城按清点记录恢复外围。低温、伤势与携带物随队保存。
- `GameState.district` 持有当前楼层、已调查/取空地点、搜索截止分钟、背包、经过的道路、折返阶段、信号时间、损失与当日治疗用药。`interact(s, 'enter')` 在当前南门进入，`interact(s, 'search')` 仅在柜台启动，`interact(s, 'cancel')` 可撤销。无目标 ID 时 E 使用开门以外的首个可用动作。`manageCargo(s, 'store', 'water')` 一次存入全部背包水，`pack` 和 `use` 每次一份，条件不足返回原状态。`stepSimulation` 在绝对时钟上完成调查并驱动塞拉折返。`WorldSnapshot` 给出局部坐标、柜台、灯光与救援事实，场景和碰撞读取相同室内障碍和雪障。内容公开入口同步导出 `STATIONS`、`cityActions` 与 `NIGHT_STAGES`。
- `GameState.shelter` 保存通信、伤员、队友指令、经历、生存指标、当班累计和近七份日报。`dutyDay(s)` 以 06:00 为界。`occupancy(s)`、`patientPlace(s, i)`、`facilities(s)`、`vanStatus(s)` 和 `createWorldSnapshot(s)` 从同一世界查询床位、供电、岗位、车况和灯光。物资按阶段归 `resources`、`district.bag`、`expedition.carried/loot` 或待签收单据，日报统计不另存一套库存。日常消耗与一次性救援配给、安装及交通分开入账。
- 调用方按 `chooseEvent(interact(s, 'care'), 'care.a')` 换药，`chooseEvent(interact(s, 'desk'), 'desk.repair')` 修车。照护、换班和救援沿用已校验的事件选择，取消不扣费。`commandCompanion(s, 'guard')` 在街区和外围固定同行者位置，重复、暂停或室内指令保留原状态。岗位移动由绝对时间计算，交谈与画面使用同一位置。人员与日程均由领域层直接返回，UI 打开账本暂停输入和模拟，关闭时清理菜单，指令交给原存档入口。
- `chooseEvent(interact(s), 'expedition.prepare.relay')` 要求第四班起、已处理伊芙且靠近出发点。选择页按实际库存展示装载量。`payload(expedition)` 统计随身与战利品，两者合计不能超过 `capacity(vehicle)`。`commandCompanion(s, 'return')` 只改变队友命令。`fieldAction(s, 'escape')` 启动全队撤退，`fieldAction(s, 'cancel')` 中止。`attack(s, 'ranged')` 验证移动、射程、冷却、携带弹药与视线，无效时保留库存并返回相应提示。`stepSimulation` 负责倒地、施救、蓄力、追击与撤回。所有计时用统一游戏时钟，暂停不计时。UI 不维护战利品副本或额外计时器。
- v6 由 `GameState.finale` 保存袭扰倒计时、门损、伤势、耗弹用药、停电截止、结算和回访。`chooseEvent(interact(s), 'chapter.wait')` 在地堡门前推进至当前值守窗口。`chooseEvent(s, 'raid.hide')` 进入实时前院，靠近电闸 `interact(s, 'station')` 开始操作，`fieldAction(s, 'cancel')` 取消本步。`stepSimulation` 统一推进移动以外的耗时和伤害。`WorldSnapshot.yard` 在前院之外为空，场内从同一状态投影门、任务点、担架、照明和回访人员。`chapterReport(s)` 读取结局事实，事件重复或位置不符不会再次结算。领域只返回状态和日志，UI 负责输入、保存提示与重开确认。
- `readSlot('primary')` 通过 `migrateFinale` 在内存中迁移旧档，`tools/fixtures/save-v5.json` 来自 da71fa9 的物流签收、升级净水站后门外存档。袭扰前的旧菜单重新核算日期。已结算的旧档维持原损益和旧观望结局，不补算现场明细。v6 拒绝错误阶段、越界计时器、错误队伍、异地操作及冲突结局。前院战斗只能写 `interrupt`。`saveGame(s, Date.now(), 'archiveOpen')` 只接受开放通关状态，封闭对应 `archiveClosed`。同类型新种子替换最近档前先保留原文，`pastEndings()` 返回可交给 `readSlot` 的往期只读槽。空间不足或迁移失败会提示并保留旧档。归档和自动档分开写入，同源存储的容量限制仍适用。
- `GameState.field.breach` 由当前地点区分仓库卷门与满级警戒追击。`validBreach(s, node, left)` 为存档校验剩余秒数。仓库计时上限 32，车间、营地、实验区有追击标记才允许 30 秒倒计时。`field.remaining` 保留撤退时剩余秒数和敌队。安静清场不调用追击，追兵退散后结算一次。
- v5 保存 `GameState.field` 的已清点地点、掩体损坏、未清完的敌队、卷门倒计时、行动和远征单据。`WorldSnapshot.foes` 给出敌人、预警瞄点与弱点，`cover` 与移动和视线共用。失败后 `retreatAfterDefeat` 仅在失能时接受，丢失携带物，返回后 `chooseEvent(interact(s), 'return1.store_resources')` 仅签收一次。v4 用 `tools/fixtures/save-v4.json` 复验战斗档，原版已回城者保留旧入库结果。早期 v4 账本若整套缺少四项一次性支出，保留库存并标记历史明细缺失。局部缺列、无效地标、超重或重复结算状态拒读，旧档失败保持写保护。
- v4 在 `src/storage/index.ts` 校验互斥决定、伤员、当班记录、同伴及可用选项。读取 `tools/fixtures/save-v3.json` 可复现 74cfa0c 首日已接纳路线。v1–v3 只读迁移，保留已付资源和已结算决定，旧的未提交救援、出发等菜单回到场景重新交互。已接纳者不再接应，按第四天开放规则继续。旧记录没有的日报从下次交班生成。
- UI 经 `src/storage/index.ts` 调用 `saveGame(state, Date.now(), 'slot1', confirmed)`，按返回的 `ok` 和 `message` 显示结果。`readSlot('slot1')` 精确读取，`loadGame()` 读自动或上一备份，`continueGame()` 优先较新的中断。成功返回来源、时间、迁移标志和状态，失败返回原因，不改写。写入只使用同源 localStorage。旧版按地图 ID 补齐，旧坐标被墙占用时移到地堡门前。v2 校验两区、时钟和角色，迁移失败和未知版本受写保护。`tools/fixtures/save-v1.json` 来自 631d77c 的新游戏，`save-v2.json` 由 512c7fe 生成。v3 保留两区旧建筑、库存、探索和日报基线。旧档若正在灾难夜，从停电开始救援。已经渡过当夜的档案标记已封门，历史损失记零，不补扣。无效楼层、越序折返、错误搜索截止或错配容器拒绝读取。
- 自动档只在安全变更后轮换上一有效备份。过区同步完成，先写独立中断，再写结算后的安全点。搜索中、灾难夜未封门、战斗、失能、隐藏、刷新与返回标题用 `interrupt`，不会轮换主档。中断恢复暂停，继续后不补算离线时间。手动槽仅在确认后覆盖，通关档由读档菜单单独列出。新游戏重新生成世界种子。UI 卸载时释放输入、页面事件和动画帧。
### 1.0.0 呈现、存档与离线

- `createWorldSnapshot(state)` 新增 `weather` 与 `working`，从同一个时钟、野外任务和搜索计时器取值。`GameScene` 保留状态和输入的所有权，`Stage` 在第一次进入游戏后加载 Three.js，按地点选择街区、室内、外围或前院。加载期间保留按住的方向，场景就绪再计时。失败会暂停，重新载入后可继续。读档和重开清除短期脚印与动作。画面和混音都不修改领域状态。
- `loadSettings()` 支持 `volume`（0–100，默认 45）和 `quality`（`auto`、`low`、`high`）。`saveSettings({...settings,volume:0})` 返回写入结果。异常时当前设置仍可使用。自动档对粗指针、至多四核或持续三秒低于 36 fps 的设备降低画质。省电保留接触阴影和预警，减少粒子，关闭实时投影，大屏降低渲染分辨率。减少动效可单独关闭飘雪和步态摆动。
- `ui` 内部的 `useSound` 按画面投影混合风声、机组、无线电、脚步、交火和预警。首次键盘或指针操作后启用，暂停、进入菜单和静音时挂起，卸载后释放。音频不可用时可继续使用 HUD。跨模块只经 `domain`、`settings` 和 `storage` 的公开入口。
- v6 内容 0.6.0 在 `readSlot` 中验证后更新为 1.0.0，保留世界版本格式、种子与日期。`tools/fixtures/save-v6.json` 为 M5 独立测试的前院战斗中断。内容版本冲突、未知版本或数据损坏时保留原件。
- `src/assets/index.ts` 和历史高模供审计，生产入口使用原创实时几何。`vite.config.ts` 只复制应用壳，生成带版本和哈希分包名的 `precache.js`。分区按需执行，首次联网安装服务工作线程时也会预取尚未到达的区域，确保禁网重开。开发服不注册。模型取舍见 [资产审计](docs/generated-assets.md)。

### 1.0.0 异常恢复与重试

- `storage` 和 `ui` 经 `src/domain/index.ts` 查询事件。`validShelterEvent(s)` 按阶段、日期、地点、队伍和现有资源重建本次事件，对照选项顺序、ID 和禁用状态。无当前事件时允许读档，错配时拒读并按已有规则回退。`getValidChoices(s)` 对错配返回空数组，`chooseEvent(s, id)` 再查一次，失效选择原样返回，不结算。营地出面要求塞拉是当前同行人、跟随、在行动中且未倒地，距营地小于 82 地图单位。撤回后可暂时离开，再下达跟随指令，等她到场后重新交涉。
- `ui` 在通关、续读通关记录、暂停重试和确认重开时调用 `src/storage/index.ts` 的 `archiveEnding(s, Date.now())`。它将已完成的状态解除暂停后存到对应结局槽。同种子同结局在当前或往期已存在时返回原 `savedAt`，不轮换。不同种子轮换失败会撤销本次新增的往期副本。`pastEndings()` 包括旧版观望结局。`readSlot` 保持只读。`saveGame` 覆盖自动档或中断前保护可能丢失的通关记录，确认新游戏还会检查独立中断。补写失败返回 `{ok:false, code:'archive', message}`，UI 停在确认页并保留旧进度。仅 `storage` 写同源存档。
- `storage` 在只读解析中先完成版本迁移，再经领域公开入口调用 `migrateCampEvent(s)`，覆盖 M4 的 v5 和早期 v6。早期菜单只看塞拉身份与生命。若营地现场已禁止她出面，纯函数仅替换这一选项，再校验完整世界、选项顺序与可用性。`continueGame()` 或 `readSlot('interrupt')` 返回 `migrated: true` 及更新提示，原文不变。其他 ID 错配、异地菜单、错误资源仍拒读。写入和提交沿用严格校验。
- 最近通关槽不可读时，`archiveEnding(s)` 仍按同种子、同结局查找可读的往期记录。找到则返回原保存时间，未找到则在 `archiveOpen.<时间戳>`、`archiveClosed.<时间戳>` 或 `archiveSignal.<时间戳>` 中另存，碰到已占用键递增避让。损坏、迁移失败和未来版本原文都保留。`SaveResult` 成功时可携带 `pastEnding`，直接读回可用 `if (result.ok && result.pastEnding) readSlot(result.pastEnding)`。确认重开也会传回所用往期槽，UI 提示从读档列表进入。若 `continueGame()` 从损坏中断回退到已通关的安全点，UI 保留 `LoadResult.message` 中的原因与地点，并在同一提示中追加往期档去向或写入失败原因。配额不足仍可重试。
- `createWorldSnapshot(s)` 返回嵌套只读的 `WorldSnapshot`。`combat` 仅含冷却、枪口、闪光和目标，`foes` 复制呈现字段及坐标。`backupPower` 表示有电，`generatorRunning` 表示机组运行。UI 依次用于照明和机组动画、声音，蓄电供电时保留照明并停机。
- `src/main.tsx` 在懒加载 `GameScene` 前安装入口错误边界，失败时显示可重载的提示。`Stage` 仍由场景边界处理。仅点击「重新载入」才刷新页面。

### 本地验证

`pnpm check` 包含领域反例与原主线回归。`pnpm build` 关闭 TypeScript 增量写入。可用 `LAST_LIGHT_OUTPUT`、`LAST_LIGHT_CACHE` 指定独立构建与 Vite 缓存目录。浏览器用例需要已安装的 Chrome 及 Node 可解析的 Playwright（全局安装时通过 `NODE_PATH` 指定模块根目录）。

```sh
export LAST_LIGHT_OUTPUT="$HOME/Last-Light-1.0-evidence/local/dist"
export LAST_LIGHT_CACHE="$HOME/Last-Light-1.0-evidence/local/cache"
pnpm check && pnpm build
M1_REPORT="$HOME/Last-Light-1.0-evidence/local/browser" node tools/test-m1-browser.mjs
```

测试脚本仅在回环地址上提供本次产物，使用独立 Chrome 上下文。按需设 `M1_ROUTE=street` 或 `M1_ROUTE=original` 只跑其中一条路线。用 `M1_ROUTE=district` 运行 M2，追加 `DISTRICT_CASE=lean`、`prepared` 或 `touch` 可单跑。用 `M1_ROUTE=shelter` 从新游戏分别走四种救援决定，`DISTRICT_CASE=accept`、`refuse`、`aid` 或 `outside` 可单跑。`M3_TOUCH=1 DISTRICT_CASE=accept` 用模拟触屏重跑接纳线。`M1_ROUTE=field` 运行 M4 的接纳和拒绝两条远征路线，可追加 `DISTRICT_CASE=accept` 或 `refuse`。`M3_TOUCH=1 DISTRICT_CASE=accept` 走触控房车物流线。实测、限制和后续范围见 [第一章进度](docs/last-light-1.0-progress.md)。

M5 从新游戏实走两条独立路线，复用上面的隔离生产构建。单独设置 `M1_ROUTE=field M5_PLAN=pair` 可在同一 Chrome 上下文连走两个周目，第二次重开后复读第一周目。可把 `defend` 换为 `move_wounded` 并加 `M3_TOUCH=1` 做触控转移，把 `hide` 换为 `negotiate` 做谈判。`M5_PATROL=1` 配合 `M1_ROUTE=field DISTRICT_CASE=accept` 独立测试车间、营地与样本库的正面战斗，通过游戏内第二个手动槽回到同一个检查站。

```sh
M1_REPORT="$HOME/Last-Light-1.0-evidence/local/open" M1_ROUTE=field DISTRICT_CASE=accept M5_PLAN=defend node tools/test-m1-browser.mjs
M1_REPORT="$HOME/Last-Light-1.0-evidence/local/closed" M1_ROUTE=field DISTRICT_CASE=refuse M5_PLAN=hide node tools/test-m1-browser.mjs
```


`LAST_LIGHT_OUTPUT` 指向生产产物后，运行 `node tools/check-m6-build.mjs` 检查入口、清单、分包和体积。运行 `M1_REPORT="$HOME/Last-Light-1.0-evidence/local/perf" M1_ROUTE=polish node tools/test-m1-browser.mjs` 测量三种视口的首帧、移动帧间隔和声音，验证静音、画质、重载与资源故障。建议单独运行性能用例。给上述 M5 路线另加 `M6_SAMPLE=1` 可保留各截图时的 WebGL 和 Web Audio 样本以及仓库夜战 20 秒采样。每次使用新的证据目录。

- 仅在标题联网后禁网双通关可用 `M1_REPORT="$HOME/Last-Light-1.0-evidence/local/offline" M1_ROUTE=field M5_PLAN=pair M6_OFFLINE=1 node tools/test-m1-browser.mjs`。查验四个区域由 Service Worker 响应，同源两份归档各自可读。
- `M1_REPORT="$HOME/Last-Light-1.0-evidence/local/tabs" M1_ROUTE=background node tools/test-m1-browser.mjs` 使用临时 Chrome 配置与本机临时端口，要求 Playwright 支持 `connectOverCDP` 的 `noDefaults`。默认焦点模拟会让后台页继续报告可见。此用例关闭模拟，检查四核画质降级、手动恢复精细、独立切页、冻结、音频与安全点。

- 复测归档失败时，在上方开放路线加 `M5_QUOTA=resume`，在封闭路线加 `M5_QUOTA=retry`。前者阻止覆盖并从自动档补写，后者释放模拟限额后在暂停菜单重试。仅专用槽写入被模拟拒绝。`M1_ROUTE=polish` 会单独拦截标题与场景分包并核对每次请求失败。
- `M1_REPORT="$HOME/Last-Light-1.0-evidence/local/motor" M1_ROUTE=shelter DISTRICT_CASE=accept M6_SAMPLE=1 M6_BATTERY=1 node tools/test-m1-browser.mjs` 在地堡休息至燃料耗尽，比较运行、蓄电和刷新后的机组增益。

- `M1_REPORT="$HOME/Last-Light-1.0-evidence/local/compat" M1_ROUTE=compat node tools/test-m1-browser.mjs` 分别从 `tools/fixtures/save-v5-camp.json` 与 `save-v6-camp.json` 单档续玩。两份样例分别是 da71fa9 和 9ebf2c7 生产版在 Chrome 撤回塞拉、打开流寇营地后强刷写出的原始快照。再从新游戏走通原主线，用本次完成的自动档验证中断损坏与补写往期档同时发生时的两种提示、最近槽损坏、同种子往期档复用、配额失败及补写重开。各组使用独立上下文。
