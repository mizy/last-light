import { readFileSync } from 'node:fs'
import manifest from '../public/assets/generated/characters/manifest.json'

type ManifestAsset = { assetId: string; file: string; status: string }
type GltfJson = { skins?: Array<{ joints?: number[] }>; meshes?: Array<{ primitives?: Array<{ attributes?: Record<string, number> }> }> }

function readGltfJson(path: string): GltfJson {
  const bytes = readFileSync(path)
  if (bytes.subarray(0, 4).toString('ascii') !== 'glTF') throw new Error('not a GLB file')
  const jsonLength = bytes.readUInt32LE(12)
  const jsonType = bytes.readUInt32LE(16)
  if (jsonType !== 0x4e4f534a) throw new Error('missing JSON chunk')
  return JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8').trim()) as GltfJson
}

let rigged = 0
let unrigged = 0
for (const asset of (manifest as { assets: ManifestAsset[] }).assets) {
  if (asset.status === 'rejected-pixel-source') continue
  const gltf = readGltfJson(`public/assets/generated/characters/${asset.file}`)
  const joints = gltf.skins?.reduce((total, skin) => total + (skin.joints?.length ?? 0), 0) ?? 0
  const weightedPrimitives = gltf.meshes?.flatMap(mesh => mesh.primitives ?? []).filter(primitive => primitive.attributes?.JOINTS_0 !== undefined).length ?? 0
  const status = joints > 0 && weightedPrimitives > 0 ? 'rigged' : 'unrigged'
  if (status === 'rigged') rigged += 1
  else unrigged += 1
  console.log(`${asset.assetId}: ${status} (joints=${joints}, weightedPrimitives=${weightedPrimitives})`)
}

console.log(`Rigging audit: ${rigged} rigged, ${unrigged} unrigged. Unrigged assets are not eligible for animation or ragdoll claims.`)
