# 《雪停之前》首个可玩版本内容映射表 v0.1

## 1. 用途

本表把 `content-id-manifest.md` 的标识映射为可执行内容。它是首版内容数据进入代码前的检查基线。文案和首轮数值仍以 `vertical-slice-content.md` 为准。

每条选择必须具备以下字段：

```ts
type MappedChoice = {
  id: string
  sceneId: string
  requirements: string[]
  effects: string[]
  relationshipChanges: string[]
  logType: string
  nextSceneId: string | null
  terminalAction?: 'restart-world' | 'save-and-exit'
}
```

## 2. 场景跳转表

| 场景 | 正常出口 | 终止出口 |
| --- | --- | --- |
| `prep.day7` | `prep.day6` | — |
| `prep.day6` | `prep.day5` | — |
| `prep.day5` | `prep.day4` | — |
| `prep.day4` | `prep.day3` | — |
| `prep.day3` | `prep.day2` | — |
| `prep.day2` | `prep.day1` | — |
| `prep.day1` | `disaster.day0` | — |
| `disaster.day0` | `shelter.day1` | — |
| `shelter.day1` | `eve.contact` | — |
| `eve.contact` | `expedition.prepare` | — |
| `expedition.prepare` | `region.logistics`、`expedition.prepare` | — |
| `region.logistics` | `return.settlement` | — |
| `return.settlement` | `bunker.upgrade` | — |
| `bunker.upgrade` | `raid.small` | — |
| `raid.small` | `act2.hook` | — |
| `act2.hook` | `slice.summary` | — |
| `slice.summary` | — | 重开世界、保存退出 |

`expedition.prepare.rest` 是唯一允许回到自身的选择。它必须推进一天，并记录 `rested_before_expedition`，连续休息两次后显示风险提示。它不会回到 `shelter.day1`。

## 3. 准备期选择映射

| ID | 场景 | 前置条件 | 主要效果 | 日志 | 下一节点 |
| --- | --- | --- | --- | --- | --- |
| `prep7.inspect_bunker` | `prep.day7` | 无 | 解锁地堡状态 | `log.preparation_choice` | `prep.day6` |
| `prep7.investigate_lab` | `prep.day7` | 无 | `flag.clue.lab_rumor` | `log.preparation_choice` | `prep.day6` |
| `prep7.visit_cafe` | `prep.day7` | 无 | 信任 +2，获得旧水站传闻 | `log.preparation_choice` | `prep.day6` |
| `prep6.repair_generator` | `prep.day6` | 建材 ≥ 8，未修复 | 发电机产出 +2 | `log.preparation_choice` | `prep.day5` |
| `prep6.repair_water` | `prep.day6` | 建材 ≥ 8，未修复 | 净水站产出 +3 | `log.preparation_choice` | `prep.day5` |
| `prep6.expand_storage` | `prep.day6` | 建材 ≥ 8，未扩建 | 仓库容量 +20 | `log.preparation_choice` | `prep.day5` |
| `prep5.work` | `prep.day5` | 当日未工作 | 金钱 +30 | `log.preparation_choice` | `prep.day4` |
| `prep5.buy_food` | `prep.day5` | 金钱 ≥ 20 | 食物 +12，金钱 -20 | `log.resource_changed` | `prep.day4` |
| `prep5.buy_medicine` | `prep.day5` | 金钱 ≥ 20 | 药品 +4，金钱 -20 | `log.resource_changed` | `prep.day4` |
| `prep5.buy_fuel` | `prep.day5` | 金钱 ≥ 20 | 燃料 +8，金钱 -20 | `log.resource_changed` | `prep.day4` |
| `prep5.borrow` | `prep.day5` | 无债务标记 | 金钱 +50，写入债务标记 | `log.preparation_choice` | `prep.day4` |
| `prep4.organize_shelter` | `prep.day4` | 无 | 士气 +3 | `log.preparation_choice` | `prep.day3` |
| `prep4.check_route` | `prep.day4` | 无 | 房车往返时间 -0.5 天 | `log.preparation_choice` | `prep.day3` |
| `prep4.contact_old_relations` | `prep.day4` | 无 | 伊芙到访信任要求 -5 | `log.preparation_choice` | `prep.day3` |
| `prep3.prepare_medicine` | `prep.day3` | 药品 ≥ 2 | 伊芙伤员风险降低 | `log.preparation_choice` | `prep.day2` |
| `prep3.prepare_food` | `prep.day3` | 食物 ≥ 6 | 接纳伊芙后士气额外 +2 | `log.preparation_choice` | `prep.day2` |
| `prep3.ignore_signal` | `prep.day3` | 无 | 伊芙事件进入紧急状态 | `log.preparation_choice` | `prep.day2` |
| `prep2.repair_vehicle` | `prep.day2` | 建材 ≥ 8 | `flag.vehicle.van_repaired` | `log.preparation_choice` | `prep.day1` |
| `prep2.dismantle_vehicle` | `prep.day2` | 房车尚未修复 | 建材 +4，房车不可用 | `log.preparation_choice` | `prep.day1` |
| `prep2.defer_vehicle` | `prep.day2` | 房车尚未处理 | 灾后修复成本 +1 次行动 | `log.preparation_choice` | `prep.day1` |
| `prep1.save_medicine` | `prep.day1` | 无 | 药品 +4 | `log.resource_changed` | `disaster.day0` |
| `prep1.get_fuel` | `prep.day1` | 无 | 燃料 +8，弹药 -2 | `log.resource_changed` | `disaster.day0` |
| `prep1.reinforce_gate` | `prep.day1` | 建材 ≥ 6 | 建材 -6，首次袭扰损失降低 | `log.preparation_choice` | `disaster.day0` |
| `prep1.escort_contact` | `prep.day1` | 无 | 信任 +6，失去其他紧急行动 | `log.preparation_choice` | `disaster.day0` |

## 4. 灾难、人物和地堡映射

| ID | 场景 | 前置条件 | 主要效果 | 日志 | 下一节点 |
| --- | --- | --- | --- | --- | --- |
| `shelter1.repair_power` | `shelter.day1` | 无 | 电力 +2，威胁 +1 | `log.resource_changed` | `eve.contact` |
| `shelter1.check_radio` | `shelter.day1` | 无 | `flag.signal.eve_detected` | `log.eve_contact` | `eve.contact` |
| `shelter1.organize_supplies` | `shelter.day1` | 无 | 士气 +2 | `log.resource_changed` | `eve.contact` |
| `eve.accept` | `eve.contact` | 食物 ≥ 6，净水 ≥ 3 | 人口 +3，士气 +4，`flag.eve.accepted` | `log.character_joined` | `expedition.prepare` |
| `eve.limited_aid` | `eve.contact` | 食物 ≥ 3，药品 ≥ 1 | 信任 +5，`flag.eve.limited_aid` | `log.character_joined` | `expedition.prepare` |
| `eve.outside_shelter` | `eve.contact` | 无 | 信任 -2，伤员恶化 | `log.character_refused` | `expedition.prepare` |
| `eve.refuse` | `eve.contact` | 无 | 士气 -3，信任 -5，`flag.eve.refused` | `log.character_refused` | `expedition.prepare` |
| `return1.treat_wounded` | `return.settlement` | 药品 ≥ 1，有伤员 | 药品 -1，重伤转轻伤 | `log.injury_changed` | `bunker.upgrade` |
| `return1.store_resources` | `return.settlement` | 无 | 仓库检查，士气 +1 | `log.resource_changed` | `bunker.upgrade` |
| `return1.review_logs` | `return.settlement` | 无 | 解锁区域回顾和线索 | `log.expedition_discovery` | `bunker.upgrade` |
| `upgrade.medical` | `bunker.upgrade` | 建材 ≥ 10，电力 ≥ 2 | 医疗室启用 | `log.bunker_upgrade` | `raid.small` |
| `upgrade.workshop` | `bunker.upgrade` | 建材 ≥ 10，电力 ≥ 2 | 制造间启用 | `log.bunker_upgrade` | `raid.small` |
| `upgrade.water` | `bunker.upgrade` | 建材 ≥ 8，电力 ≥ 1 | 净水产出 +5 | `log.bunker_upgrade` | `raid.small` |
| `upgrade.gate` | `bunker.upgrade` | 建材 ≥ 10 | 袭扰损失降低 | `log.bunker_upgrade` | `raid.small` |
| `raid.defend` | `raid.small` | 弹药 ≥ 4 | 弹药 -4，设施安全 | `log.raid_resolved` | `act2.hook` |
| `raid.negotiate` | `raid.small` | 食物 ≥ 4 或燃料 ≥ 2 | 食物 -4 或燃料 -2，敌意下降 | `log.raid_resolved` | `act2.hook` |
| `raid.hide` | `raid.small` | 有可停摆设施 | 停摆一个设施一天，威胁 -1 | `log.raid_resolved` | `act2.hook` |
| `raid.move_wounded` | `raid.small` | 燃料 ≥ 3，有伤员 | 燃料 -3，入口受损 | `log.raid_resolved` | `act2.hook` |
| `hook.close_bunker` | `act2.hook` | 无 | `flag.settlement.entry_closed`，安全 +1 | `log.act2_hook` | `slice.summary` |
| `hook.open_settlement` | `act2.hook` | 无 | `flag.settlement.entry_open`，容量 +2，威胁 +1 | `log.act2_hook` | `slice.summary` |
| `hook.record_signal` | `act2.hook` | 无 | 真相线索 +1，暂不改变入口 | `log.act2_hook` | `slice.summary` |

## 4.1 总结动作

| ID | 场景 | 前置条件 | 主要效果 | 日志 | 下一节点 | 终止动作 |
| --- | --- | --- | --- | --- | --- | --- |
| `summary.continue` | `slice.summary` | 阶段性结果已写入 | 保留当前世界，进入后续内容占位 | `log.slice_summary` | — | — |
| `summary.restart` | `slice.summary` | 无 | 清除当前世界并生成新世界 | `log.slice_summary` | — | `restart-world` |
| `summary.exit` | `slice.summary` | 无 | 保存当前世界并返回标题 | `log.slice_summary` | — | `save-and-exit` |

## 5. 远征准备和区域动作

### 5.1 远征准备

| ID | 前置条件 | 主要效果 | 下一节点 |
| --- | --- | --- | --- |
| `expedition.prepare.logistics` | 队伍、携带量和目标已确认 | 创建 `ExpeditionState` | `region.logistics` |
| `expedition.prepare.radio` | `flag.signal.eve_detected` 或通信线索 | 创建远征配置，风险提示降低 | `region.logistics` |
| `expedition.prepare.rest` | 当日可休息 | 世界时钟推进 24 个游戏小时，期间按实时速率消耗资源，伤势恢复 1 级 | `expedition.prepare` |

### 5.2 物流区动作 ID

区域动作使用 `region.logistics.<node>.<action>` 命名。区域动作不是全局场景，结算由 `ExpeditionState` 处理。

| ID | 节点 | 效果 | 后续节点 |
| --- | --- | --- | --- |
| `region.logistics.tollgate.clear_road` | `region.logistics.tollgate` | 建材 -2，时间 +2 小时 | `region.logistics.warehouse` |
| `region.logistics.tollgate.detour` | `region.logistics.tollgate` | 寒冷 +1，时间 +4 小时 | `region.logistics.warehouse` |
| `region.logistics.tollgate.ram` | `region.logistics.tollgate` | 房车耐久 -15 | `region.logistics.warehouse` |
| `region.logistics.warehouse.light` | `region.logistics.warehouse` | 燃料 -1，安全通过 | `region.logistics.workshop` |
| `region.logistics.warehouse.stealth` | `region.logistics.warehouse` | 时间 +2 小时，安全通过 | `region.logistics.workshop` |
| `region.logistics.warehouse.combat` | `region.logistics.warehouse` | 弹药 -2～4，可能轻伤 | `region.logistics.workshop` |
| `region.logistics.warehouse.abandon` | `region.logistics.warehouse` | 放弃固定收益 | `region.logistics.workshop` |
| `region.logistics.workshop.stealth` | `region.logistics.workshop` | 房车零件 +1，时间 +3 小时 | `region.logistics.raider_camp` |
| `region.logistics.workshop.repair_power` | `region.logistics.workshop` | 建材 -1，零件 +2，噪音 +1 | `region.logistics.raider_camp` |
| `region.logistics.workshop.combat` | `region.logistics.workshop` | 击败辐甲兽后零件 +2 | `region.logistics.raider_camp` |
| `region.logistics.raider_camp.food` | `region.logistics.raider_camp` | 食物 -4，安全通过 | `region.logistics.parking` |
| `region.logistics.raider_camp.ammunition` | `region.logistics.raider_camp` | 弹药 -2，获得替代路线 | `region.logistics.parking` |
| `region.logistics.raider_camp.intimidate` | `region.logistics.raider_camp` | 需要塞拉或高信任，流寇退让 | `region.logistics.parking` |
| `region.logistics.raider_camp.stealth` | `region.logistics.raider_camp` | 时间 +3 小时，可能发现药品箱 | `region.logistics.parking` |
| `region.logistics.raider_camp.combat` | `region.logistics.raider_camp` | 弹药 -4～8，可能受伤 | `region.logistics.parking` |
| `region.logistics.parking.rescue_driver` | `region.logistics.parking` | 药品 -1，时间 +4 小时，获得高能路线 | `region.logistics.exit` |
| `region.logistics.parking.water` | `region.logistics.parking` | 净水 -1，获得少量路线信息 | `region.logistics.exit` |
| `region.logistics.parking.abandon_driver` | `region.logistics.parking` | 失去司机线索 | `region.logistics.exit` |
| `region.logistics.exit.evacuate` | `region.logistics.exit` | 结束远征，保留已带到撤离点的资源 | `return.settlement` |
| `region.logistics.exit.continue` | `region.logistics.exit` | 第二波遭遇概率 20%→50% | `region.logistics.parking` |
| `region.logistics.exit.return_raider_camp` | `region.logistics.exit` | 返回已探索营地，时间 +2 小时 | `region.logistics.raider_camp` |

## 6. 映射验收

- 17 个主场景都有出口。
- 所有主场景选择都指向存在的主场景。
- 远征动作都指向存在的区域节点或返回结算。
- 唯一的主流程循环是休息、自身返回和区域停车场回访，均有时间成本。
- `summary.restart` 和 `summary.exit` 是终止动作，不伪装成场景跳转。
- 每个动作都必须在运行时写入日志。
