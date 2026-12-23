import { readFileSync } from 'node:fs'
import { ALL_CONTENT_IDS, STATIONS, cityActions, NIGHT_STAGES } from '../src/content'

const source = readFileSync('docs/content-id-manifest.md', 'utf8')
for (const [key,ids] of Object.entries({sites:Object.keys(STATIONS),actions:cityActions,night:NIGHT_STAGES})) {
  const line = source.split('\n').find(line => line.startsWith(key+' '))
  if (line !== [key,...ids].join(' ')) throw new Error(`District ${key} do not match docs/content-id-manifest.md`)
}
console.log(`District content: ${Object.keys(STATIONS).length} sites, ${cityActions.length} commands, ${NIGHT_STAGES.length} stages.`)
const flowSections = source.split(/^## /m).filter(section => /^[234]\./.test(section)).join('\n')
const documented = new Set(
  [...flowSections.matchAll(/```text\n([\s\S]*?)```/g)]
    .flatMap(match => match[1].match(/\b[a-z][a-z0-9]*(?:\.[a-z0-9_]+)+\b/g) ?? []),
)
const implemented = new Set<string>(ALL_CONTENT_IDS)
const missing = [...documented].filter(id => !implemented.has(id))
if (missing.length) {
  console.error(`Content IDs missing from src/content/index.ts: ${missing.join(', ')}`)
  process.exit(1)
}
const orphaned = [...implemented].filter(id => !documented.has(id))
if (orphaned.length) {
  console.error(`Content IDs not documented in docs/content-id-manifest.md: ${orphaned.join(', ')}`)
  process.exit(1)
}
const runtimeFiles = ['src/domain/finale.ts', 'src/domain/courtyard.ts', 'src/domain/field-map.ts', 'src/domain/expedition.ts', 'src/domain/shelter.ts', 'src/domain/game-state.ts', 'src/domain/world-projection.ts', 'src/ui/GameScene.tsx']
const namespaces = new Set([...implemented].map(id => id.split('.')[0]))
const runtimeUsed = new Set<string>()
for (const file of runtimeFiles) {
  const code = readFileSync(file, 'utf8')
  for (const match of code.matchAll(/['"]([a-z][a-z0-9]*(?:\.[a-z0-9_]+)+)['"]/g)) {
    if (namespaces.has(match[1].split('.')[0])) runtimeUsed.add(match[1])
  }
}
const isPrefixFragment = (id: string) => !implemented.has(id) && [...implemented].some(contentId => contentId.startsWith(id) && contentId !== id)
const runtimeContentIds = new Set([...runtimeUsed].filter(id => !isPrefixFragment(id)))
const unregisteredRuntime = [...runtimeContentIds].filter(id => !implemented.has(id))
if (unregisteredRuntime.length) {
  console.error(`Runtime content IDs missing from src/content/index.ts: ${unregisteredRuntime.join(', ')}`)
  process.exit(1)
}
const unimplemented = [...implemented].filter(id => !runtimeContentIds.has(id))
if (unimplemented.length) console.log(`Registered content IDs without runtime references: ${unimplemented.join(', ')}`)
console.log(`Content check passed: ${implemented.size} IDs, ${documented.size} documented flow IDs, ${runtimeContentIds.size} runtime references covered.`)
