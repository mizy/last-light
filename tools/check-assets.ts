import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import manifest from '../public/assets/generated/characters/manifest.json'
import { characterAssets } from '../src/assets'

type ManifestAsset = { assetId: string; file: string; sha256: string; status: string }
const assets = (manifest as { assets: ManifestAsset[] }).assets
const errors: string[] = []
const manifestById = new Map(assets.map(asset => [asset.assetId, asset]))
Object.entries(characterAssets).forEach(([characterId, asset]) => {
  const manifestAsset = manifestById.get(asset.assetId)
  const relativeFile = asset.url.replace('/assets/generated/characters/', '')
  if (!manifestAsset) errors.push(`${characterId}: ${asset.assetId} is missing from public asset manifest`)
  else if (manifestAsset.file !== relativeFile) errors.push(`${characterId}: runtime URL ${relativeFile} differs from manifest file ${manifestAsset.file}`)
})
for (const asset of assets) {
  const path = `public/assets/generated/characters/${asset.file}`
  try {
    const bytes = readFileSync(path)
    const magic = bytes.subarray(0, 4).toString('ascii')
    const declaredLength = bytes.readUInt32LE(8)
    const hash = createHash('sha256').update(bytes).digest('hex')
    if (magic !== 'glTF') errors.push(`${asset.assetId}: expected glTF binary magic, got ${JSON.stringify(magic)}`)
    if (declaredLength !== bytes.length) errors.push(`${asset.assetId}: header length ${declaredLength} does not match ${bytes.length}`)
    if (hash !== asset.sha256) errors.push(`${asset.assetId}: sha256 mismatch`)
    console.log(`${asset.assetId} ${bytes.length} bytes ${asset.status} ${hash.slice(0, 12)}`)
  } catch (error) {
    errors.push(`${asset.assetId}: ${error instanceof Error ? error.message : String(error)}`)
  }
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`Asset check passed: ${assets.length} manifest entries.`)
