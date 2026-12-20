export type NpcStatus = '待命' | '已加入'
export type JoinPath = '救援' | '关键协助' | '团队投靠' | '团队合并'
export type RelationshipContract = {
  source: JoinPath
  obligation: string
}
export type SettlementState = {
  supplies: number
  medicine: number
  trust: number
  morale: number
  npcStatus: NpcStatus
  medicalReady: boolean
  relationship: RelationshipContract | null
}

export const initialSettlement: SettlementState = {
  supplies: 42,
  medicine: 6,
  trust: 58,
  morale: 67,
  npcStatus: '待命',
  medicalReady: false,
  relationship: null,
}

export function prepareAid(state: SettlementState): SettlementState {
  if (state.medicalReady || state.supplies < 4 || state.medicine < 1) return state
  return { ...state, supplies: state.supplies - 4, medicine: state.medicine - 1, medicalReady: true, morale: Math.min(100, state.morale + 2) }
}

export function helpScout(state: SettlementState): SettlementState {
  if (!state.medicalReady) return state
  return {
    ...state,
    supplies: Math.max(0, state.supplies - 8),
    trust: Math.min(100, state.trust + 12),
    npcStatus: '已加入',
    morale: Math.min(100, state.morale + 4),
    relationship: {
      source: '救援',
      obligation: '主角曾在暴雪中救下伊芙，她以守护营地作为回报。',
    },
  }
}
