import { inYard, yardGoal } from './courtyard'
import { atWard, canDepart, dutyDay } from './shelter'
import type { BuildingState, GameState } from './game-state'
import type { Vec2 } from './types'
import { districtMap } from './district-map'

export const CARGO = ['food', 'water', 'medicine', 'materials'] as const
export type Cargo = typeof CARGO[number]
type Station = { name: string; work: string; item: Cargo; count: number; outcome: string; color: string }
export const STATIONS = {
  bunker: { name: '地堡仓库', work: '盘点应急架', item: 'food', count: 2, outcome: '找到两听罐头，仓库可存取背包物资', color: '#9a6947' },
  garage: { name: 'B1 · 地下车库', work: '检查房车底盘', item: 'materials', count: 3, outcome: '记录了底盘损伤，夜间可用手摇绞盘', color: '#57717a' },
  tower: { name: '住宅楼门厅', work: '查访何安一家', item: 'food', count: 3, outcome: '何安留了备用门卡，楼顶可往物业', color: '#a17860' },
  property: { name: '物业中心', work: '核对门禁记录', item: 'materials', count: 2, outcome: '抄下维护通道钥匙码，接通物业广播', color: '#597c86' },
  cafe: { name: '咖啡厅', work: '调试收音机', item: 'food', count: 2, outcome: '玛莎录下水站呼号，备用频率可用', color: '#a05c46' },
  supermarket: { name: '超市仓库', work: '拆封周转箱', item: 'water', count: 4, outcome: '完好的密封水箱可以搬回地堡', color: '#71845f' },
  pharmacy: { name: '药店处方室', work: '查处方柜', item: 'medicine', count: 2, outcome: '找到低温救援包，街面急救柜单独存放', color: '#49877b' },
  hospital: { name: '医院急诊室', work: '清点担架和绷带', item: 'medicine', count: 3, outcome: '林知夏标出备用诊位，能减轻夜间伤势', color: '#728888' },
  factory: { name: '维修厂', work: '整理备件和工具', item: 'materials', count: 5, outcome: '回收绝缘工具，检修变电站更快', color: '#767478' },
  substation: { name: '变电站控制室', work: '接通备用回路', item: 'materials', count: 1, outcome: '备用回路接通，停电后医院保留应急灯', color: '#917955' },
  water: { name: '河岸水站', work: '取样并封存净水', item: 'water', count: 5, outcome: '标出污染区和安全取水口，夜间保住水箱', color: '#487885' },
  checkpoint: { name: '环线检查站岗亭', work: '抄录路况电报', item: 'food', count: 1, outcome: '记录环线东匝道，远征仍需处理求救信号', color: '#707a68' },
} as const satisfies Record<string, Station>

export type Site = keyof typeof STATIONS
export type Room = Site | 'bridge' | 'passage'
export const NIGHT_STAGES = ['before', 'outside', 'returning', 'escort', 'passage', 'seal', 'sealed'] as const
export type DistrictState = {
  room: Room | null
  searched: Site[]
  taken: Site[]
  searchUntil: number | null
  bag: Record<Cargo, number>
  roads: string[]
  night: typeof NIGHT_STAGES[number]
  calledAt: number | null
  loss: { water: number; food: number; power: number; injury: number } | null
  medicineUsed: number
}
export const initialDistrict: DistrictState = {
  room: null, searched: [], taken: [], searchUntil: null, roads: [], night: 'before', calledAt: null,
  bag: { food: 0, water: 0, medicine: 0, materials: 0 }, loss: null, medicineUsed: 0,
}
export const isSite = (value: unknown): value is Site => typeof value === 'string' && Object.hasOwnProperty.call(STATIONS, value)
export const roomName = (room: Room) => room === 'bridge' ? '屋顶 · 消防连桥' : room === 'passage' ? 'B1 · 维护通道' : STATIONS[room].name
export const roomBounds = { x: 38, right: 362, y: 60, bottom: 318 }
export const post = { x: 650, y: 490 }
export const snowBlock = { id: 'snow', x: 745, y: 501, width: 182, height: 61 }
export const roomDoor = { x: 200, y: 297 }
export const desk = { x: 200, y: 89 }
export const stair = { x: 332, y: 193 }
export const west = { x: 59, y: 180 }
export const east = { x: 341, y: 180 }
export const roomBoxes = [
  { id: 'desk', x: 137, y: 29, width: 126, height: 38 },
  { id: 'rack', x: 48, y: 131, width: 62, height: 106 },
  { id: 'bench', x: 269, y: 239, width: 80, height: 34 },
]
export const bridgeBoxes = [
  { id: 'north', x: 110, y: 0, width: 180, height: 129 },
  { id: 'south', x: 110, y: 231, width: 180, height: 109 },
]
export const near = (a: Vec2, b: Vec2, radius = 55) => Math.hypot(a.x - b.x, a.y - b.y) <= radius
export const outdoorDoor = (b: BuildingState): Vec2 => ({
  x: b.position.x, y: b.position.y + (b.kind === 'pharmacy' ? 48 : b.kind === 'garage' ? 63 : 71),
})
export function accessSite(s: GameState) {
  if (s.mode !== 'district' || s.district.room || s.phase === 'disaster' || s.enemies.length) return
  return s.buildings.find(b => isSite(b.kind) && b.open && (b.kind !== 'garage' || b.repaired)
    && near(s.player.position, outdoorDoor(b), 53))
}

export function discoverRoads(s: GameState) {
  const p = s.player.position
  const newRoads = districtMap.roads.filter(r => {
    if (s.district.roads.includes(r.id)) return false
    return r.points.slice(1).some((end, i) => {
      const a = r.points[i], x = end.x - a.x, y = end.y - a.y
      const t = Math.min(1, Math.max(0, ((p.x - a.x)*x + (p.y - a.y)*y) / (x*x+y*y)))
      return near(p, { x: a.x+t*x, y: a.y+t*y }, r.width/2+8)
    })
  })
  if (!newRoads.length) return s
  return { ...s, district: { ...s.district, roads: [...s.district.roads, ...newRoads.map(r => r.id)] } }
}

export const weather = (s: GameState) => s.flags.disasterStarted ? '暴雪 · −19°C' :
  s.clock.day <= -5 ? '薄雾 · 4°C' : s.clock.day <= -3 ? '冻雨 · −2°C' : '风雪预警 · −8°C'

export function preparationStatus(s: GameState) {
  const done = (site: Site) => s.district.searched.includes(site)
  const f = s.flags
  return {
    power: !!(done('substation') || f.prepGeneratorRepaired),
    water: !!(done('water') || f.prepWaterRepaired),
    route: !!(done('property') || done('garage') || f.prepRouteChecked),
    broadcast: !!(done('property') || done('cafe') || f.contactTrustReduced || f.signal),
    aid: !!(done('hospital') || done('pharmacy') || f.prepMedicineReady || f.porterHome || f.rescueKit),
    stores: !!(done('tower') || f.prepStorageExpanded || f.prepFoodReady || f.shelterOrganized),
  }
}
export function lossText(s: GameState) {
  const loss = s.district.loss
  return loss ? `停电损失 · 食物 −${loss.food}　水 −${loss.water}　电 −${loss.power}　受伤 +${loss.injury}` : ''
}
export function knownBuildings(s: GameState) {
  return s.buildings.filter(b => s.explored.includes(b.id) || s.expedition?.currentNode === b.id ||
    (s.mode === 'district' && (s.flags.districtDirectory || (b.kind === 'garage' && (s.flags['prepared-7'] || s.phase === 'disaster')) ||
      (b.kind === 'pharmacy' && (s.clock.day >= -1 || s.buildings.some(g => g.kind === 'garage' && g.repaired))))))
}

export const cityActions = ['enter','leave','climb','downWest','downEast','search','cancel','take',
  'watch','signal','descend','cross','seal','retreat','camp','desk','care'] as const
export type CityAction = typeof cityActions[number]
export type CityInteraction = { type: 'city'; id: CityAction; label: string; detail: string }
export function getCityActions(s: GameState): CityInteraction[] {
  if (s.mode !== 'district') return []
  const { room, night, searchUntil, searched, taken } = s.district
  const p = s.player.position
  const result: CityInteraction[] = []
  const offer = (id: CityAction, label: string, detail: string) => result.push({ type: 'city', id, label, detail })
  if (s.enemies.length) {
    offer('retreat', '撤回地堡', '放弃背包 · 60 分钟')
  } else if (s.phase === 'disaster') {
    if (night === 'outside' && near(p, post, 42)) offer('signal', '发出求救信号', '敲响路灯下的警铃')
    if (night === 'escort' && Math.abs(p.x-650) < 36 && p.y >= 555 && p.y <= 637) offer('descend', '跟塞拉下车库', '进入 B1 维护通道')
    if (night === 'passage' && near(p, east)) offer('cross', '拉起地堡闸门', preparationStatus(s).route ? '钥匙与绞盘 · 2 分钟' : '手动起闸 · 25 分钟')
    if (night === 'seal' && near(p, desk)) offer('seal', '与塞拉合力封门', '封闭入口，守至灾后首日 06:00')
  } else if (searchUntil !== null) {
    offer('cancel', '取消搜索', '不领取，不扣物资')
  } else if (room === 'bridge' || room === 'passage') {
    if (near(p, west)) offer('downWest', room === 'bridge' ? '下楼回住宅' : '返回车库', '西侧楼梯')
    if (near(p, east)) offer('downEast', room === 'bridge' ? '下楼到物业' : '返回地堡', '东侧楼梯')
  } else if (room) {
    if (atWard(s)) {
      if (near(p,desk,64)) offer('desk','操作值班台','水电、医疗、房车与同行安排')
      if (s.flags.eveAccepted && (near(p,{x:132,y:182},61) || near(p,{x:245,y:243},53)))
        offer('care','查看床边记录','换药与安置')
    }
    if (near(p, roomDoor)) offer('leave', '出门', '返回街道')
    if (near(p, stair) && ['tower','property','garage','bunker'].includes(room)) {
      offer('climb', room === 'tower' || room === 'property' ? '登上屋顶连桥' : '进入维护通道', '楼梯 · 3 分钟')
    }
    if (near(p, desk)) {
      const station = STATIONS[room]
      if (!searched.includes(room)) offer('search', `搜索 · ${station.work}`, `${searchMinutes(s, room)} 分钟 · 可取消`)
      else if (!taken.includes(room)) offer('take', '拾取到背包', `${cargoNames[station.item]} +${station.count}`)
    }
  } else {
    if (s.phase === 'preparation' && s.clock.day === -1 && near(p, post, 42)) offer('watch', '在商街守到午夜', '等候最后一班广播')
    const entry = accessSite(s)
    if (entry && isSite(entry.kind)) offer('enter', `开门 · ${entry.kind==='bunker' && night==='sealed' ? '地堡医疗区' : STATIONS[entry.kind].name}`, '进入室内')
    if (s.settlement.population > s.settlement.capacity && near(p, { x:835, y:712 }, 55) && !s.flags.camped)
      offer('camp', '安置超容伤员', '临时铺位 +1 · 安全 −3')
  }
  return result
}
export const cargoNames: Record<Cargo,string> = { food:'食物', water:'净水', medicine:'药品', materials:'建材' }
export const searchMinutes = (s: GameState, room: Site) =>
  room === 'substation' && !s.district.searched.includes('factory') ? 20 : 10

export function roomHint(s: GameState) {
  const { room, searched, taken, searchUntil } = s.district
  if (searchUntil !== null) return `搜索中 · 还需 ${Math.ceil(searchUntil-s.clock.absoluteMinutes)} 分钟`
  if (s.phase === 'disaster') {
    if (s.district.night === 'outside' && !s.buildings.some(b => b.kind === 'garage' && b.repaired))
      return '从车库西侧绕行，到商街药店南侧斑马线发信号'
    return s.objective
  }
  if (room === 'bridge') return '向西下住宅，向东下物业'
  if (room === 'passage') return '西侧通车库，东侧通地堡'
  if (atWard(s)) return s.flags.eveAccepted ? '北侧值班台 · 西侧照护伤员 · 南门返回' : '北侧检修设备和安排外勤 · 南门返回'
  if (!room) return s.objective
  const stairs = ['tower','property','garage','bunker'].includes(room) ? '　东侧楼梯' : ''
  const task = taken.includes(room) ? '物资已取走' : searched.includes(room) ? '北侧柜台拾取物资' : '向北调查 · '+STATIONS[room].work
  return `${task}　南门返回${stairs}`
}

export function isUnsafe(s: GameState) {
  return s.finale.live || s.field.down>0 || s.field.companionDown>0 || s.field.breach>0 || !!s.field.task || !s.player.alive || s.enemies.length > 0 || s.phase === 'disaster' || s.district.searchUntil !== null
}

export function districtGoal(s: GameState): Vec2 | undefined {
  if(inYard(s)) return yardGoal(s)
  if(s.flags.tracking) return {x:900,y:380}
  if (s.mode !== 'district') return s.buildings.find(b=>b.id===s.expedition?.currentNode)?.position
  const { room, night, taken } = s.district
  if (s.phase === 'disaster') {
    if (night === 'escort') return { x:650, y:590 }
    if (night === 'passage') return east
    return night === 'seal' ? desk : post
  }
  if (room === 'passage' || room === 'bridge') return
  if (atWard(s)) return s.flags.eveAccepted && s.settlement.population>s.settlement.capacity ? {x:135,y:185} : desk
  if (room) return taken.includes(room) ? roomDoor : desk
  if (s.phase === 'preparation') {
    if (s.clock.day === -1 && (s.flags['prepared-1'] || s.flags.nightWatch)) return post
    if (s.flags[`prepared${s.clock.day}`]) {
      if (!s.buildings.find(b => b.kind === 'garage')?.repaired) return {x:650, y:653}
      if (!s.buildings.find(b => b.kind === 'pharmacy')?.looted) return {x:650, y:425}
      if (!s.flags.porterSaved) return {x:650, y:570}
    }
  } else if (s.phase === 'shelter' && s.flags.shelterSettled) {
    if (!s.flags.signal && dutyDay(s)<2 && !s.flags.eveContact) return {x:1190, y:536}
    if (canDepart(s)) return {x:1525, y:181}
  }
  return {x:835,y:712}
}
