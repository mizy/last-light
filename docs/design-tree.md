# 《雪停之前》完整游戏设计树 v0.1

## 1. 文档用途

这份文档是《雪停之前》的设计总索引。

`game-design.md` 保留项目总纲，其他文档按设计分支展开。每个分支都需要完成规则、内容、例子、边界和验收标准，之后才进入实现。

设计状态使用以下标记。

- **总纲** 已经写入项目方向，但可能继续拆分
- **提案** 已有可玩的推荐方案，等待设计锁定
- **已定** 规则已经确定
- **待设计** 还缺少足够细节
- **待实现** 设计完成，尚未进入代码
- **已实现** 已经有代码和验证结果

## 2. 设计树

```text
《雪停之前》
├── 00 项目总纲
│   ├── 项目定位与目标体验
│   ├── 三个时代
│   ├── 固定初始城区小区 + 程序化外围区域
│   ├── 长期目标与首个可玩版本边界
│   └── 技术、美术与声音方向
│
├── 01 世界与时间
│   ├── 灾难因果与真相
│   ├── 七天倒计时
│   ├── 灾难当天时间线
│   ├── 灾后人口与文明断代
│   ├── 固定初始城区小区地图
│   ├── 程序化外围区域
│   └── 三时代的世界变化
│
├── 02 玩家体验与核心循环
│   ├── 玩家身份与初始资产
│   ├── 一天的时间结构
│   ├── 准备、远征、返回和休息
│   ├── 风险、收益与失败
│   ├── 选择如何改变世界
│   └── 休闲、生存和硬核模式
│
├── 03 生存与经济
│   ├── 食物、净水、燃料、电力
│   ├── 药品、建材和弹药
│   ├── 人口容量、士气和信任
│   ├── 寒冷、伤势、疾病和心理压力
│   ├── 资源生产链
│   ├── 消耗、短缺和恢复
│   └── 时代之间的经济变化
│
├── 04 地堡、营地与房车
│   ├── 地堡空间结构
│   ├── 房间功能和升级
│   ├── 居民分工
│   ├── 生活空间与关系事件
│   ├── 防御和袭扰
│   ├── 房车修复与远征
│   └── 地表聚落与文明重建
│
├── 05 NPC、队伍与关系
│   ├── 50 名 NPC 的身份分类
│   ├── 10 名重点角色
│   ├── 五人核心队伍
│   ├── 居民、工作人员和队友
│   ├── 救援、协助、投靠和合并
│   ├── 好感、忠诚、安全感和心情
│   ├── 离开、死亡、回归和关系修复
│   └── 塞拉的终身护契
│
├── 06 探索、战斗与程序化区域
│   ├── 区域模板
│   ├── 世界种子与区域种子
│   ├── 地标、路线和撤离点
│   ├── 搜刮、运输和资源带回
│   ├── 潜入、近战和枪械
│   ├── 敌对势力与区域威胁
│   ├── 临时 NPC 和区域事件
│   └── 区域结果回写固定初始城区小区
│
├── 07 随机事件与主线
│   ├── 事件结构
│   ├── 事件前置条件
│   ├── 事件选择与后果
│   ├── 事件链和延迟后果
│   ├── 第一幕，最后七天
│   ├── 第二幕，灰烬之下
│   ├── 第三幕，雪停之后
│   ├── AI 真相线
│   ├── 塞拉个人线
│   ├── 重点角色个人线
│   └── 结局矩阵
│
├── 08 Roguelite 与世界重开
│   ├── 当前世界状态
│   ├── 远征状态
│   ├── 死亡与重开
│   ├── 局外继承
│   ├── 新区域与新事件解锁
│   ├── 难度模式
│   └── 固定剧情与随机内容的组合
│
├── 09 表现与交互
│   ├── 视觉命题
│   ├── 初始城区小区、地堡和外围区域的画面层级
│   ├── 角色立绘与模型
│   ├── UI 信息层级
│   ├── 环境声、角色声和事件声
│   ├── 字幕和对白表现
│   └── 可访问性
│
└── 10 技术与生产
    ├── 内容数据结构
    ├── 游戏状态和事件日志
    ├── 存档与读档
    ├── 程序化生成数据
    ├── 资产清单与资源降级
    ├── 性能目标
    ├── Storybook 验收状态
    └── 版本里程碑
```

首个可玩切片的实现级补充文档包括：

- [`vertical-slice-content-map.md`](vertical-slice-content-map.md) 内容映射
- [`combat-design.md`](combat-design.md) 最小战斗规则
- [`overcapacity-ui-spec.md`](overcapacity-ui-spec.md) 超容 UI 规格
- [`long-term-design-spec.md`](long-term-design-spec.md) 长期版本系统规格
- [`realtime-implementation-prep.md`](realtime-implementation-prep.md) 实时世界实现准备包
- [`realtime-gameplay-design.md`](realtime-gameplay-design.md) 实时探索与可玩性设计
- [`realtime-map-design.md`](realtime-map-design.md) 实时地图与交互点设计
- [`npc-realtime-behavior-design.md`](npc-realtime-behavior-design.md) NPC 实时行为设计
- [`initial-residential-district-design.md`](initial-residential-district-design.md) 初始城区小区完整玩法设计
- [`2d-demo-plan.md`](2d-demo-plan.md) 2D 实时玩法 Demo 计划
- [`agent-control-design.md`](agent-control-design.md) AI Agent 操作与评测设计
- [`unified-character-control-design.md`](unified-character-control-design.md) 统一角色与控制权设计

## 3. 当前文档对应关系

| 设计分支 | 当前文档 | 状态 |
| --- | --- | --- |
| 00 项目总纲 | [`game-design.md`](game-design.md) | 总纲 |
| 01 世界与时间 | [`world-design.md`](world-design.md)、[`realtime-map-design.md`](realtime-map-design.md)、[`initial-residential-district-design.md`](initial-residential-district-design.md)、[`disaster-design.md`](disaster-design.md)、`game-design.md` | 首版地图和 NPC 内容已定，待实现 |
| 02 玩家体验与核心循环 | [`core-loop.md`](core-loop.md)、[`realtime-gameplay-design.md`](realtime-gameplay-design.md)、[`gameplay.md`](gameplay.md)、`development-plan.md` | 首版规则已定，待实现 |
| 03 生存与经济 | [`economy-design.md`](economy-design.md)、`design-decisions.md`、`game-design.md` | 首版已定，待试玩校准 |
| 04 地堡、营地与房车 | [`bunker-design.md`](bunker-design.md)、`game-design.md`、`development-plan.md` | 首版已定，待实现 |
| 05 NPC、队伍与关系 | [`character-design.md`](character-design.md)、[`npc-realtime-behavior-design.md`](npc-realtime-behavior-design.md)、[`unified-character-control-design.md`](unified-character-control-design.md)、[`long-term-design-spec.md`](long-term-design-spec.md)、`game-design.md`、`gameplay.md` | 统一角色和控制权规则已定，待实现 |
| 06 探索、战斗与程序化区域 | [`exploration-design.md`](exploration-design.md)、[`enemy-design.md`](enemy-design.md)、[`combat-design.md`](combat-design.md)、`game-design.md`、`disaster-design.md` | 首版规则已定，待实现 |
| 07 随机事件与主线 | [`story-design.md`](story-design.md)、[`long-term-design-spec.md`](long-term-design-spec.md)、`game-design.md`、`development-plan.md` | 首版和长期规则已定，内容待实现 |
| 08 Roguelite 与世界重开 | [`roguelite-design.md`](roguelite-design.md)、[`long-term-design-spec.md`](long-term-design-spec.md)、`game-design.md`、`design-decisions.md` | 规则已定，待实现 |
| 09 表现与交互 | [`presentation-design.md`](presentation-design.md)、[`overcapacity-ui-spec.md`](overcapacity-ui-spec.md)、[`2d-demo-plan.md`](2d-demo-plan.md)、`art-direction.md`、`asset-pipeline.md` | 2D Demo 规格已定，待实现 |
| 10 技术与生产 | [`technical-production-design.md`](technical-production-design.md)、[`agent-control-design.md`](agent-control-design.md)、`development-plan.md`、`asset-pipeline.md` | Demo 数据和 Agent 边界已定，待实现 |

## 3.1 首个可玩版本蓝图

首个可玩版本的完整流程见 [`vertical-slice-design.md`](vertical-slice-design.md)。它把设计树中的世界、核心循环、资源、角色、敌人、地堡、事件和结局连接成一条 30 到 60 分钟的可验收流程。

首个可玩版本的实现规格见 [`vertical-slice-spec.md`](vertical-slice-spec.md)，其中包含状态图、逐日内容、远征节点、数值草案、路线和验收脚本。

首个可玩版本的内容实现包见 [`vertical-slice-content.md`](vertical-slice-content.md)，其中包含节点 ID、对白分镜、选择数据、远征地标、敌人遭遇、数值和设计冻结条件。

设计冻结执行计划见 [`design-freeze-plan.md`](design-freeze-plan.md)。设计冻结审查见 [`design-freeze-review-v0.1.md`](design-freeze-review-v0.1.md)。内容 ID 清单见 [`content-id-manifest.md`](content-id-manifest.md)。

七个节点的补充定义见 `vertical-slice-content.md` 第 14 节，三条路线的库存手算见 [`vertical-slice-balance.md`](vertical-slice-balance.md)。

## 4. 每个设计节点的完成格式

每个分支完成时，需要包含以下内容。

### 规则

说明系统如何运行，包含输入、处理和结果。

### 内容

列出角色、地点、资源、事件或资产的具体清单。

### 使用例子

至少写出一个完整的正常流程。

### 边界例子

至少写出一个资源不足、角色死亡、选择重复、远征失败或状态冲突的处理方式。

### 依赖关系

说明这个设计会影响哪些其他系统。

### 验收标准

说明如何判断这部分设计已经足够清楚，可以进入实现。

## 5. 设计推进顺序

### 第一组，世界基线

1. 灾难因果
2. 人口规模
3. 七天时间线
4. 固定初始城区小区边界
5. 三类外围区域的职责

### 第二组，玩家循环

1. 一天如何推进
2. 玩家可以执行什么行动
3. 一次远征如何开始
4. 如何取得收益
5. 如何返回和处理失败

### 第三组，生存系统

1. 七种核心资源
2. 人口消耗
3. 地堡生产链
4. 角色状态
5. 短缺和恢复

### 第四组，角色系统

1. 塞拉档案
2. 三名首批重点角色
3. 居民与队友
4. 加入与离开
5. 关系事件

### 第五组，内容和重玩

1. 第一幕剧情
2. 第二幕开端
3. 两个首版本结局方向
4. 三类外围区域内容
5. Roguelite 存档和继承

## 6. 当前设计状态

已经完成的基础决策包括：

- 固定初始城区小区加程序化外围区域
- 三个时代
- 首个可玩版本边界
- 十项可玩性方案
- 人口稀少和文明断代的目标
- AI、核战争和高能实验灾变因果
- 首个可玩切片的节点、选择、路线和首轮库存账本
- 超容规则、内容 ID 命名空间和领域数据边界

当前设计停止线是补齐内容映射、首版战斗最小规则和超容 UI 组件规格。完成后首个可玩切片进入实现，长期内容继续保持分阶段设计。

## 7. 文档规则

- 总纲只写方向和边界，不承载全部数值
- 详细规则写入对应分支文档
- 已确认内容不能在其他文档中被重新解释
- 提案必须标明假设和影响
- 代码实现不能反向决定尚未确认的游戏规则
- 每次设计确认都要更新本索引中的状态
