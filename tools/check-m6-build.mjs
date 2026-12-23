// Inspect a completed production build without executing its code or changing the output.
import { strict as assert } from 'node:assert'
import { join,resolve } from 'node:path'
import { readFileSync,readdirSync,statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const build=resolve(process.env.LAST_LIGHT_OUTPUT || 'dist')
const read=name=>readFileSync(join(build,name),'utf8')
const files=readdirSync(build,{recursive:true}).filter(f=>statSync(join(build,f)).isFile())
const version=JSON.parse(readFileSync('package.json','utf8')).version
const worker=read('precache.js')
assert(worker.startsWith('self.gameVersion = '+JSON.stringify(version)+'; self.gameFiles = '))
const cached=JSON.parse(worker.slice(worker.indexOf('self.gameFiles = ')+'self.gameFiles = '.length))
const initial=read('index.html')
assert(!/\/(Stage|three|District|Interior|Courtyard|Logistics)-/.test(initial),'3D dependencies in title')
assert.equal(JSON.parse(read('manifest.webmanifest')).scope,'.')
const shells=['index.html','offline.html','manifest.webmanifest','pwa-icon.svg','sw.js','precache.js']
for(const shell of shells) assert(files.includes(shell))
for(const file of files) {
  assert(shells.includes(file)||/^assets\/[\w-]+\.(js|css)$/.test(file),'Unexpected file '+file)
  if(!shells.includes(file))assert(cached.includes(file),'Cache missing '+file)
  const content=read(file)
  assert(!/\.glb\b|assets\/generated|Last-Light-CAH|\/Users\//i.test(content),'Staged asset or local path in '+file)
}
for(const file of cached)assert(files.includes(file),'Bad cache entry '+file)
for(const name of ['Stage','District','Interior','Courtyard','Logistics','three']){
  assert.equal(cached.filter(f=>f.startsWith('assets/'+name+'-')).length,1)
}
const size=files.map(file=>({file,bytes:statSync(join(build,file)).size,gzip:gzipSync(read(file)).length}))
console.log(JSON.stringify({version,bytes:size.reduce((n,s)=>n+s.bytes,0),gzip:size.reduce((n,s)=>n+s.gzip,0),size},null,2))
