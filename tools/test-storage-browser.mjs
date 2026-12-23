import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'

// Only isolated storage inputs change. The actual save and restart paths use the game UI.
export async function storageRecovery({browser,url,open,click,shot,read,json,record,originalRoute}) {
  const context=(entries,touch=false)=>browser.newContext({
    viewport:touch?{width:390,height:844}:{width:1440,height:900},isMobile:touch,hasTouch:touch,
    storageState:{cookies:[],origins:[{origin:new URL(url).origin,localStorage:
      Object.entries(entries).map(([key,value])=>({name:'last-light-'+key,value}))}]}
  })
  const raw=await readFile(new URL('./fixtures/save-v6-camp.json',import.meta.url),'utf8')
  const before=JSON.parse(raw).state
  const camp=await context({interrupt:raw})
  const p=await open(camp)
  await click('继续游玩')
  await p.getByText(/已按塞拉当前状态更新营地选项/).waitFor()
  assert.equal(await p.evaluate(()=>localStorage.getItem('last-light-interrupt')),raw)
  await shot('camp-migrated')
  await click('继续游戏')
  const option=p.getByRole('button',{name:/让塞拉出面/})
  assert(await option.isDisabled())
  await shot('camp-away')
  await p.reload()
  const saved=await read('interrupt')
  assert.deepEqual(saved.state.expedition,before.expedition)
  assert.deepEqual(saved.state.clock,before.clock)
  assert.deepEqual(saved.state.party,before.party)
  assert.deepEqual(saved.state.player.position,before.player.position)
  assert(saved.state.currentEvent.choices.find(c=>c.id.endsWith('.intimidate')).disabled)
  await json('camp-restored.json',saved)
  await click('继续游玩')
  await click('继续游戏')
  assert(await option.isDisabled())
  await click(/潜入绕过/)
  await p.locator('.survey').waitFor()
  assert.equal((await read('save')).state.expedition.currentNode,'region.logistics.parking')
  assert.equal((await read('save')).state.settlement.threat,before.settlement.threat)
  await shot('camp-continued')
  await camp.close()
  record('v6 单一旧中断 · 现场禁用出面，强刷后潜入绕过，没有增加敌意')

  const completed=await originalRoute()
  assert(completed.state.flags.settlementEntryOpen && completed.state.flags.completed)
  await json('completed.json',completed)
  const value=JSON.stringify(completed)
  const broken='{"truncated":'
  for(const prior of [true,false]){
    const tag=prior?'duplicate':'alternate'
    const ctx=await context({save:value,archiveOpen:broken,...(prior?{'archiveOpen.100':value}:{})},prior)
    if(!prior) await ctx.addInitScript(()=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,val){
        if(key.startsWith('last-light-archiveOpen.')) throw new DOMException('quota','QuotaExceededError')
        return write.call(this,key,val)
      }
      window.restoreWrites=()=>{Storage.prototype.setItem=write}
    })
    const page=await open(ctx)
    const clickButton=name=>{
      const btn=page.getByRole('button',{name,exact:typeof name==='string'})
      return prior?btn.tap():btn.click()
    }
    const archives=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('last-light-archiveOpen'))))
    if(prior){
      await clickButton('继续游玩')
      await page.getByText(/通关记录已保留/).waitFor()
      await page.locator('.survey').waitFor()
      await clickButton('暂停')
      await clickButton('返回标题')
    }
    await clickButton('开始新游戏')
    await clickButton('确认新游戏')
    if(!prior){
      await page.getByRole('alert').filter({hasText:/通关档待保存/}).waitFor()
      await shot('alternate-quota')
      assert.deepEqual(await read('save'),completed)
      assert.deepEqual(await archives(),{'last-light-archiveOpen':broken})
      await page.evaluate(()=>window.restoreWrites())
      await clickButton('确认新游戏')
    }
    await page.locator('.survey').waitFor()
    const fresh=await read('save')
    assert(!fresh.state.flags.completed && fresh.state.clock.day===-7 && fresh.worldSeed!==completed.worldSeed)
    const kept=await archives()
    assert.equal(kept['last-light-archiveOpen'],broken)
    const history=Object.keys(kept).filter(k=>k.startsWith('last-light-archiveOpen.'))
    assert.equal(history.length,1)
    if(prior) assert.equal(kept['last-light-archiveOpen.100'],value)
    const archive=JSON.parse(kept[history[0]])
    assert.deepEqual(archive.state,completed.state)
    await json(tag+'-history.json',archive)
    await clickButton('暂停')
    await clickButton('读档')
    const item=page.getByRole('button',{name:/往期通关 · 开放/})
    await item.scrollIntoViewIfNeeded()
    assert.equal(await page.locator('.status').count(),0)
    assert(await page.getByRole('button',{name:/^通关 · 开放/}).isDisabled())
    await shot(tag+'-slots')
    await clickButton(/往期通关 · 开放/)
    await page.getByText(/通关记录已保留/).waitFor()
    await page.locator('.survey').waitFor()
    await shot(tag+'-restored')
    assert.deepEqual(await archives(),kept)
    await ctx.close()
    record(tag+' · 最近槽损坏原文保留，确认重开并复读唯一往期档')
  }
}
