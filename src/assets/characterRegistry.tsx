import { useGLTF } from '@react-three/drei'
import { Component, useMemo, type ReactNode } from 'react'
import type { Object3D } from 'three'

export type CharacterAssetId = 'eve' | 'protagonist' | 'sera' | 'wounded-survivor-male' | 'wounded-survivor-female'

type CharacterAsset = { assetId: string; url: string; status: 'ready' | 'replaceable-placeholder' }

export const characterAssets: Record<CharacterAssetId, CharacterAsset> = {
  eve: { assetId: 'char.eve.v2', url: '/assets/generated/characters/glb/eve-v2.glb', status: 'ready' },
  protagonist: { assetId: 'char.protagonist.v1', url: '/assets/generated/characters/glb/protagonist-v1.glb', status: 'replaceable-placeholder' },
  sera: { assetId: 'char.sera.v1', url: '/assets/generated/characters/glb/sera-v1.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-male': { assetId: 'char.wounded-survivor.male.v1', url: '/assets/generated/characters/glb/wounded-survivor-male-fallback.glb', status: 'replaceable-placeholder' },
  'wounded-survivor-female': { assetId: 'char.wounded-survivor.female.v1', url: '/assets/generated/characters/glb/wounded-survivor-female-fallback.glb', status: 'replaceable-placeholder' },
}

class CharacterAssetBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.warn('Character asset failed to load; using procedural fallback.', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function LoadedCharacterModel({ id }: { id: CharacterAssetId }) {
  const gltf = useGLTF(characterAssets[id].url)
  const scene = useMemo<Object3D>(() => gltf.scene.clone(true), [gltf.scene])
  return <primitive object={scene} dispose={null} scale={1} />
}

export function CharacterModel({ id, fallback }: { id: CharacterAssetId; fallback: ReactNode }) {
  return <CharacterAssetBoundary fallback={fallback}><LoadedCharacterModel id={id} /></CharacterAssetBoundary>
}

export function preloadCharacterAssets() {
  Object.values(characterAssets).forEach(asset => useGLTF.preload(asset.url))
}
