import { useGLTF } from '@react-three/drei'
import { Component, useMemo, type ReactNode } from 'react'
import type { Object3D } from 'three'
import { characterAssets, type CharacterAssetId } from './manifest'
export type { CharacterAssetId } from './manifest'

class CharacterAssetBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.warn('Character asset failed to load; using procedural fallback.', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function LoadedCharacterModel({ id }: { id: CharacterAssetId }) {
  const gltf = useGLTF(import.meta.env.BASE_URL + characterAssets[id].url.slice(1))
  const scene = useMemo<Object3D>(() => gltf.scene.clone(true), [gltf.scene])
  return <primitive object={scene} dispose={null} scale={1} />
}

export function CharacterModel({ id, fallback }: { id: CharacterAssetId; fallback: ReactNode }) {
  return <CharacterAssetBoundary fallback={fallback}><LoadedCharacterModel id={id} /></CharacterAssetBoundary>
}
