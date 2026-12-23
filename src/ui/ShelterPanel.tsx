import { useState } from 'react'
import {
  RESOURCE_IDS, resourceLabel, CREW, ORDERS, crewName, facilities, hasClue, occupancy, patientNames, patientPlace, vanStatus,
  getCityActions, type GameState, type ShelterState,
} from '../domain'

const orders = { follow:'跟随', guard:'原地守点', return:'撤回地堡' }
const round = (n:number) => n.toFixed(1)
export function ShelterPanel({state:s, close, command, bed}:{
  state:GameState; close:()=>void; command:(order:ShelterState['order'])=>void; bed:()=>void
}) {
  const [tab,select] = useState('日报')
  const h=s.shelter, n=h.needs, r=s.resources, f=facilities(s), v=vanStatus(s), a=s.settlement
  const beds=occupancy(s), missing=beds.filter(p=>!p.bed)
  const roster = {
    sela: h.companion==='sela'?'外勤':'入口值守',
    eve: s.flags.eveAccepted ? h.companion==='eve'?'外勤':'医疗区照护' : patientPlace(s,0),
    lin_zhixia:s.flags.linFound?'轮诊':'医院',xu_xingyao:s.flags.xuFound?'设备巡检':'维修厂',
  }
  return <div className="backdrop"><section role="dialog" aria-label="地堡账本" className="panel ledger">
    <div className="ledger-head"><h2>地堡账本</h2><button onClick={close}>合上账本</button></div>
    <div className="stocks">{Object.entries({食物:r.food,净水:r.water,药品:r.medicine,建材:r.materials,电力:r.power,燃料:r.fuel}).map(([label,value])=>
      <span key={label}>{label}<b className={value<1?'low':''}>{round(value)}</b></span>)}</div>
    <nav>{['日报','床位','值班','设施','远征'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>select(t)}>{t}{t==='床位' && missing.length?' !':''}</button>)}</nav>
    {tab==='远征' && <>
      <strong>{s.flags.relayOnline?'中继在线':'中继离线'}　{s.flags.labEvidence?'已取证':'样本未知'}　{s.flags.driverRoute?'司机路线图':''}</strong>
      <small>敌意 {a.threat}　{s.flags.raiderHostile?'流寇已警戒':''}　{s.flags.trackerRemoved?'追踪器已移除':''}</small>
      {!s.field.receipts.length && <p>暂无回城记录</p>}
      {s.field.receipts.map(receipt=><article key={receipt.trip}>
        #{receipt.trip}　{receipt.signed?'已签收':'待签收'} · {receipt.summary}
        <small>{receipt.result==='败退'?'损失':'清单'}　{RESOURCE_IDS.filter(k=>receipt.cargo[k]).map(k=>resourceLabel(k)+' '+round(receipt.cargo[k])).join('　')||'空'}</small>
      </article>)}
    </>}
    {tab==='日报' && <>
      {s.flags.legacyLedger && <small>旧版日报未分列救援、安装与交通支出，已保留原库存。</small>}
      <small>06:00 交班　每人每天消耗食物、净水各 1。缺床者用量加倍。</small>
      <article>本班已用　食物 {round(h.rates.food)}　水 {round(h.rates.water)}　电 {round(h.rates.power)}　治疗用药 {s.district.medicineUsed}
        {h.response==='reply' && !h.patients.length && <small>正在为伤员额外备水，每日 2 份。</small>}</article>
      {h.reports.length===0 && <p>旧账未留存，下次交班开始记录。</p>}
      {h.reports.map((d,i)=><details key={d.day} open={i===0}>
        <summary>第 {d.day} 天　06:00　{d.notes[0] || '值守正常'}</summary>
        <div>食物 −{round(d.food)}　净水 −{round(d.water)} / +{round(d.filtered)}　治疗用药 {d.medicine}</div>
        <div>燃料 −{round(d.fuel)}　电力 −{round(d.power)} / +{round(d.generated)}</div>
        <small>{d.notes.slice(1).join('　·　')}</small>
      </details>)}
    </>}
    {tab==='床位' && <>
      <strong>常住 {a.population} 人　床位 {a.capacity} 张　{h.patients.length?hasClue(s)?'已知净水旁路':'暂无水站图':''}</strong>
      <article>{beds.map(b=><span className={b.bed?'':'low'} key={b.name}>{b.bed?'0'+b.bed:'缺床'} {b.name}　</span>)}</article>
      {missing.length>0 && <><small className="low">陈川在门厅过夜。每天额外耗水粮各 1，士气和安全各降 1。可在地堡门口或西侧床边安置。</small>
        {getCityActions(s).some(c=>c.id==='camp') && <button onClick={bed}>铺临时床　安全 −3 · 15 分钟</button>}</>}
      {h.patients.map((p,i)=><article key={i}>{patientNames[i]}　{patientPlace(s,i)}　{p.injury?'伤势 '+p.injury:'已稳定'}
        {p.treatedAt!==null && <small>上次换药　第 {p.treatedAt} 天</small>}</article>)}
      {s.phase!=='summary' && !s.flags.evacuated && <small>堡内西侧可换药，每人每天一次。轮诊人员在院外住宿。</small>}
    </>}
    {tab==='值班' && <>
      <strong>同行人选　{crewName(s,h.companion)}　·　{orders[h.order]}</strong>
      {s.phase!=='summary' && s.mode==='district' && !s.district.room && <nav>{ORDERS.map(o=><button key={o} disabled={o===h.order} onClick={()=>command(o)}>{orders[o]}</button>)}</nav>}
      {s.phase!=='summary' && <small>入堡向北到值班台换人。出发时同行者在入口集合，外围按 Z 跟随、C 守点、V 撤至入口。</small>}
      {CREW.map(id=><article key={id}><strong>{crewName(s,id)}　{h.history[id].length?roster[id]:'尚未遇见'}</strong>
        {h.history[id].map(line=><small key={line}>{line}</small>)}</article>)}
    </>}
    {tab==='设施' && <>
      <p>从地堡入口开门，向北到值班台检修。电量不足时依次停用制造、医疗和净水。</p>
      <article>供电　{f.gen?'发电 +'+f.supply+' / 天，耗油 1':f.online?'蓄电运行':'离线'}
        <small>基本负载 2，每台运行设备另耗电 1 / 天。</small></article>
      <article>净水站　{f.pump?'产水 +'+f.production+' / 天':f.water?'停电':'待修 · 建材 '+(hasClue(s)?1:3)}
        <small>医疗室　{f.medical?'清晨自动换药一人，需有床有药':s.bunkerUpgrades.medical?'停电':'未启用'}　制造间　{f.shop?'运行':s.bunkerUpgrades.workshop?'停电':'未启用'}</small></article>
      <article>防爆门　{s.bunkerUpgrades.gate?'已升级 · 安全 +10':s.flags.prepGateReinforced?'已加固':'标准门'}</article>
      <article>房车　{v.reason}　耐久 {s.vehicleHealth}/{s.vehicleMaxHealth}
        <small>维修需建材 {v.cost}，出车需燃料 3。徒步无需车辆或燃料。</small></article>
    </>}
    <div className="condition">饥饿 {round(n.hunger)}　口渴 {round(n.thirst)}　疲劳 {round(n.fatigue)}　压力 {round(n.stress)}　寒冷 {round(s.player.cold)}
      <small>士气 {round(a.morale)}　安全 {round(a.security)}　信任 {round(a.trust)}</small></div>
  </section></div>
}
