# 《雪停之前》实时世界实现准备包 v0.1

## 1. 目标

本准备包把实时世界设计转换为首版实现前的工程清单。完成后可以开始编写领域时钟、连续资源结算、事件队列和安全存档。

## 2. 必须先锁定的领域接口

### 2.1 世界时钟

```ts
type WorldClock = {
  absoluteMinutes: number
  day: number
  minuteOfDay: number
  timeScale: number
  pausedBy: 'none' | 'dialogue' | 'choice' | 'manual-pause' | 'save'
}
```

规则：

- 默认 `timeScale = 4`，1 秒现实时间等于 4 分钟游戏时间。
- `absoluteMinutes` 是唯一时间事实来源。
- `day` 和 `minuteOfDay` 由 `absoluteMinutes` 推导。
- UI 不得自行累计时间。
- 每个模拟 tick 只能提交一次。

### 2.2 连续资源结算

```ts
type RateEffect = {
  resourceId: string
  amountPerGameDay: number
  sourceId: string
}

function applyRateEffects(
  state: GameState,
  deltaGameMinutes: number,
  effects: RateEffect[],
): GameState
```

规则：

- 领域层保存资源小数累加器。
- UI 显示整数时只做格式化。
- 资源变化必须记录来源。
- 资源归零立即产生短缺状态。
- 跨过 06:00 只生成日报，不重复扣除资源。

### 2.3 暂停和后台

```ts
type PauseReason = 'dialogue' | 'choice' | 'manual-pause' | 'save'

function setPause(state: GameState, reason: PauseReason): GameState
function resumeWorld(state: GameState): GameState
```

普通地图、背包和地堡面板不暂停世界。浏览器标签页进入后台时自动暂停，重新获得焦点后等待玩家恢复。

## 3. 模拟 tick 顺序

每个 tick 使用固定顺序：

```text
读取真实帧间隔
→ 转换为游戏分钟
→ 检查暂停状态
→ 推进 WorldClock
→ 应用资源生产和消耗
→ 更新伤势、疾病、寒冷和疲劳
→ 更新设施、车辆、天气和区域
→ 更新 NPC 日程和敌人 AI
→ 检查事件、袭扰和撤离条件
→ 聚合日志和日报
→ 生成 UI 快照
→ 写入临时远征状态
```

任何模块不能自行推进时间。事件处理器只能读取当前 tick 的时间，并提交状态变化。

## 4. 首版实时速率表

| 系统 | 领域单位 | 首版规则 |
| --- | --- | --- |
| 食物 | 每游戏日 | 每名居民 -1 |
| 净水 | 每游戏日 | 每名居民 -1 |
| 超容 | 每游戏日 | 每超出 1 人额外 -1 食物、-1 净水 |
| 发电机燃料 | 每游戏日 | -1 燃料 |
| 发电机电力 | 每游戏日 | +6 电力 |
| 修复净水站 | 每游戏日 | +3 净水 |
| 净水站升级 | 每游戏日 | 额外 +5 净水 |
| 超容士气风险 | 每游戏日 | 每超出 1 人额外 -1 |
| 超容安全感风险 | 每游戏日 | 每超出 1 人额外 -1 |

所有按日数值在领域层除以 1440，按游戏分钟结算。

## 5. 事件队列

```ts
type ScheduledEvent = {
  id: string
  eventTime: number
  priority: number
  requirements: Requirement[]
  onceKey: string
  status: 'pending' | 'fired' | 'cancelled'
}
```

规则：

- 事件按 `eventTime` 和 `priority` 排序。
- `onceKey` 防止暂停恢复或重复 tick 重复触发。
- 普通环境事件可以被玩家错过。
- 关键主线事件满足条件后暂停世界。
- 事件触发前再次检查前置条件。
- 事件结果必须通过领域结算，不直接修改 UI。

## 6. 安全存档点

首版正式存档点：

- 玩家主动保存。
- 关键选择确认后。
- 返回初始城区小区后。
- 设施升级完成后。
- 跨过 06:00 生成日报后。
- 远征失败或主动撤离后。

远征过程中保存临时状态。刷新页面时恢复最近安全点，不补算页面关闭期间的时间。

## 7. 首轮领域测试

必须先完成以下纯函数测试：

1. 1 秒现实时间转换为 4 分钟游戏时间。
2. 24 小时资源消耗与路线账本一致。
3. 接纳伊芙后超容从下一 tick 开始生效。
4. 资源归零立即产生短缺状态。
5. 跨过 06:00 只生成一次日报。
6. 暂停期间 tick 不推进世界。
7. 浏览器后台恢复前不补算时间。
8. 同一事件 `onceKey` 只触发一次。
9. 远征失败不会覆盖已经保存的初始城区小区状态。
10. 刷新页面可以恢复最近安全点。

## 8. mz-3d-viewer 状态

首批需要提供：

- 实时资源变化中的资源栏。
- 超容状态和风险详情。
- 日报展开和来源明细。
- 关键对白暂停状态。
- 手动暂停状态。
- 浏览器后台恢复提示。
- 远征中时间、燃料和伤势变化。
- 资源归零后的短缺状态。
- 远征失败后的恢复状态。

## 9. 进入实现条件

- `WorldClock` 类型和 tick 顺序确认。
- 资源速率表确认。
- 事件队列和 `onceKey` 规则确认。
- 安全存档点确认。
- 领域测试清单建立。
- mz-3d-viewer 实时状态入口建立。
