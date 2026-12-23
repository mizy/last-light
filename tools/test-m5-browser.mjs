// Continue from the M4 receipt. Input uses only visible buttons, keys and the survey HUD.
import {strict as assert} from 'node:assert'

export async function finishChapter({page,route,x,y,action,photo,auto,click,read,record,json,reload,touch}) {
  const plan=process.env.M5_PLAN==='pair' ? (route==='accept'?'defend':'hide') : process.env.M5_PLAN
  const label={defend:'守门迎战',hide:'断电隐蔽',negotiate:'前院谈判',move_wounded:'转移伤员'}[plan]
  assert(label)
  const open=route==='accept'
  const arch=open?'archiveOpen':'archiveClosed'
  const before=await auto()
  const slot=await read('slot1')
  assert(slot.state.flags.gateSealed)
  assert.equal(before.flags.eveAccepted,open)
  if(open) assert(before.bunkerUpgrades.medical&&before.flags.vehicleRepaired&&before.flags.driverRescued)
  else assert(before.flags.eveRefused&&before.flags.relayOnline&&before.field.receipts[1].result==='败退')
  await action('进入 地堡')
  await click(/值守至第六天/)
  const clearNotice=async()=>{
    const notice=page.locator('.event-panel .status')
    await notice.waitFor({timeout:2500})
    assert(await notice.evaluate(el=>{
      const save=el.getBoundingClientRect()
      const panel=el.closest('.event-panel').getBoundingClientRect()
      return save.top>=panel.top && save.right<=panel.right &&
        [...document.querySelectorAll('.event-choices button,.chapter-lines div')].every(item=>{
          const line=item.getBoundingClientRect()
          return line.top>=save.bottom && line.bottom<=panel.bottom
        })
    }),'Read the complete result and choices immediately, while the save message is visible')
    if(touch) assert.doesNotMatch(await page.locator('.event-panel').innerText(),/\b[ERJK]\b/)
  }
  await clearNotice()
  await photo('watch')
  const safe=await read('save')
  assert.equal(safe.state.currentEvent.id,'raid.small')
  assert.equal(safe.state.clock.absoluteMinutes,6*1440+1080)
  await click(new RegExp('^'+label))
  const began=performance.now()
  const inYard=page.locator('.squad')
  await inYard.waitFor()
  await photo('yard')
  if(touch && page.viewportSize().width<=530){
    const gate=await page.locator('.gate-label').boundingBox()
    const commands=await inYard.boundingBox()
    assert(gate && commands && gate.x+gate.width<=page.viewportSize().width &&
      (gate.x>=commands.x+commands.width || gate.y>=commands.y+commands.height),
      'The retreat marker must clear the squad controls')
  }
  const atStation=async label=>{
    await action(label)
    await page.locator('.squad output').waitFor()
  }
  const wait=async label=>page.locator('.objective').filter({hasText:label}).waitFor({timeout:8500})
  await y(832)
  if(plan==='defend') {
    await atStation('锁住横闩')
    await click(touch?'取消':'X 取消')
    await atStation('锁住横闩')
    const mid=await reload('sealed')
    assert.equal(mid.field.task.id,'station')
    assert(mid.finale.live && mid.finale.stage===0)
    await json('bar.json',mid)
    await wait('守在横闩')
    const aim=await page.locator('.objective').innerText()
    assert.match(aim,touch?/近战 \/ 射击/:/J 近战 \/ K 射击/)
    if(touch) assert.doesNotMatch(aim,/[JK]/)
    await click(touch?'守点':'C 守点')
    await page.locator('.foe-tag').first().waitFor({timeout:38000})
    await photo('attack')
    const fight=await reload('sealed')
    assert(fight.finale.live && fight.enemies.length>=1)
    await inYard.waitFor()
    await json('raid-interrupt.json',await read('interrupt'))
    assert.deepEqual(await read('save'),safe)
    for(let i=0;i<40&&await inYard.isVisible();i++) {
      if(touch) await click(i%2?'近战攻击':'远程攻击')
      else await page.keyboard.press(i%2?'j':'k')
      await page.waitForTimeout(460)
    }
  } else if(plan==='hide') {
    await x(665);await atStation('拉下总闸')
    await wait('伏低静候')
    await photo('blackout-watch')
    const dark=await reload('sealed')
    assert(dark.finale.outageUntil>dark.clock.absoluteMinutes && dark.finale.live)
    assert.deepEqual(await read('save'),safe)
    await json('dark-interrupt.json',await read('interrupt'))
    await x(835);await y(724);await atStation('伏低静候')
  } else {
    const move=plan==='move_wounded'
    await x(1005)
    await atStation(move?/抬起伤员|接应受伤/:/准备交换/)
    await wait(move?'维护通道':'举白旗')
    await x(835)
    await photo(move?'stretchers':'trade')
    if(move) await x(665)
    await atStation(move?'送进维护通道':'举白旗交涉')
  }
  await inYard.waitFor({state:'hidden',timeout:17000})
  const result=await auto()
  assert.equal(result.phase,'act2')
  assert.equal(result.finale.plan,'raid.'+plan)
  assert.equal(result.finale.result,'held')
  assert.equal(result.flags.evacuated,plan==='move_wounded')
  if(plan==='defend') {
    assert(result.finale.shots>0)
    assert.equal(safe.state.resources.ammunition-result.resources.ammunition,result.finale.shots)
  }
  if(plan==='negotiate') assert(result.finale.expense.includes('−'))
  if(plan==='hide') assert(result.finale.outageUntil>result.clock.absoluteMinutes)
  await json('after-raid.json',await read('save'))
  record(label+' · '+Math.round((performance.now()-began)/100)/10+' 秒 · '+result.eventLog[0].text)
  const restored=await reload('sealed')
  assert.deepEqual(restored.finale,result.finale)
  await action('进入 地堡')
  await photo('cost')
  await click(/收听至第七天/)
  const signal=await auto()
  assert.equal(signal.clock.absoluteMinutes,7*1440+360)
  assert.equal(signal.currentEvent.id,'act2.hook')
  assert.equal(signal.shelter.reports[0].day,7)
  if(plan==='move_wounded') assert(signal.shelter.reports[0].notes.some(n=>n.includes('维护通道')))
  await photo('signal')
  await click(/抄下频率/)
  assert(!(await auto()).flags.completed)
  await action('进入 地堡')
  const quota=process.env.M5_QUOTA
  if(quota) {
    // Fail only the dedicated write. The autosave and interrupt use real browser storage.
    await page.evaluate(slot=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key==='last-light-'+slot) throw new DOMException('quota','QuotaExceededError')
        return write.call(this,key,value)
      }
      window.releaseQuota=()=>{Storage.prototype.setItem=write}
    },arch)
  }
  await click(open?/开放聚落/:/封闭地堡/)
  if(quota) {
    const safe=await read('save')
    assert(safe.state.flags.completed)
    assert.equal(await read(arch),null)
    await click('暂停')
    await click('重试归档')
    await photo('quota')
    assert.equal(await read(arch),null)
    if(quota==='resume'){
      await click('返回标题')
      await click('开始新游戏')
      await click('确认新游戏')
      await page.getByRole('alert').filter({hasText:/通关档待保存/}).waitFor()
      await photo('protected')
      assert.deepEqual(await read('save'),safe)
      assert.equal(await read(arch),null)
      // A fresh document removes the quota fault. Select the completed safe point.
      await page.reload()
      await click('读档')
      await click(/自动安全点/)
    } else {
      await page.evaluate(()=>window.releaseQuota())
      await click('重试归档')
      await click('继续游戏')
    }
    await page.locator('.survey').waitFor()
    assert.deepEqual((await read(arch)).state,safe.state)
    await photo('recovered')
    record(arch+' · 写入不足、保留自动档、'+(quota==='resume'?'阻止重开后重载自动档补写':'暂停重试归档')+'成功')
  }
  const saved=await read(arch)
  assert(saved.state.flags.completed && saved.state.phase==='summary')
  assert.equal(saved.state.flags.settlementEntryOpen,open)
  assert.equal(saved.state.settlement.population,before.settlement.population+Number(open)*2)
  await json(arch+'.json',saved)
  await photo(open?'open':'closed')
  await y(837)
  for (const [name,x1,y1] of [['塞拉',835,842],['伊芙',665,831],['林知夏',1005,831],['许星遥',835,995]]) {
    await x(x1)
    await y(y1)
    await action(name)
    await photo(name)
    await click(/^返回前院/)
  }
  await y(724)
  await action('查看第一章记录')
  await clearNotice()
  await photo('summary')
  const report=await page.locator('.chapter-lines').innerText()
  assert(report.includes('第二幕') && report.includes(label))
  assert.equal((await auto()).finale.reviews.length,4)
  await click(/重新开始/)
  await click('取消')
  assert.equal((await auto()).worldSeed,saved.worldSeed)
  await click(/重新开始/)
  await click('确认新游戏')
  const fresh=await auto()
  assert.notEqual(fresh.worldSeed,saved.worldSeed)
  assert.equal(fresh.clock.day,-7)
  assert(!fresh.flags.completed && !fresh.flags.eveContact && !fresh.flags.gateSealed && !fresh.flags.raidDone)
  assert.deepEqual([fresh.player.injury,fresh.field.trips,fresh.district.roads.length,fresh.finale.reviews.length],[0,0,0,0])
  assert.equal(fresh.resources.ammunition,18)
  assert.equal(fresh.finale.plan,null)
  assert(!fresh.finale.outageUntil && !fresh.flags.evacuated && !fresh.flags.newNeighbours)
  assert.deepEqual(fresh.shelter.reports,[])
  assert.deepEqual(fresh.shelter.patients,[])
  assert.equal(fresh.field.receipts.length,0)
  assert.deepEqual(await read('slot1'),slot)
  assert.deepEqual(await read(arch),saved)
  await photo('restart')
  const reloaded=await reload('before')
  assert.equal(reloaded.worldSeed,fresh.worldSeed)
  await click('暂停');await click('读档');await photo('archives')
  await click(open?/通关 · 开放/:/通关 · 封闭/)
  await y(725);await action('查看第一章记录')
  assert.equal(await page.locator('.chapter-lines').innerText(),report)
  await click(/返回标题/)
  await page.getByRole('button',{name:'开始新游戏'}).waitFor()
  assert.deepEqual(await read(arch),saved)
  record(arch+' · 四人回访、取消重开、确认重开、手动档保留、强制刷新、通关档复读及回标题')
  return {raid:result.finale,report,seed:saved.worldSeed,freshSeed:fresh.worldSeed}
}

// Separate from the two chapter runs. Reload the player's checkpoint through the menu
// so all three alternatives start with a full field pack and the same world seed.
export async function checkEncounters({page,click,x,y,select,enter,photo,auto,read,json,record}) {
  const results=[]
  for(const [id,name,choice,flag] of [
    ['ram','维修车间',/攻击弱点/,'workshopCleared'],
    ['camp','流寇营地',/战斗/,'raiderHostile'],
    ['lab','封存样本库',/夺取密封样本/,'labBattle'],
  ]) {
    if(results.length) {
      if(await page.getByText('主角失去行动能力').isVisible()) await click(/^读取存档/)
      else {await click('暂停');await click('读档')}
      await click(/手动槽 2/);await click('继续游戏')
    }
    if(id==='lab') {
      await select('环线检查站',/房车取证队/);await enter('西侧隔离带')
      await x(820)
    } else {
      await select('环线检查站',/驾驶房车出发/)
      await enter('物流区入口');await select('堵塞收费站',/绕行/)
      await x(500);await y(220);await select('物流仓库',/潜入搜刮/);await y(700)
      if(id==='camp') {
        await select('维修车间',/修复车间电源/)
        await x(900);await y(380)
      }
    }
    await click('C 守点')
    await select(name,choice)
    const began=performance.now()
    const foes=page.locator('.foe-tag')
    await foes.first().waitFor()
    const initial=await read('interrupt')
    assert.equal(initial.state.enemies.length,id==='lab'?4:id==='camp'?3:1)
    await json(id+'-fight.json',initial)
    await photo(id+'-warning')
    let weak=false,aim=false,pursuit=false
    for(let i=0; i<160; i++) {
      if(await page.getByText('主角失去行动能力').isVisible()) break
      const labels=await foes.allTextContents()
      const alarm=await page.locator('.squad output').filter({hasText:'警戒追击'}).isVisible()
      if(alarm && !pursuit) {
        pursuit=true
        await photo(id+'-alarm')
        await json(id+'-alarm.json',await read('interrupt'))
        await click('Z 跟随')
      }
      if(!labels.length) {
        if(!alarm) break
        const aid=page.getByRole('button',{name:'1 包扎'})
        if(await page.getByRole('button',{name:'3 扶起'}).isVisible()) await click('3 扶起')
        else if(await aid.isEnabled() && /主角 [1-5]?\d\s/.test(await page.locator('.squad').innerText())) await click('1 包扎')
        await page.waitForTimeout(380)
        continue
      }
      aim ||= labels.some(l=>l.includes('⚠'))
      if(!weak && labels.some(l=>l.includes('破甲'))) {
        weak=true
        await photo(id+'-weak')
      }
      const status=await page.locator('.objective small').textContent()
      const melee=alarm || /弹药 0/.test(status)
      if(melee && await page.getByRole('button',{name:'Z 跟随'}).getAttribute('aria-pressed')==='false') await click('Z 跟随')
      await page.keyboard.press(melee?'j':'k')
      if(!alarm && id!=='ram' && !melee && i%2===0) {
        const key=i%4?'w':'s'
        await page.keyboard.down(key)
        await page.waitForTimeout(505)
        await page.keyboard.up(key)
        await page.waitForTimeout(245)
      } else await page.waitForTimeout(385)
    }
    const seconds=Math.round((performance.now()-began)/100)/10
    // Site clearance can coincide with a bandage or the ally rescue window.
    // The route has advanced but automatic saving stays locked until both end.
    const goal={ram:'流寇营地',camp:'房车停车场',lab:'河堤撤离点'}[id]
    if(!await page.getByText('主角失去行动能力').isVisible()) {
      await page.locator('.objective').filter({hasText:goal}).waitFor({timeout:5000})
      await page.locator('.squad output').first().waitFor({state:'hidden',timeout:9000})
      await page.locator('.squad').filter({hasText:/救援 \d+ 秒|倒地 \d+ 秒/}).waitFor({state:'hidden',timeout:23000})
    }
    const result=await auto()
    const won=!!result.flags[flag]
    const fallen=await page.getByText('主角失去行动能力').isVisible()
    await photo(id+'-result')
    results.push({id,seconds,won,fallen,weak,aim,pursuit})
    record(name+' '+JSON.stringify(results.at(-1)))
    assert(won||fallen,'Encounter unresolved')
    if(won) {
      assert.equal(result.enemies.length,0)
      await json(id+'-won.json',await read('save'))
    }
  }
  await json('patrol.json',results)
  assert(results.every(r=>r.won))
  return results
}
