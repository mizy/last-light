// Run against a production build with system Chrome and a locally installed Playwright.
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const { chromium } = createRequire(import.meta.url)('playwright')
const dist = resolve(process.env.LAST_LIGHT_OUTPUT || 'dist')
const evidence = process.env.M1_REPORT
assert(evidence, 'Set M1_REPORT to a directory outside the repository')
await mkdir(evidence, { recursive:true })
const report = { steps: [], errors: [], responses: [], console: [] }
const record = (text) => { report.steps.push(text); console.log(text) }
const json = (file, data) => writeFile(join(evidence, file), JSON.stringify(data, null, 2))
const types = { html:'text/html', js:'text/javascript', css:'text/css', svg:'image/svg+xml', glb:'model/gltf-binary', webmanifest:'application/manifest+json' }
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    assert(path.startsWith('/last-light/'))
    const file = path.slice('/last-light/'.length) || 'index.html'
    const body = await readFile(join(dist, file))
    res.writeHead(200, {'Content-Type':types[file.split('.').at(-1)] || 'application/octet-stream'})
    res.end(body)
  } catch { res.writeHead(404); res.end() }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = `http://127.0.0.1:${server.address().port}/last-light/`
report.url = url
let browser, page
const click = text => page.getByRole('button', { name:text, exact:typeof text === 'string' }).click()
const shot = async name => {
  if (process.env.M6_SAMPLE && name!=='failure') {
    const sample=await page.evaluate(()=>{
      const stats=window.measure()
      return {...stats,frames:stats.frames.filter(ms=>ms>=stats.clock-2500)}
    })
    report.samples??={}
    report.samples[name]=sample
  }
  return page.screenshot({ path:join(evidence, name + '.png') })
}
const read = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), 'last-light-' + key)
const see = text => page.getByText(text, {exact:true}).first().waitFor({state:'visible'})
const act = async text => {
  await page.locator('.action button').filter({hasText:text}).waitFor()
  await page.keyboard.press('e')
  record(text)
}
async function open(ctx) {
  page = await ctx.newPage()
  page.setDefaultTimeout(6500)
  if(process.env.M6_SAMPLE) await page.addInitScript((await import('./test-m6-browser.mjs')).observe)
  page.on('console', msg => {
    if (msg.type() === 'error' || /GL_INVALID|WebGL: too many errors|GL_OUT_OF_MEMORY/.test(msg.text())) report.errors.push(msg.text())
    report.console.push(msg.text())
  })
  page.on('pageerror', error => report.errors.push(String(error)))
  page.on('requestfailed', req => report.errors.push(`${req.url()} ${req.failure().errorText}`))
  page.on('response', res => {
    report.responses.push([res.url(), res.status(), res.fromServiceWorker()])
    if (res.status() >= 400) report.errors.push(`${res.url()} ${res.status()}`)
  })
  await page.goto(url)
  await see('开始新游戏')
}
async function fresh() {
  await click('开始新游戏')
  await click('确认新游戏')
  await page.locator('canvas').waitFor()
  await page.waitForTimeout(900)
}
async function hold(key, ms) {
  await page.keyboard.down(key)
  await page.waitForTimeout(ms)
  await page.keyboard.up(key)
}
async function walkTo(key, text) {
  await page.keyboard.down(key)
  try { await page.locator('.action button').filter({ hasText:text }).waitFor() }
  finally { await page.keyboard.up(key) }
}
// Stay on the cleared lanes. A nearby prompt may appear on the wrong side of a crate.
async function walkGrid(axis,goal) {
  const coord=Number(axis==='y')
  const now=Number((await page.locator('.survey').innerText()).match(/[0-9]+/g)[coord])
  if(Math.abs(goal-now)<9) return
  const sign=Math.sign(goal-now)
  const key=coord?(sign>0?'s':'w'):(sign>0?'d':'a')
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(([i,to,d])=>(Number(document.querySelector('.survey').textContent.match(/[0-9]+/g)[i])-to)*d>=-6,[coord,goal,sign],{timeout:11000})
  } finally {await page.keyboard.up(key)}
}
async function originalRoute() {
  const ctx = await browser.newContext({ viewport:{width:1440,height:900} })
  await open(ctx)
  await fresh()
  for (const choice of [/查看地堡维修记录/, /修复发电机/, /外出工作/, /调查撤离路线/, /准备药品/, /暂不处理/, /抢救药品/]) {
    await act('进入 地堡')
    await click(choice)
    await act('进入 地堡')
    await click(/休息至次日|接下商街夜班/)
  }
  await hold('a',2250)
  await walkTo('w','升起车库卷门')
  await act('升起车库卷门')
  await walkTo('w','在商街守到午夜')
  await act('在商街守到午夜')
  await click(/回应塞拉/)
  await act('发出求救信号')
  await page.locator('.objective').filter({ hasText:'跟塞拉向南' }).waitFor()
  await walkTo('s','跟塞拉下车库')
  await act('跟塞拉下车库')
  await walkTo('d','拉起地堡闸门')
  await act('拉起地堡闸门')
  await walkTo('w','与塞拉合力封门')
  await act('与塞拉合力封门')
  await act('进入 地堡')
  await click(/调查无线电/)
  await act('进入 地堡')
  for (const choice of [/休息到下次日报/,/立即回应/,/休息到下次日报/,/只提供有限援助/,/休息到下次日报/]) {
    await click(choice)
    if (!((await read('save')).state.clock.day>=4)) await act('进入 地堡')
  }
  await page.keyboard.down('Shift')
  await hold('s',1500)
  await hold('d',5600)
  await hold('a',510)
  await walkTo('w', '进入 环线检查站')
  await page.keyboard.up('Shift')
  await act('进入 环线检查站')
  await click(/确认徒步路线/)
  const departure = await read('save')
  assert.equal(departure.state.mode, 'logistics')
  await page.reload()
  await click('继续游玩')
  if (await page.getByText('中断已暂停').count()) await click('继续游戏')
  await act('进入 物流区入口')
  await act('进入 堵塞收费站')
  await click(/绕行/)
  const toll = await read('save')
  await walkGrid('x',500)
  await walkTo('w', '进入 物流仓库')
  await act('进入 物流仓库')
  await click(/战斗/)
  await page.waitForTimeout(300)
  await page.reload()
  await click('继续游玩')
  await see('中断已暂停')
  const snapshot = await read('interrupt')
  assert.equal(snapshot.state.enemies.length,3)
  assert.deepEqual(await read('save'),toll)
  await json('combat.json',snapshot)
  await shot('combat-resume')
  await click('读档')
  await click(/自动安全点/)
  await walkGrid('x',500)
  await walkTo('w','进入 物流仓库')
  await act('进入 物流仓库')
  await click(/潜入搜刮/)
  record('七天安排、灾难、伊芙、徒步出发、跨区刷新、战斗中断未覆盖安全点')
  // Follow the south lane around the cover at the workshop.
  for (const [x,y,name,choice] of [
    [500,700,'维修车间',/潜入拿走零件/],
    [900,380,'流寇营地',/让塞拉出面/],
    [1200,700,'房车停车场',/救援司机/],
    [1400,180,'撤离点',/现在撤离/],
  ]) {
    if(name==='流寇营地') await click('V 撤退')
    await walkGrid('x',x)
    await walkGrid('y',y)
    await act('进入 '+name)
    if(name==='流寇营地'){
      const option=page.getByRole('button',{name:choice})
      assert(await option.isDisabled())
      await shot('sela-away')
      await click(/^暂时离开/)
      await click('Z 跟随')
      // Buttons reflect eligibility at the moment of arrival. Give Sela time to navigate.
      for(let i=0;i<18;i++){
        await page.waitForTimeout(1000)
        await act('进入 '+name)
        if(await option.isEnabled()) break
        await click(/^暂时离开/)
      }
      assert(await option.isEnabled())
      await shot('sela-present')
      record('塞拉撤退后不可出面，重新跟随并走到营地后可选')
    }
    await click(choice)
  }
  await walkTo('w','进入 地堡')
  for (const choice of [/清点并入库/,/升级净水站/,/值守至第六天/]) {
    await act('进入 地堡')
    await click(choice)
  }
  await click(/转移伤员/)
  await walkGrid('y',831); await walkGrid('x',1005)
  await act('抬起伤员担架')
  await page.locator('.objective').filter({hasText:'送进维护通道'}).waitFor()
  await walkGrid('x',665)
  await act('送进维护通道')
  await page.locator('.squad').waitFor({state:'hidden',timeout:12000})
  assert((await read('save')).state.flags.evacuated)
  await act('进入 地堡'); await click(/收听至第七天/)
  await click(/开放聚落/)
  const completed=await read('save')
  await walkGrid('y',725); await act('查看第一章记录')
  await see('第一章 · 雪停之前')
  await shot('summary')
  const archive = await read('archiveOpen')
  assert(archive.state.flags.completed && archive.state.flags.driverRescued)
  await click(/重新开始/)
  await click('确认新游戏')
  assert.deepEqual(await read('archiveOpen'),archive)
  assert(!(await read('save')).state.flags.completed)
  record('原主线物流、回程、升级、袭扰、总结与重开保留通关档')
  await ctx.close()
  return completed
}
try {
  const tabs=process.env.M1_ROUTE==='background'
  let port
  if(tabs){
    const probe=createServer()
    await new Promise(done=>probe.listen(0,'127.0.0.1',done))
    port=probe.address().port
    await new Promise(done=>probe.close(done))
  }
  browser = await chromium.launch({ channel:'chrome', headless:true,
    ignoreDefaultArgs:tabs ? ['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling'] : [],
    args:tabs ? ['--remote-debugging-port='+port] : ['--enable-unsafe-swiftshader'] })
  report.browser = browser.version()
  if(tabs){
    const { background }=await import('./test-m6-browser.mjs')
    // The default context belongs to this fresh temporary Chrome profile.
    const raw=await chromium.connectOverCDP('http://127.0.0.1:'+port,{noDefaults:true})
    try {
      await background({ctx:raw.contexts()[0],open:async ctx=>{await open(ctx);return page},shot,record,json,read,fresh,click})
    } finally {await raw.close()}
  } else if(process.env.M1_ROUTE==='compat'){
    const { storageRecovery }=await import('./test-storage-browser.mjs')
    await storageRecovery({browser,url,open:async ctx=>{await open(ctx);return page},click,shot,read,json,record,originalRoute})
  } else if(process.env.M1_ROUTE==='polish'){
    const { polish }=await import('./test-m6-browser.mjs')
    await polish({browser,open:async ctx=>{await open(ctx);return page},shot,record,json,url})
  } else if (['district','shelter','field'].includes(process.env.M1_ROUTE)) {
    const { districtRoutes } = await import('./test-m2-browser.mjs')
    const offline=process.env.M6_OFFLINE==='1'
    if(offline) assert(process.env.M1_ROUTE==='field' && process.env.M5_PLAN==='pair')
    const start=async ctx=>{
      await open(ctx)
      if(offline && report.offlineFrom===undefined) {
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
        await page.close()
        await ctx.setOffline(true)
        report.offlineFrom=report.responses.length
        await open(ctx)
        record('仅在标题页联网安装，关页禁网冷开，两周目共用存档空间')
      }
      if(offline) assert.equal(await page.evaluate(()=>navigator.onLine),false)
      return page
    }
    await districtRoutes({ browser, open:start, fresh, shot, read, record, json })
    if(offline) {
      const requests=report.responses.slice(report.offlineFrom)
      assert(requests.every(([,code,sw])=>code===200 && sw))
      for(const part of ['Stage','District','Interior','Logistics','Courtyard'])
        assert(requests.some(([path])=>path.includes('/'+part+'-')),part)
      record('离线全程由 Service Worker 响应，四个区域均已加载')
    }
  } else {
  if (process.env.M1_ROUTE !== 'street') await originalRoute()
  if (process.env.M1_ROUTE !== 'original') {
  const ctx = await browser.newContext({viewport:{width:1440,height:900}})
  await open(ctx)
  await shot('title')
  await click('设置')
  await page.getByLabel('减少动效').check()
  await click('关闭')
  await fresh()
  await shot('home')
  await act('进入 地堡')
  await click(/查看地堡维修记录/)
  assert.equal((await read('save')).state.clock.day, -7)
  await hold('a', 2250)
  await walkTo('w','升起车库卷门')
  await shot('gate')
  await act('升起车库卷门')
  await walkTo('w','查看伤势')
  await act('查看伤势')
  await walkTo('w','取出止血包')
  await hold('w',400)
  await shot('pharmacy')
  await act('取出止血包')
  await page.keyboard.press('e')
  const medicine = await read('save')
  assert.equal(medicine.state.resources.medicine, 10)
  await walkTo('s','救助值守员')
  await hold('s',180)
  await act('救助值守员')
  await page.keyboard.press('e')
  await shot('rescued')
  await hold('s',1720)
  await walkTo('d','进入 地堡')
  await page.keyboard.press('m')
  await shot('map')
  await click('返回暂停菜单')
  await see('已暂停')
  await shot('pause')
  const auto = await read('save')
  assert.equal(auto.state.flags.porterHome, true)
  assert.equal(auto.state.resources.medicine, 9)
  assert.equal(auto.state.clock.day, -7)
  await json('home-v6.json',auto)
  record('同日返家，止血包领取一次，治疗一次')
  for (const n of [1,2,3]) {
    await click('保存游戏')
    await click(new RegExp(`手动槽 ${n}`))
    await see('已暂停')
  }
  const manual = await read('slot2')
  const first = await read('slot1')
  assert.deepEqual(manual.state, (await read('slot3')).state)
  await click('保存游戏')
  await click(/手动槽 1/)
  await click('取消')
  await shot('slots')
  assert.deepEqual(await read('slot1'), first)
  await click(/手动槽 1/)
  await click('确认覆盖')
  await click('继续游戏')
  await hold('d',400)
  await page.keyboard.press('Escape')
  await click('读档')
  await click(/手动槽 2/)
  await see('已暂停')
  await page.waitForTimeout(350)
  await page.reload()
  await click('继续游玩')
  await see('已暂停')
  assert.deepEqual((await read('interrupt')).state, manual.state)
  assert.deepEqual(await read('save'),auto)
  await shot('restored')
  record('三槽、覆盖确认、暂停、读档、强制刷新，中断保留完整状态且自动档不变')
  await click('继续游戏')
  await act('进入 地堡')
  await click(/休息至次日/)
  const nextDay = await read('save')
  assert.equal(nextDay.state.clock.day,-6)
  assert.equal(nextDay.state.clock.minuteOfDay,360)
  assert.equal(nextDay.state.eventLog.filter(e => e.text.includes('06:00 日报')).length,1)
  await shot('daily')
  await page.keyboard.press('Escape')
  await click('返回标题')
  await click('开始新游戏')
  await click('取消')
  await fresh()
  assert.equal((await read('save')).state.resources.medicine,8)
  assert.notEqual((await read('save')).state.worldSeed,auto.state.worldSeed)
  assert.deepEqual(await read('slot2'),manual)
  await page.keyboard.press('Escape')
  await click('读档')
  await click(/手动槽 2/)
  await see('已暂停')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  report.cached = await page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(r => r.url))
  assert(report.cached.some(path => path.includes('/Stage-')))
  assert(report.cached.some(path => path.includes('/Interior-')))
  assert(report.cached.every(path => !path.endsWith('.glb')))
  await page.close()
  await ctx.setOffline(true)
  await open(ctx)
  await click('继续游玩')
  await see('已暂停')
  await click('继续游戏')
  await page.waitForTimeout(1000)
  await shot('offline')
  assert.match(await page.locator('.objective').innerText(),/救助完成/)
  assert.equal(await page.evaluate(() => navigator.onLine), false)
  assert.deepEqual(await read('slot2'),manual)
  assert(report.responses.some(([path,code,sw]) => path.includes('/Stage-') && code === 200 && sw))
  assert(report.responses.every(([path])=>!path.endsWith('.glb')))
  record('06:00 日报、重开隔离、在线缓存后关页禁网重开，离线恢复同一存档')
  const safeBeforeLeave = await read('save')
  await page.evaluate(() => {
    document.addEventListener('visibilitychange', () => console.info('visibilitychange', document.visibilityState))
    window.addEventListener('pagehide', () => console.info('pagehide', document.visibilityState))
  })
  await page.goto(url+'offline.html')
  const interrupted = await read('interrupt')
  assert.equal(interrupted.state.pausedBy,'visibility')
  assert.deepEqual(await read('save'),safeBeforeLeave)
  await page.goto(url)
  await click('继续游玩')
  await see('中断已暂停')
  await shot('pagehide')
  record('离线页面离开及返回，暂停和独立中断，自动档保持原样')
  await ctx.close()
  for (const [width, height] of [[390,844],[844,390]]) {
    const touch = await browser.newContext({ viewport:{width,height}, hasTouch:true, isMobile:true })
    await open(touch)
    await fresh()
    await page.getByRole('button',{ name:'互动', exact:true }).tap()
    await page.getByRole('button',{ name:/查看地堡维修记录/ }).tap()
    await shot(`touch-${width}`)
    const cdp = await touch.newCDPSession(page)
    async function press(label, until) {
      const box = await page.getByRole('button',{name:label}).boundingBox()
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{ x:box.x+20, y:box.y+20 }]})
      try {
        if (typeof until === 'number') await page.waitForTimeout(until)
        else await page.locator('.action button').filter({hasText:until}).waitFor()
      } finally { await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}) }
    }
    const tap = name => page.getByRole('button',{name,exact:true}).tap()
    await press('向左移动',2250)
    await press('向上移动','升起车库卷门')
    await tap('互动')
    await press('向上移动','取出止血包')
    await tap('互动')
    await press('向下移动','救助值守员')
    await tap('互动')
    const position = (await read('save')).state.player.position
    await press('向下移动',(712-position.y)*1000/82)
    await press('向右移动','进入 地堡')
    await tap('暂停')
    await click('保存游戏')
    await click(/手动槽 1/)
    const touchHome = (await read('slot1')).state
    assert(touchHome.flags.porterHome && touchHome.resources.medicine === 9 && touchHome.clock.day === -7)
    await tap('继续游戏')
    await shot(`touch-home-${width}`)
    record(`${width}×${height} 模拟触屏往返、救人、暂停、写档`)
    await touch.close()
  }
  }
  }
  assert.deepEqual(report.errors,[])
  record('Browser passed')
} catch(error) {
  console.error(error)
  if (page && !page.isClosed()) {
    await shot('failure')
    console.log((await page.locator('body').innerText()).slice(-500))
  }
  report.failure = String(error)
  process.exitCode = 1
} finally {
  // Release the private origin even if the Chrome transport takes time to disconnect.
  server.close()
  server.unref()
  try {
    await json('report.json',report)
  } finally {
    await browser?.close()
  }
}
