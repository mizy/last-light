# 《雪停之前》首个可玩版本内容 ID 清单 v0.4.0

## 1. 版本

```text
contentVersion: 0.4.0
```

本清单用于冻结首个可玩版本的内容标识。文案和数值可以调整，已发布 ID 的含义不能改变。

## 2. 场景 ID

```text
prep.evening
prep.day7
prep.day6
prep.day5
prep.day4
prep.day3
prep.day2
prep.day1
disaster.day0
shelter.day1
shelter.signal
shelter.shift
shelter.desk
shelter.care
crew.lin
crew.xu
eve.contact
expedition.prepare
region.logistics
return.settlement
bunker.upgrade
raid.small
act2.hook
slice.summary
```

## 3. 选择 ID

### 准备期

```text
prep.rest
prep.explore
prep7.inspect_bunker
prep7.investigate_lab
prep7.visit_cafe
prep6.repair_generator
prep6.repair_water
prep6.expand_storage
prep5.work
prep5.buy_food
prep5.buy_medicine
prep5.buy_fuel
prep5.borrow
prep4.organize_shelter
prep4.check_route
prep4.contact_old_relations
prep3.prepare_medicine
prep3.prepare_food
prep3.ignore_signal
prep2.repair_vehicle
prep2.dismantle_vehicle
prep2.defer_vehicle
prep1.save_medicine
prep1.get_fuel
prep1.reinforce_gate
prep1.escort_contact
```

`prep7.investigate_lab` 使用的传闻标记为 `flag.clue.lab_rumor`。
`prep2.repair_vehicle` 使用的车辆标记为 `flag.vehicle.van_repaired`。

### 灾难和人物

```text
disaster.enter_shelter
shelter1.repair_power
shelter1.check_radio
shelter1.organize_supplies
shift.wait
shift.rest
shift.cancel
signal.reply
signal.repair
signal.ignore
desk.power
desk.water
desk.medical
desk.repair
desk.eve
desk.sela
care.a
care.b
care.bed
crew.invite
crew.decline
eve.accept
eve.limited_aid
eve.outside_shelter
eve.refuse
```

### 远征和返回

```text
expedition.prepare.logistics
expedition.prepare.radio
expedition.prepare.rest
return1.treat_wounded
return1.store_resources
return1.review_logs
```

### 地堡和袭扰

```text
upgrade.medical
upgrade.workshop
upgrade.water
upgrade.gate
raid.defend
raid.negotiate
raid.hide
raid.move_wounded
```

### 第二幕和总结

```text
hook.close_bunker
hook.open_settlement
hook.record_signal
summary.continue
summary.restart
summary.exit
```

## 4. 远征节点 ID

```text
region.logistics.entrance
region.logistics.tollgate
region.logistics.warehouse
region.logistics.workshop
region.logistics.raider_camp
region.logistics.parking
region.logistics.exit
```

### 远征动作 ID

```text
region.logistics.tollgate.clear_road
region.logistics.tollgate.detour
region.logistics.tollgate.ram
region.logistics.warehouse.light
region.logistics.warehouse.stealth
region.logistics.warehouse.combat
region.logistics.warehouse.abandon
region.logistics.workshop.stealth
region.logistics.workshop.repair_power
region.logistics.workshop.combat
region.logistics.raider_camp.food
region.logistics.raider_camp.ammunition
region.logistics.raider_camp.intimidate
region.logistics.raider_camp.stealth
region.logistics.raider_camp.combat
region.logistics.parking.rescue_driver
region.logistics.parking.water
region.logistics.parking.abandon_driver
region.logistics.exit.evacuate
region.logistics.exit.continue
region.logistics.exit.return_raider_camp
```

## 5. 角色 ID

```text
player
sela
eve
lin_zhixia
xu_xingyao
injured_survivor_a
injured_survivor_b
injured_driver
```

## 6. 地点 ID

```text
district.bunker
district.garage
district.residential_tower_a
district.residential_tower_b
district.cafe
district.supermarket
district.pharmacy
district.hospital
district.school
district.property_center
district.factory
district.substation
district.water_station
district.gas_station
district.highway_checkpoint
region.mountain_communications
region.logistics_corridor
region.high_energy_facility
```
技术兼容映射保留旧版本的 `settlement.*` 前缀。新内容、存档和日志统一使用 `district.*`，迁移层负责把旧地点 ID 解析到新的城市小区地点。

### 6.1 M2 城区和 M3 地堡

地点清单也包含后续预留项。当前可进入的十二处由 `STATIONS` 登记，另有加油站室外油桶。室内以建筑 kind 标识，`bridge` 为屋顶，`passage` 为 B1。下列是交互命令和存档阶段，沿用 `disaster.enter_shelter` 确认收到塞拉的无线电，需另行走完救援与封门。

```text
sites bunker garage tower property cafe supermarket pharmacy hospital factory substation water checkpoint
actions enter leave climb downWest downEast search cancel take watch signal descend cross seal retreat camp desk care
night before outside returning escort passage seal sealed
```

## 7. 设施 ID

```text
bunker.blast_door
bunker.storage
bunker.generator
bunker.water_station
bunker.kitchen
bunker.medical_room
bunker.workshop
bunker.common_room
bunker.bedroom
bunker.vehicle_bay
```

## 8. 事件日志类型 ID

```text
log.preparation_choice
log.disaster_started
log.sela_rescue
log.eve_contact
log.character_joined
log.character_refused
log.expedition_started
log.expedition_discovery
log.expedition_combat
log.expedition_negotiation
log.expedition_evacuated
log.expedition_failed
log.resource_changed
log.injury_changed
log.bunker_upgrade
log.raid_started
log.raid_resolved
log.act2_hook
log.slice_summary
```

## 9. 资源字段 ID

```text
resource.food
resource.water
resource.fuel
resource.power
resource.medicine
resource.materials
resource.ammunition
```

## 10. 状态 flag ID

```text
flag.bunker.generator_repaired
flag.clue.lab_rumor
flag.bunker.water_repaired
flag.bunker.storage_expanded
flag.vehicle.van_repaired
flag.signal.eve_detected
flag.eve.accepted
flag.eve.limited_aid
flag.eve.refused
flag.driver.rescued
flag.clue.high_energy_entrance
flag.clue.high_energy_record
flag.raid.resolved
flag.settlement.entry_open
flag.settlement.entry_closed
flag.slice.completed
```

## 11. ID 检查规则

- ID 全局唯一
- ID 使用小写英文、数字、下划线和点号
- 场景 ID 使用 `领域.节点` 格式
- 选择 ID 使用 `场景前缀.动作` 格式
- 日志、资源和设施使用固定命名空间
- 删除 ID 不重新分配
- 新增内容必须增加版本记录

## 12. 首版内容数据状态

本清单冻结的是标识集合。每个场景和选择的可执行字段仍以
[`vertical-slice-content.md`](vertical-slice-content.md) 为内容来源，进入代码前必须生成并检查以下映射：

| 数据类型 | 必须字段 |
| --- | --- |
| 场景 | `id`、`enterWhen`、`exitWhen`、`choices` |
| 选择 | `id`、`sceneId`、`label`、`requirements`、`effects`、`logType`、`nextSceneId` |
| 远征节点 | `id`、`regionId`、`actions`、`risk`、`exitRoutes` |

没有映射记录的 ID 只能视为已登记，不能视为已完成内容定义。

## 13. v0.4.0 地堡事件

`src/domain/index.ts` 导出的 `interact` 提供场景，`chooseEvent` 检查当前选项，`validShelterEvent` 在恢复和提交时复验。除首日结算及伊芙到访外，新增菜单均可用 `shift.cancel` 退出且不推进时间。每项选择返回新状态，结算或交班写入日志，UI 在状态变更后按安全性保存。

| 场景 | 入口与条件 | 选择与结果 | 后续 |
| --- | --- | --- | --- |
| `shelter.signal` | 第二班，已完成首次结算、尚未回复 | `signal.reply` 备水和增加信任，`signal.repair` 按车况和建材检修，`signal.ignore` 不回应 | 记录回应，第三班生成两位伤员 |
| `shelter.shift` | 地堡入口，当前没有待处理的呼号或伤员决定 | `shift.wait` 等到下次 06:00，`shift.rest` 休息六小时 | 结算库存、伤势与日报 |
| `crew.lin`、`crew.xu` | 灾后经营期在医院、维修厂或相应角色旁首次会面 | `crew.invite` 协助交班，`crew.decline` 留守原岗位 | 记录原因，加入者在地堡值班 |
| `shelter.care` | 接纳后靠近病床 | `care.bed` 安置缺床者，`care.a`、`care.b` 按具名伤势与本班用药换药 | 回到病床，更新灯和床位 |
| `shelter.desk` | 封门后在堡内北侧工作台 | `desk.power`、`desk.water`、`desk.medical`、`desk.repair` 查材料、工作状态与车况，`desk.sela`、`desk.eve` 需已接纳 | 回到值班台，更新供电、设施或外勤人员 |
