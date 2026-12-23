import type { Vec2 } from './types'

export type DistrictRoad = { id: string; points: Vec2[]; width: number; tone: 'arterial' | 'residential' | 'service' }
export type DistrictLot = { id: string; x: number; y: number; width: number; height: number; label: string; kind: 'apartment' | 'courtyard' | 'park' | 'utility' }
export type DistrictProp = { id: string; x: number; y: number; kind: 'tree' | 'lamp' | 'bench' | 'barrier' | 'snowbank' }

/**
 * 固定郊区小区的地图数据层。渲染器只消费这些数据，背景不依赖一张合成效果图。
 * 外围山地、河道和湖岸给后续程序化区域留下出口，首个切片先把住宅区做成可玩核心。
 */
export const districtMap = {
  width: 1672,
  height: 1200,
  river: { x: 0, y: 0, width: 138, height: 1200 },
  lake: { x: 1420, y: 0, width: 252, height: 120 },
  mountainRidge: [
    { x: 0, y: 58 }, { x: 170, y: 34 }, { x: 320, y: 74 }, { x: 500, y: 28 },
    { x: 680, y: 68 }, { x: 860, y: 24 }, { x: 1030, y: 64 }, { x: 1230, y: 30 }, { x: 1420, y: 58 }, { x: 1672, y: 26 },
  ] as Vec2[],
  roads: [
    { id: 'ring.north', points: [{ x: 0, y: 135 }, { x: 1672, y: 135 }], width: 72, tone: 'arterial' },
    { id: 'ring.south', points: [{ x: 0, y: 820 }, { x: 1672, y: 820 }], width: 72, tone: 'arterial' },
    { id: 'avenue.main', points: [{ x: 185, y: 135 }, { x: 185, y: 820 }], width: 52, tone: 'arterial' },
    { id: 'avenue.east', points: [{ x: 1430, y: 135 }, { x: 1430, y: 820 }], width: 52, tone: 'arterial' },
    { id: 'street.central', points: [{ x: 185, y: 475 }, { x: 480, y: 475 }, { x: 835, y: 475 }, { x: 1430, y: 475 }], width: 38, tone: 'residential' },
    { id: 'street.courtyard', points: [{ x: 835, y: 135 }, { x: 835, y: 820 }], width: 34, tone: 'residential' },
    { id: 'service.ramp', points: [{ x: 650, y: 400 }, { x: 650, y: 715 }], width: 84, tone: 'service' },
    { id: 'street.home', points: [{ x: 650, y: 715 }, { x: 910, y: 715 }], width: 50, tone: 'residential' },
    { id: 'street.west', points: [{ x: 400, y: 300 }, { x:400, y:820 }], width: 42, tone:'residential' },
    { id: 'street.hospital', points: [{ x:185, y:327 }, { x:1430, y:327 }], width: 32, tone:'residential' },
    { id: 'street.shops', points: [{ x:185, y:535 }, { x:1430, y:535 }], width: 54, tone:'residential' },
    { id: 'street.shortcut', points: [{ x:650, y:485 }, { x:835, y:590 }], width: 32, tone:'residential' },
    { id: 'service.grid', points: [{ x:1180, y:820 }, { x:1180, y:1100 }], width: 44, tone:'service' },
    { id: 'service.bunker', points: [{ x: 675, y: 820 }, { x: 835, y: 650 }], width: 28, tone: 'service' },
    { id: 'service.clinic', points: [{ x: 1100, y: 475 }, { x: 1225, y: 270 }], width: 24, tone: 'service' },
  ] as DistrictRoad[],
  lots: [
    { id: 'lot.apartment.west', x: 270, y: 235, width: 430, height: 190, label: 'A 区高层住宅', kind: 'apartment' },
    { id: 'lot.apartment.central', x: 420, y: 555, width: 330, height: 190, label: 'B 区高层住宅', kind: 'apartment' },
    { id: 'lot.courtyard', x: 865, y: 285, width: 270, height: 260, label: '社区公共庭院', kind: 'courtyard' },
    { id: 'lot.commercial', x: 1070, y: 555, width: 260, height: 190, label: '社区商业街', kind: 'utility' },
    { id: 'lot.clinic', x: 1080, y: 175, width: 285, height: 180, label: '社区医院', kind: 'utility' },
    { id: 'lot.workshop', x: 1345, y: 555, width: 170, height: 190, label: '维修厂与变电站', kind: 'utility' },
    { id: 'lot.riverside', x: 170, y: 555, width: 190, height: 190, label: '河岸绿地', kind: 'park' },
  ] as DistrictLot[],
  props: [
    { id: 'tree.01', x: 250, y: 185, kind: 'tree' }, { id: 'tree.02', x: 735, y: 190, kind: 'tree' },
    { id: 'tree.03', x: 330, y: 500, kind: 'tree' }, { id: 'tree.04', x: 780, y: 545, kind: 'tree' },
    { id: 'tree.05', x: 1030, y: 230, kind: 'tree' }, { id: 'tree.06', x: 1360, y: 390, kind: 'tree' },
    { id: 'tree.07', x: 1280, y: 775, kind: 'tree' }, { id: 'tree.08', x: 520, y: 775, kind: 'tree' },
    { id: 'lamp.01', x: 760, y: 470, kind: 'lamp' }, { id: 'lamp.02', x: 920, y: 470, kind: 'lamp' },
    { id: 'lamp.03', x: 1060, y: 470, kind: 'lamp' }, { id: 'lamp.04', x: 835, y: 590, kind: 'lamp' },
    { id: 'bench.01', x: 955, y: 370, kind: 'bench' }, { id: 'bench.02', x: 1015, y: 370, kind: 'bench' },
    { id: 'barrier.01', x: 715, y: 790, kind: 'barrier' }, { id: 'barrier.02', x: 955, y: 790, kind: 'barrier' },
    { id: 'snowbank.01', x: 250, y: 790, kind: 'snowbank' }, { id: 'snowbank.02', x: 1280, y: 790, kind: 'snowbank' },
  ] as DistrictProp[],
} as const

export const logisticsMap = {
  width: 1600,
  height: 1040,
  roads: [
    { id: 'logistics.main', points: [{ x: 70, y: 420 }, { x: 500, y: 420 }, { x: 900, y: 380 }, { x: 1200, y: 700 }, { x: 1450, y: 180 }], width: 54, tone: 'arterial' },
    { id: 'logistics.warehouse', points: [{ x: 500, y: 420 }, { x: 500, y: 220 }], width: 34, tone: 'service' },
    { id: 'logistics.workshop', points: [{ x: 500, y: 420 }, { x: 500, y: 700 }], width: 34, tone: 'service' },
  ] as DistrictRoad[],
} as const
