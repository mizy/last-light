# 《雪停之前》技术数据与生产验收设计 v0.1

## 1. 技术边界

首版采用浏览器单机架构。

- React 负责页面和交互编排
- TypeScript 负责类型和领域规则
- Three.js / WebGL 负责场景表现
- Vite 负责开发和构建
- mz-3d-viewer 负责组件和状态验收
- JSON 负责内容数据和浏览器存档
- 首版没有后端、账号和多人服务

## 2. 模块职责

```text
src/
├── domain/       规则、状态、纯函数
├── content/      角色、地点、事件和选择数据
├── generation/   世界种子和外围区域生成
├── storage/      存档、读档和版本迁移
├── ui/           页面、面板、场景和交互
├── assets/       资产清单、加载和降级
└── stories/      mz-3d-viewer 验收入口
```

依赖方向必须保持：

```text
content → domain
generation → domain
storage → domain
settings → browser storage
ui → domain + content + generation + storage + settings + assets
stories → ui
tools → public entries
```

领域规则不能依赖 `content`、`storage`、React、Three.js 或 mz-3d-viewer。`schemaVersion`、`contentVersion` 与内容 ID 协议属于 `src/domain/content-ids.ts`，由 `src/content/index.ts` 作为公开入口再导出。

## 3. 核心数据对象

### GameState

保存当前世界的可变状态。

```ts
type GameState = {
  schemaVersion: number
  worldSeed: string
  day: number
  era: '末日前夕' | '末日生存' | '文明重建'
  sceneId: string
  supplies: ResourceState
  population: PopulationState
  settlement: SettlementState
  characters: Record<string, CharacterState>
  locations: Record<string, LocationState>
  relationships: Record<string, RelationshipState>
  flags: Record<string, boolean>
  eventLog: EventLogEntry[]
}

type SettlementState = {
  populationCapacity: number
  threat: number
  morale: number
  trust: number
  security: number
}

type PopulationState = {
  current: number
  capacity: number
  overCapacity: number
}
```

### ExpeditionState

保存当前远征，不直接等同于世界状态。

```ts
type ExpeditionState = {
  regionId: string
  regionSeed: string
  party: string[]
  vehicleId: string | null
  positionId: string
  carried: ResourceState
  discoveries: string[]
  injuries: Record<string, InjuryState>
  completedObjectives: string[]
  status: '进行中' | '已撤离' | '已失败' | '已完成'
}
```

### ContentDefinition

静态内容不写入状态对象。

```ts
type ChoiceDefinition = {
  id: string
  sceneId: string
  label: string
  description: string
  requirements: Requirement[]
  effects: Effect[]
  relationshipChanges: RelationshipChange[]
  logType: string
  logText: string
  nextSceneId: string | null
  terminalAction?: 'restart-world' | 'save-and-exit'
}
```

## 4. 事件日志

事件日志是世界记忆的事实来源。

每条日志至少记录唯一 ID、游戏日、事件类型、参与角色、地点、玩家选择、资源变化、关系变化、建筑变化和后续标记。

日志用于回顾玩家做过的事、触发延迟事件、计算结局条件，以及调试和 mz-3d-viewer 验收。

## 5. 存档结构

浏览器使用版本化 JSON 存档。

```text
last-light/save/
├── current.json
├── backup.json
└── meta.json
```

保存时机包括跨过 06:00 生成日报后、回到初始城区小区后、关键选择确认后、建筑升级完成后和玩家主动保存时。

远征过程中可以保留临时状态，但只有安全点才写入正式存档，具体由游戏模式决定。

解析失败时回退到备份。schemaVersion 不匹配时执行迁移。迁移失败时显示可读错误，不覆盖原存档。

## 6. 状态边界

领域层拥有资源、时间、角色、关系、建筑、事件日志、远征结算和结局条件。

UI 层拥有当前打开的面板、选中状态、动画进度、视角缩放和临时提示。UI 状态不能成为游戏事实来源。

## 7. 程序化生成数据

生成结果必须可复现。输入包括 `worldSeed`、`regionSeed`、`regionTemplateId`、当前时代、区域难度和已保存的区域状态。

生成器输出地标列表、路线连接、资源点、事件点、敌对势力、撤离点和隐藏目标。

同一个世界种子在相同版本和内容包下必须产生相同基础布局。版本升级需要保存内容版本，防止已存档区域无故改变。

## 8. 资产管理

每个运行时资产需要 `assetId`、类型、版本、来源、许可证、文件路径、缩略图、尺寸、碰撞盒和降级资源。

正式资产加载失败时保留占位物，并显示可读的开发错误状态。不能让整个场景变成空白画布。

## 9. 性能目标

- 桌面端常规浏览器保持接近 60 FPS
- 窄屏设备保持稳定交互和可读文字
- 首屏优先加载 UI 和必要占位场景
- 远距离区域使用低细节表现
- 资产按区域和场景延迟加载
- 单次区域不同时加载全部初始城区小区和外围资产

超过 500 kB 的生产包需要记录原因，并优先拆分 Three.js、mz-3d-viewer 和区域资源。

## 10. mz-3d-viewer 验收状态

每个核心组件至少提供初始、资源不足、选择确认、选择结果、角色受伤、远征失败和小屏状态。

第一批入口包括：

- `Game/ResourcePanel`
- `Game/ChoicePanel`
- `Game/CharacterCard`
- `Game/ExpeditionPanel`
- `Game/BunkerPanel`
- `Game/EventLog`

## 11. 生产验收流程

每个功能进入主流程前需要经过：

1. 设计文档确认
2. 领域规则测试
3. mz-3d-viewer 状态展示
4. 真实页面主流程验证
5. 移动端尺寸验证
6. 控制台错误检查
7. 网络和资源加载检查
8. 构建检查

## 12. 版本门槛

### 设计门槛

- 规则有明确输入和结果
- 有正常和边界例子
- 已声明与其他系统的依赖

### 工程门槛

- `pnpm build` 通过
- `pnpm build-mz-3d-viewer` 通过
- 关键领域约束有测试
- 关键交互有 mz-3d-viewer 状态
- 重要页面无控制台错误

### 体验门槛

- 玩家知道当前目标
- 玩家看到行动代价
- 玩家看懂结果变化
- 失败后仍能继续或重试
- 桌面和窄屏可以完成主流程

## 13. 首个可玩版本验收脚本

```text
新建世界
→ 完成至少一天准备
→ 进入灾后状态
→ 接触伊芙事件
→ 选择一条关系结果
→ 准备并进入外围区域
→ 完成或放弃区域目标
→ 主动撤离或失败
→ 返回初始城区小区
→ 处理伤势和资源
→ 升级一项地堡设施
→ 在实时世界中遭遇一次袭扰或夜间事件
→ 读取存档并继续
→ 看到第二幕开端线索
```

## 14. 验收标准

- 规则、内容、生成和 UI 的职责边界清楚
- 存档可以恢复关键世界状态
- 远征状态不会错误覆盖初始城区小区状态
- 生成区域可复现
- 资产失败有降级方案
- mz-3d-viewer 能覆盖关键状态
- 真实页面主流程和构建都通过
- 每个版本都能说明已完成、未完成和已知风险

## 15. 实时模拟边界

领域层使用单一 `WorldClock` 驱动所有连续系统。React 渲染帧只读取领域快照，不能自行累计资源或推进时间。

```ts
type WorldClock = {
  absoluteMinutes: number
  day: number
  minuteOfDay: number
  timeScale: number
  pausedBy: 'none' | 'dialogue' | 'choice' | 'manual-pause' | 'save'
}

type SimulationTick = {
  deltaGameMinutes: number
  previousClock: WorldClock
  nextClock: WorldClock
}

type ResourceState = {
  food: number
  water: number
  fuel: number
  power: number
  medicine: number
  materials: number
  ammunition: number
  fractional: Record<string, number>
}
```

每次模拟 tick 按以下顺序处理：

1. 推进世界时钟。
2. 应用资源生产和连续消耗。
3. 更新角色伤势、疾病、寒冷和疲劳。
4. 更新设施、房车、天气和区域状态。
5. 更新 NPC 日程和敌人行为。
6. 检查事件触发、袭扰和撤离条件。
7. 聚合日报和事件日志。
8. 生成新的 UI 快照。

资源和状态必须使用领域时间计算。UI 刷新频率变化不能影响游戏结果。所有随机事件使用世界种子和事件触发时间作为输入，暂停和恢复不会重复抽取。

## 16. 浏览器后台和暂停规则

- 普通地图、背包和地堡面板打开后，世界继续运行。
- 明确点击暂停后，`pausedBy = 'manual-pause'`，所有游戏模拟停止。
- 浏览器标签页进入后台时，首版自动暂停并显示“游戏已暂停”，避免浏览器节流造成不可预期的资源损失。
- 页面刷新时从最近安全点恢复，不补算页面关闭期间的时间。
- 同一 `SimulationTick` 只能提交一次，重复帧不能重复扣除资源或触发事件。

## 17. Agent Bridge 边界

Web 3D 游戏提供本地 Agent Bridge。它可以读取当前可见状态并提交被授权角色与玩家相同的原子动作。Bridge 不拥有游戏状态，不允许直接写入资源、角色、关系、区域或 flag。角色身份和控制器必须分开保存。

Agent 的观察、动作、结果和回放使用 `contentVersion`、`schemaVersion` 和 `worldSeed` 记录。相同版本、种子和动作序列应产生相同领域结果。
