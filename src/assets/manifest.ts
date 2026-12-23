export type CharacterAssetId = 'eve' | 'protagonist' | 'sera' | 'wounded-survivor-male' | 'wounded-survivor-female' | 'lin-zhixia' | 'xu-xingyao'
export type CharacterAssetStatus = 'ready' | 'replaceable-placeholder'
export type CharacterAsset = { assetId: string; url: string; status: CharacterAssetStatus }

export const characterAssets: Record<CharacterAssetId, CharacterAsset> = {
  eve: { assetId: 'char.eve.v2', url: '/assets/generated/characters/glb/eve-v2.glb', status: 'ready' },
  protagonist: { assetId: 'char.protagonist.v1', url: '/assets/generated/characters/glb/protagonist-v1.glb', status: 'replaceable-placeholder' },
  sera: { assetId: 'char.sera.v1', url: '/assets/generated/characters/glb/sera-v1.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-male': { assetId: 'char.wounded-survivor.male.v1', url: '/assets/generated/characters/glb/wounded-survivor-male-fallback.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-female': { assetId: 'char.wounded-survivor.female.v1', url: '/assets/generated/characters/glb/wounded-survivor-female-fallback.glb', status: 'replaceable-placeholder' },
  'lin-zhixia': { assetId: 'char.lin-zhixia.v1', url: '/assets/generated/characters/glb/lin-zhixia-v1.glb', status: 'ready' },
  'xu-xingyao': { assetId: 'char.xu-xingyao.v1', url: '/assets/generated/characters/glb/xu-xingyao-v1.glb', status: 'ready' },
}
