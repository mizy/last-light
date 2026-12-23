export type GameSettings = {
  volume: number
  quality: 'auto' | 'low' | 'high'
  reducedMotion: boolean
  highContrast: boolean
  showWorldLabels: boolean
}

export const SETTINGS_KEY = 'last-light-settings'
export const defaultGameSettings: GameSettings = { volume: 45, quality: 'auto', reducedMotion: false, highContrast: false, showWorldLabels: true }

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return { ...defaultGameSettings }
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? 'null')
    if (!value || typeof value !== 'object') return { ...defaultGameSettings }
    const input = value as Partial<GameSettings>
    return {
      volume: typeof input.volume === 'number' && Number.isFinite(input.volume) ?
        Math.max(0,Math.min(100,Math.round(input.volume))) : defaultGameSettings.volume,
      quality: input.quality === 'low' || input.quality === 'high' ? input.quality : 'auto',
      reducedMotion: typeof input.reducedMotion === 'boolean' ? input.reducedMotion : defaultGameSettings.reducedMotion,
      highContrast: typeof input.highContrast === 'boolean' ? input.highContrast : defaultGameSettings.highContrast,
      showWorldLabels: typeof input.showWorldLabels === 'boolean' ? input.showWorldLabels : defaultGameSettings.showWorldLabels,
    }
  } catch {
    return { ...defaultGameSettings }
  }
}

export function saveSettings(settings: GameSettings): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}
