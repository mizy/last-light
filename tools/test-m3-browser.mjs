// Continues each route from a fresh seven-day playthrough. Only read saves for assertions.
import { strict as assert } from 'node:assert'

export async function runShelterRoute({page,route,x,y,action,photo,auto,click,read,record,json,reload}) {
  const home = async label => { await action('进入 地堡'); await click(label) }
  const wait = async day => {
    await home(/休息到下次日报/)
    const s=await auto()
    assert.equal(s.clock.absoluteMinutes,day*1440+360)
    assert.equal(s.shelter.reports[0].day,day)
    record(route+' 06:00 '+s.shelter.reports[0].text)
  }
  const ledger = async (tab,name) => {
    await click(/^账本/)
    await click(tab==='床位'?/^床位/:tab)
    await photo(name)
    await click('合上账本')
  }
  const accept=route==='accept'
  const entry=async()=>{await action('开门','f');await y(182)}
  const expedition=process.env.M1_ROUTE==='field'
  const salvage=async()=>{
    await y(100);await action('搜索 ·');await action('拾取到背包')
    await y(296);await action('出门')
  }
  if (accept) {
    await x(1095); await y(540); await x(1330); await y(345); await x(1225)
    await action('进入 社区医院'); await click(/邀请林知夏轮诊/)
    await x(1330); await y(723); await x(1420)
    if(expedition) { await action('开门','f');await salvage() }
    await action('进入 维修厂'); await click(/邀请许星遥值班/)
    assert((await auto()).flags.linFound && (await auto()).flags.xuFound)
    await x(835)
    await entry(); await photo('empty'); await y(296); await action('出门')
    record('轮诊与维修值班已安排')
  }
  await wait(2)
  await home(route==='refuse'?/保持无线电静默/:route==='aid'?/先检修房车/:/立即回应/)
  await wait(3)
  await photo('arrival')
  const before=await auto()
  await home(({accept:/接纳她们进入地堡/,refuse:/拒绝，让她们离开/,aid:/只提供有限援助/,outside:/让她们留在外围/})[route])
  const decision=await auto()
  assert(decision.flags[({accept:'eveAccepted',refuse:'eveRefused',aid:'eveAided',outside:'eveOutside'})[route]])
  assert.equal(decision.settlement.population,accept?5:2)
  assert.equal(decision.resources.medicine,before.resources.medicine-Number(route==='aid'))
  assert.equal(decision.shelter.patients.length,2)
  await json(route+'-decision.json',await read('save'))
  if (route==='outside' || process.env.M3_TOUCH==='1') await page.setViewportSize({width:390,height:844})
  await ledger('床位','beds')
  await photo('decision')
  if (accept) {
    await entry(); await photo('crowded')
    await x(147)
    await action('查看床边记录'); await click(/安置超容伤员/)
    assert.equal((await auto()).settlement.capacity,5)
    await action('查看床边记录'); await click(/为周岚换药/)
    assert.equal((await auto()).shelter.patients[0].injury,decision.shelter.patients[0].injury-2)
    await action('查看床边记录')
    assert(await page.getByRole('button',{name:/为周岚换药/}).isDisabled())
    await click(/暂时离开/)
    await x(200); await y(100)
    const desk=async label=>{await action('操作值班台'); await click(label)}
    await desk(/检修发电机/); await desk(/提前启用医疗室/); await desk(/修理房车/); await desk(/与伊芙同行/)
    await y(182); await photo('ward')
    if(process.env.M6_BATTERY) {
      const sample=async label=>{
        await page.getByText(label).first().waitFor()
        await page.waitForTimeout(2000)
        const {motorLevels,state}=await page.evaluate(()=>window.measure())
        assert.equal(state,'running')
        assert.equal(motorLevels.length,2)
        return {motorLevels,resources:(await auto()).resources}
      }
      const on=await sample(/发电中/)
      assert(on.resources.fuel>0 && on.motorLevels.every(g=>g>.001))
      await y(296); await action('出门')
      for(let day=4;day<45 && (await auto()).resources.fuel>0;day++) await wait(day)
      await entry()
      const battery=await sample(/蓄电供电/)
      assert(!battery.resources.fuel && battery.resources.power>0 && battery.motorLevels.every(g=>g<.00001))
      await photo('battery')
      await json('battery.json',await read('save'))
      await reload('sealed')
      const restored=await sample(/蓄电供电/)
      assert(restored.motorLevels.every(g=>g<.00001))
      record('燃料耗尽后照明保留，53 和 107 Hz 两路机组增益均归零，强刷后仍静止')
      return {on,battery,restored}
    }
    if (process.env.M3_TOUCH==='1') {
      await page.setViewportSize({width:844,height:390})
      await photo('ward-landscape')
    }
    await ledger('设施','power'); await ledger('值班','crew')
    const save=await auto()
    assert(save.flags.gridOnline && save.bunkerUpgrades.medical && save.flags.vehicleRepaired)
    const back=await reload('sealed')
    assert.deepEqual(back.shelter.patients,save.shelter.patients)
    assert.equal(back.shelter.companion,'eve')
    assert.equal(back.settlement.capacity,5)
    await photo('restored')
    await y(296); await action('出门')
    await x(650); await y(651); await action('开门','f')
    await photo('garage')
    if(expedition) await salvage()
    else await action('出门')
    await y(720); await x(835)
    if(expedition) {
      await click('背包')
      const store=page.locator('.cargo').filter({hasText:'建材'}).getByText('入库')
      if(process.env.M3_TOUCH==='1') await store.tap()
      else await store.click()
      await click('合上背包')
      assert.equal((await auto()).resources.materials,8)
      record('维修厂和车库实搜建材，出发前入库 8')
    }
    await click(/^账本/); await click('值班'); await click('原地守点')
    assert.equal((await auto()).shelter.order,'guard')
    await click(/^账本/); await click('值班'); await click('跟随')
  } else if (route==='aid') {
    await x(550); await y(767); await photo('sheltered')
    await click(/与 伊芙 交谈/); assert((await auto()).flags.eveClue)
    await y(720); await x(835)
  }
  await wait(4)
  const dawn=await auto()
  if(accept) {
    assert.equal(dawn.shelter.reports[0].aidFood,6)
    assert.equal(dawn.shelter.reports[0].aidWater,3)
    assert.equal(dawn.shelter.reports[0].installation,2)
    assert.equal(dawn.shelter.reports[0].medicine,2)
    assert.equal(dawn.resources.medicine,before.resources.medicine-2)
  }
  if(route==='outside') {await y(754); await photo('exposure')}
  if(route==='outside') assert.match(dawn.shelter.reports[0].text,/露宿受冻/)
  await ledger('日报','dawn')
  const back=await reload('sealed')
  assert.deepEqual(back.shelter.reports,dawn.shelter.reports)
  assert.deepEqual(back.shelter.patients,dawn.shelter.patients)
  await json(route+'-day4.json',await read('save'))
  if (accept || route==='refuse') {
    await y(820);await x(1525);await y(176)
    if(accept) {
      await click('暂停'); await click('保存游戏'); await click(/手动槽 2/); await click('继续游戏')
    }
    if(process.env.M1_ROUTE==='field') {
      const {runFieldRoute}=await import('./test-m4-browser.mjs')
      return runFieldRoute({page,route,x,y,action,photo,auto,click,read,record,json,reload})
    }
    await action('进入 环线检查站'); await photo('checkpoint')
    await click(/确认徒步路线/)
    const foot=await auto()
    assert.equal(foot.mode,'logistics')
    assert.equal(foot.expedition.vehicle,false)
    assert.deepEqual(foot.party.map(c=>c.id),[accept?'eve':'sela'])
    await photo('foot'); await json(route+'-foot.json',await read('save'))
    record(route+' 徒步出发 '+foot.party[0].name)
    if(accept) {
      await click('暂停'); await click('读档'); await click(/手动槽 2/); await click('继续游戏')
      await action('进入 环线检查站'); await click(/驾驶房车出发/)
      const rv=await auto()
      assert(rv.expedition.vehicle && rv.expedition.carried.food>foot.expedition.carried.food)
      await json(route+'-rv.json',await read('save'))
      record('检查站手动读档，改乘房车')
    }
  }
  return {settlement:dawn.settlement, reports:dawn.shelter.reports, history:dawn.shelter.history, patients:dawn.shelter.patients}
}
