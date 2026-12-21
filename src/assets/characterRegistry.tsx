import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import type { Object3D } from 'three'

export type CharacterAssetId = 'eve' | 'protagonist' | 'sera' | 'wounded-survivor-male' | 'wounded-survivor-female'

export const characterAssets: Record<CharacterAssetId, { assetId: string; url: string; status: 'ready' | 'replaceable-placeholder' }> = {
  eve: { assetId: 'char.eve.v1', url: '/assets/generated/characters/glb/eve-v1.glb', status: 'ready' },
  protagonist: { assetId: 'char.protagonist.v1', url: '/assets/generated/characters/glb/protagonist-v1.glb', status: 'replaceable-placeholder' },
  sera: { assetId: 'char.sera.v1', url: '/assets/generated/characters/glb/sera-v1.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-male': { assetId: 'char.wounded-survivor.male.v1', url: '/assets/generated/characters/glb/wounded-survivor-male-fallback.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-female': { assetId: 'char.wounded-survivor.female.v1', url: '/assets/generated/characters/glb/wounded-survivor-female-fallback.glb', status: 'replaceable-placeholder' },
}

const pathById = (id: CharacterAssetId) => characterAssets[id].url

export function CharacterModel({ id, fallback }: { id: CharacterAssetId; fallback: React.ReactNode }) {
  const asset = characterAssets[id]
  const gltf = useGLTF(pathById(id))
  const scene = useMemo<Object3D>(() => gltf.scene.clone(true), [gltf.scene])
  return <primitive object={scene} dispose={null} scale={1} />
}

export function preloadCharacterAssets() {
  Object.values(characterAssets).forEach(asset => useGLTF.preload(asset.url))
}
