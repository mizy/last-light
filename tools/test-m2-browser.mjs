// M1_ROUTE=district with the same production server, Chrome profile isolation and report as M1.
// No game hooks. Navigate using the HUD grid and actual held keys or touch points.
import { strict as assert } from 'node:assert'

export async function districtRoutes({ browser, open, fresh, shot, read, record, json }) {
  const results = {}
  const field = process.env.M1_ROUTE==='field'
  const shelter = field || process.env.M1_ROUTE==='shelter'
  const paired=field && process.env.M5_PLAN==='pair'
  if(paired) assert(!process.env.DISTRICT_CASE && !process.env.M3_TOUCH)
  const both=paired ? await browser.newContext({viewport:{width:1440,height:900}}) : null
  for (const route of field ? ['accept','refuse'] : shelter ? ['accept','refuse','aid','outside'] : ['lean','prepared','touch']) {
    if (process.env.DISTRICT_CASE && process.env.DISTRICT_CASE !== route) continue
    const times = []
    const touch = route === 'touch' || route==='outside' || (shelter && process.env.M3_TOUCH==='1')
    const full = route === 'prepared'
    const ctx = both ?? await browser.newContext({viewport:touch ? {width:390,height:844} : {width:1440,height:900},hasTouch:touch,isMobile:touch})
    const page = await open(ctx)
    const cdp = await ctx.newCDPSession(page)
    const photo = async name => { await page.waitForTimeout(320); await shot(route+'-'+name) }
    const press = async locator => touch ? locator.tap() : locator.click()
    const button = name => page.getByRole('button',{name,exact:typeof name === 'string'})
    const click = name => press(button(name))
    const action = async (label,key='e') => {
      const btn = page.locator('.action button').filter({hasText:label})
      await btn.waitFor()
      if (touch) await btn.tap()
      else await page.keyboard.press(key)
    }
    const pos = async () => (await page.locator('.survey').innerText()).match(/\d+/g).map(Number)
    async function move(axis,to) {
      await page.locator('.survey').waitFor()
      const from = await pos()
      const delta = to-from[axis]
      if (Math.abs(delta)<=8) return
      const sign = Math.sign(delta)
      const key = axis ? sign>0 ? 's':'w' : sign>0 ? 'd':'a'
      const sprint = !touch && Math.abs(delta)>260
      const began = performance.now()
      if (touch) {
        const box = await button(({a:'向左移动',w:'向上移动',d:'向右移动',s:'向下移动'})[key]).boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+22,y:box.y+22}]})
      } else {
        if (sprint) await page.keyboard.down('Shift')
        await page.keyboard.down(key)
      }
      try {
        await page.waitForFunction(([axis,sign,to]) => {
          const v = document.querySelector('.survey').textContent.match(/\d+/g).map(Number)
          return (v[axis]-to)*sign >= -6
        },[axis,sign,to],{timeout:4000+Math.abs(delta)*13})
      } finally {
        if (touch) await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        else {
          await page.keyboard.up(key)
          if (sprint) await page.keyboard.up('Shift')
        }
      }
      const ms = Math.round(performance.now()-began)
      await page.waitForTimeout(90)
      times.push({from,to:await pos(),key,sprint,ms})
    }
    const x = value => move(0,value), y = value => move(1,value)
    const auto = async () => (await read('save')).state
    const interrupt = async () => (await read('interrupt')).state
    async function reload(stage) {
      const safe = await read('save')
      await page.reload()
      await click('继续游玩')
      await page.getByText('中断已暂停',{exact:true}).waitFor()
      const saved = await interrupt()
      assert.equal(saved.district.night,stage)
      assert.deepEqual(await read('save'),safe)
      await click('继续游戏')
      await page.locator('.stage-loading').waitFor({state:'hidden'})
      assert.deepEqual(await pos(),[Math.round(saved.player.position.x),Math.round(saved.player.position.y)])
      record(route+' 刷新续玩 '+stage+' @'+await pos())
      return saved
    }
    async function search(id) {
      await y(100)
      await action('搜索 ·')
      if(process.env.M6_SAMPLE && ['water','substation','pharmacy'].includes(id)) await photo('search-'+id)
      if (id === 'bunker') {
        await action('取消搜索')
        assert.equal((await auto()).district.searched.length,0)
        await action('搜索 ·')
        const s = await reload('before')
        assert(s.district.searchUntil !== null)
        assert.equal(s.district.room,'bunker')
      }
      await action('拾取到背包')
      const s = await auto()
      assert(s.district.taken.includes(id))
      if (!touch) await page.keyboard.press('e')
      assert.deepEqual((await auto()).district.bag,s.district.bag)
      record(route+' 调查、拾取 '+id)
    }
    async function leave() {
      await y(295)
      await action('出门')
      assert.equal((await auto()).district.room,null)
    }
    async function visit(id) {
      await action('开门','f')
      assert.equal((await auto()).district.room,id)
      await search(id)
      if(process.env.M6_SAMPLE && ['water','substation'].includes(id)) await photo('motor-'+id)
      if (id === 'tower') {
        await y(190); await x(333)
        await action('登上屋顶连桥')
        await photo('roof')
        await x(333); await action('下楼到物业')
        await x(200)
        await search('property')
      }
      if (id === 'bunker') {
        await photo('warehouse')
        await click('背包')
        const row = page.locator('.cargo').filter({hasText:'食物'})
        await press(row.getByText('入库'))
        assert.equal((await auto()).district.bag.food,0)
        await press(row.getByText('装入'))
        assert.equal((await auto()).district.bag.food,1)
        await photo('bag')
        await click('合上背包')
      }
      await leave()
    }
    await fresh()
    const choices = full ? [/查看地堡维修记录/,/修复发电机/,/采购食物/,/调查撤离路线/,/准备药品/,/修复房车/,/加固入口/] :
      [/调查高能实验设施/,/扩建仓库/,/外出工作/,/联系旧关系/,/忽略线索/,/暂不处理/,/获取燃料/]
    for (let i=0;i<7;i++) {
      await action('进入 地堡')
      await click(choices[i])
      const before = await auto()
      assert.equal(before.clock.day,-7+i)
      assert(before.flags['prepared'+(i-7)])
      if (i===0 && (full || touch)) await visit('bunker')
      if (i===0 && full) {
        await x(650); await y(653)
        await action('升起车库卷门')
        await visit('garage')
        await y(434)
        await action('取出止血包')
        await visit('pharmacy')
        await y(570); await action('救助值守员')
        await y(721); await x(835)
        assert((await auto()).flags.porterHome)
      }
      if (full && i===1) {
        await x(400); await visit('tower')
        await x(220); await y(324); await visit('water')
        await y(722); await x(835)
      }
      if (full && i===2) {
        await x(1095); await y(541); await x(1010); await visit('supermarket')
        await x(1190); await visit('cafe')
        await x(1330); await y(347); await x(1225); await visit('hospital')
        await x(1330); await y(185); await x(1525); await visit('checkpoint')
        await y(734); await x(1420); await visit('factory')
        await x(1330); await y(1075); await x(1180); await visit('substation')
        await x(1330); await y(721); await x(835)
        assert.equal((await auto()).district.taken.length,12)
        await click('地图'); await photo('map')
        await click('返回暂停菜单'); await click('继续游戏')
        await click('背包')
        const food = page.locator('.cargo').filter({hasText:'食物'}).getByText('使用')
        if (await food.isEnabled()) await press(food)
        for (const label of ['建材','净水','药品']) {
          await press(page.locator('.cargo').filter({hasText:label}).getByText('入库'))
        }
        assert.equal((await auto()).district.bag.materials,0)
        await click('合上背包')
      }
      await action('进入 地堡')
      await click(/休息至次日|接下商街夜班/)
      record(route+' 安排完成 '+(i-7))
    }
    await x(650)
    if (!full) { await y(653); await action('升起车库卷门') }
    await y(490)
    const mark = await pos()
    await photo('before')
    const safe = await read('save')
    await action('在商街守到午夜')
    await page.waitForTimeout(1050)
    await photo('blackout')
    await click(/回应塞拉/)
    await photo('after')
    assert.deepEqual(await pos(),mark)
    const midnight = await interrupt()
    assert.equal(midnight.district.night,'outside')
    assert.equal(midnight.characters.find(c=>c.id==='sela').active,false)
    const loss = midnight.district.loss
    assert.equal(loss.injury,full ? 0:2)
    assert.equal(loss.power,full ? 2:12)
    assert.equal(loss.water,full ? 0:4)
    await action('发出求救信号')
    await page.locator('.objective').filter({hasText:'跟塞拉向南'}).waitFor()
    await photo('escort')
    await y(592); await action('跟塞拉下车库')
    if (touch) await page.setViewportSize({width:844,height:390})
    await x(196); await photo('passage')
    const saved = await reload('passage')
    assert.deepEqual(saved.district.loss,loss)
    assert.deepEqual(await read('save'),safe)
    assert.equal(saved.district.room,'passage')
    await x(340); await action('拉起地堡闸门')
    await y(102); await photo('seal')
    await action('与塞拉合力封门')
    const dawn = await auto()
    assert.equal(dawn.phase,'shelter')
    assert.equal(dawn.flags.gateSealed,true)
    assert.equal(dawn.clock.absoluteMinutes,1800)
    assert.deepEqual(dawn.district.loss,loss)
    await photo('home')
    const restored = await reload('sealed')
    assert.deepEqual(restored.district,dawn.district)
    await json(route+'-v6.json',await read('save'))
    await click('暂停')
    await click('保存游戏'); await click(/手动槽 1/)
    if(paired && route==='refuse') await click('确认覆盖')
    const manual = await read('slot1')
    assert.deepEqual(manual.state.district,dawn.district)
    await click('读档'); await click(/手动槽 1/)
    await click('继续游戏')
    assert.match(await page.locator('.loss').innerText(),new RegExp('水 −'+loss.water))
    await action('进入 地堡'); await click(/调查无线电/)
    assert((await auto()).flags.shelterSettled)
    if (shelter) {
      const { runShelterRoute } = await import('./test-m3-browser.mjs')
      results[route] = await runShelterRoute({page,route,x,y,action,photo,auto,click,read,record,json,reload})
      await json(route+'-walk.json',times)
      await json('outcomes.json',results)
      if(paired && route==='accept') {
        await page.close()
        continue
      }
      if(paired) {
        const entry=await read('archiveOpen')
        assert.notEqual(entry.worldSeed,(await read('archiveClosed')).worldSeed)
        assert.equal(entry.worldSeed,results.accept.seed)
        await click('读档')
        const old=button(/通关 · 开放/)
        await old.scrollIntoViewIfNeeded()
        await button(/通关 · 封闭/).scrollIntoViewIfNeeded()
        await photo('pair')
        await press(old)
        await y(725)
        await action('查看第一章记录')
        assert.equal(await page.locator('.chapter-lines').innerText(),results.accept.report)
        record('同源双周目归档 · 第二次重开后复读第一周目，报告一致')
      }
      await ctx.close()
      continue
    }
    if (!full) {
      await click('背包')
      const meds = page.locator('.cargo').filter({hasText:'药品'})
      await press(meds.getByText('装入')); await press(meds.getByText('使用'))
      assert.equal((await auto()).player.injury,1)
      await press(meds.getByText('装入')); await click('合上背包')
      await y(825); await x(1320); await y(1072); await x(1258)
      await page.locator('.action').filter({hasText:'撤回地堡'}).waitFor()
      const beforeFight = await read('save')
      if (touch) await click('远程攻击')
      else await page.keyboard.press('k')
      assert.equal((await interrupt()).resources.ammunition,beforeFight.state.resources.ammunition-1)
      assert.deepEqual(await read('save'),beforeFight)
      await photo('retreat')
      await action('撤回地堡')
      const retreated = await auto()
      assert.equal(retreated.district.bag.medicine,0)
      assert.equal(retreated.enemies.length,0)
      assert.equal(retreated.player.position.x,835)
      record(route+' 手动读档、用药、街区攻击与丢包撤退')
    }
    await json(route+'-walk.json',times)
    results[route] = {mark, loss, grid:dawn.flags.gridOnline, injuries:dawn.player.injury, supplies:dawn.resources, searched:dawn.district.searched}
    record(route+' 同机位 '+mark+' 封门读档与无线电 '+JSON.stringify(loss))
    await json('outcomes.json',results)
    await ctx.close()
  }
  if (results.lean && results.prepared) assert.notDeepEqual(results.lean.loss,results.prepared.loss)
}
