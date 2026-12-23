export const SAVE_SCHEMA_VERSION = 6
export const CONTENT_VERSION = '0.6.0'

export const SCENE_IDS = [
  'prep.evening', 'prep.day7', 'prep.day6', 'prep.day5', 'prep.day4', 'prep.day3', 'prep.day2', 'prep.day1',
  'shelter.signal', 'shelter.shift', 'shelter.desk', 'shelter.care', 'crew.lin', 'crew.xu',
  'disaster.day0', 'shelter.day1', 'eve.contact', 'expedition.prepare', 'region.logistics',
  'return.settlement', 'bunker.upgrade', 'raid.small', 'chapter.watch', 'chapter.visit', 'act2.hook', 'slice.summary',
] as const

export const PREPARATION_CHOICE_IDS = [
  'prep7.inspect_bunker', 'prep7.investigate_lab', 'prep7.visit_cafe',
  'prep6.repair_generator', 'prep6.repair_water', 'prep6.expand_storage',
  'prep5.work', 'prep5.buy_food', 'prep5.buy_medicine', 'prep5.buy_fuel', 'prep5.borrow',
  'prep4.organize_shelter', 'prep4.check_route', 'prep4.contact_old_relations',
  'prep3.prepare_medicine', 'prep3.prepare_food', 'prep3.ignore_signal',
  'prep2.repair_vehicle', 'prep2.dismantle_vehicle', 'prep2.defer_vehicle',
  'prep1.save_medicine', 'prep1.get_fuel', 'prep1.reinforce_gate', 'prep1.escort_contact',
] as const

export const EVENT_CHOICE_IDS = [
  ...PREPARATION_CHOICE_IDS, 'prep.rest', 'prep.explore',
  'disaster.enter_shelter',
  'shelter1.repair_power', 'shelter1.check_radio', 'shelter1.organize_supplies',
  'shift.wait', 'shift.rest', 'shift.cancel', 'signal.reply', 'signal.repair',
  'signal.ignore', 'desk.power', 'desk.water', 'desk.medical', 'desk.repair',
  'desk.eve', 'desk.sela',
  'care.a', 'care.b', 'care.bed', 'crew.invite', 'crew.decline',
  'eve.accept', 'eve.limited_aid', 'eve.outside_shelter', 'eve.refuse',
  'expedition.prepare.logistics', 'expedition.prepare.radio', 'expedition.prepare.rest',
  'expedition.prepare.relay',
  'expedition.prepare.lab',
  'expedition.prepare.relay_van',
  'expedition.prepare.lab_van',
  'return1.crew',
  'return1.bed',
  'return1.treat_wounded', 'return1.store_resources', 'return1.review_logs',
  'upgrade.medical', 'upgrade.workshop', 'upgrade.water', 'upgrade.gate',
  'chapter.wait', 'chapter.back', 'raid.defend', 'raid.negotiate', 'raid.hide', 'raid.move_wounded',
  'hook.close_bunker', 'hook.open_settlement', 'hook.record_signal',
  'summary.continue', 'summary.restart', 'summary.exit',
] as const

export const EXPEDITION_NODE_IDS = [
  'region.logistics.entrance', 'region.logistics.tollgate', 'region.logistics.warehouse',
  'region.logistics.workshop', 'region.logistics.raider_camp', 'region.logistics.parking',
  'region.logistics.exit',
  'region.relay.entrance',
  'region.relay.mast',
  'region.relay.exit',
  'region.lab.entrance',
  'region.lab.archive',
  'region.lab.exit',
] as const

export const EXPEDITION_ACTION_IDS = [
  'region.logistics.tollgate.clear_road', 'region.logistics.tollgate.detour', 'region.logistics.tollgate.ram',
  'region.logistics.warehouse.light', 'region.logistics.warehouse.stealth', 'region.logistics.warehouse.combat', 'region.logistics.warehouse.abandon',
  'region.logistics.workshop.stealth', 'region.logistics.workshop.repair_power', 'region.logistics.workshop.combat',
  'region.logistics.raider_camp.food', 'region.logistics.raider_camp.ammunition', 'region.logistics.raider_camp.intimidate', 'region.logistics.raider_camp.stealth', 'region.logistics.raider_camp.combat',
  'region.logistics.parking.rescue_driver', 'region.logistics.parking.water', 'region.logistics.parking.abandon_driver',
  'region.logistics.exit.evacuate', 'region.logistics.exit.continue', 'region.logistics.exit.return_raider_camp',
  'region.relay.mast.repair',
  'region.relay.mast.combat',
  'region.relay.exit.evacuate',
  'region.lab.archive.scan',
  'region.lab.archive.combat',
  'region.lab.exit.evacuate',
] as const

export const EVENT_IDS = [...SCENE_IDS, ...EXPEDITION_NODE_IDS] as const
export const CHOICE_IDS = [...EVENT_CHOICE_IDS, ...EXPEDITION_ACTION_IDS] as const

export type SceneId = typeof SCENE_IDS[number]
export type PreparationChoiceId = typeof PREPARATION_CHOICE_IDS[number]
export type EventChoiceId = typeof EVENT_CHOICE_IDS[number]
export type ExpeditionNodeId = typeof EXPEDITION_NODE_IDS[number]
export type ExpeditionActionId = typeof EXPEDITION_ACTION_IDS[number]
export type ChoiceId = typeof CHOICE_IDS[number]
export type EventId = typeof EVENT_IDS[number]

export const ALL_CONTENT_IDS = [...SCENE_IDS, ...EVENT_CHOICE_IDS, ...EXPEDITION_NODE_IDS, ...EXPEDITION_ACTION_IDS] as const
