// Observers measure production WebGL and Web Audio only. Gameplay uses Playwright input and the visible HUD.
import { strict as assert } from 'node:assert'
import { cpus, totalmem, arch, platform } from 'node:os'

export function observe(){
  const frames=[],channels=[],tones=[],buses=[]
  let counts=[]
  const gl=WebGL2RenderingContext.prototype
  const draw=gl.drawElementsInstanced
  gl.drawElementsInstanced=function(mode,n,type,offset,count){
    if(!targets.get(this)) counts.push([n,count])
    return draw.apply(this,arguments)
  }
  const clear=gl.clear,bind=gl.bindFramebuffer
  const targets=new WeakMap()
  gl.bindFramebuffer=function(target,fbo){
    if(target!==this.READ_FRAMEBUFFER)targets.set(this,fbo)
    return bind.apply(this,arguments)
  }
  gl.clear=function(mask){
    if(!targets.get(this)&&mask&this.COLOR_BUFFER_BIT&&this.canvas.isConnected){frames.push(performance.now());counts=[]}
    return clear.apply(this,arguments)
  }
  const outputs=new WeakMap(),motors=[]
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(dest){
    outputs.set(this,dest)
    if(dest===this.context.destination){
      const a=this.context.createAnalyser()
      connect.call(this,a)
      buses.push(a)
    }
    return connect.apply(this,arguments)
  }
  const pan=AudioContext.prototype.createStereoPanner
  AudioContext.prototype.createStereoPanner=function(){
    const out=pan.call(this)
    channels.push(out)
    return out
  }
  const start=AudioScheduledSourceNode.prototype.start
  AudioScheduledSourceNode.prototype.start=function(){
    tones.push(this.frequency?.value??0)
    if([53,107].includes(this.frequency?.value)) motors.push(outputs.get(outputs.get(this)))
    return start.apply(this,arguments)
  }
  window.measure=()=> {
    const a=buses.at(-1),data=new Float32Array(2048)
    a?.getFloatTimeDomainData(data)
    return {frames,counts,motorLevels:motors.map(g=>g?.gain.value),frequencies:[...new Set(tones)],clock:performance.now(),quality:document.querySelector('[data-quality]')?.dataset.quality,
      sampleRate:a?.context.sampleRate,state:a?.context.state,voices:tones.length,
      rms:Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length),pan:channels.slice(-4).map(c=>c.pan.value)}
  }
}
export function distribution(points){
  const spans=points.slice(1).map((t,i)=>t-points[i]).sort((a,b)=>a-b)
  assert(spans.length>50)
  const at=p=>Number(spans[Math.floor(spans.length*p)].toFixed(2))
  const seconds=(points.at(-1)-points[0])/1000
  return {frames:spans.length,seconds:+seconds.toFixed(2),fps:+(spans.length/seconds).toFixed(2),
    medianMs:at(.5),p95Ms:at(.95),p99Ms:at(.99),worstMs:+spans.at(-1).toFixed(2)}
}

export async function polish({browser,open,shot,record,json,url}) {
  const machine={model:cpus()[0].model,os:platform(),arch:arch(),memoryGiB:totalmem()/2**30,browser:browser.version()}
  const results=[]
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
    const mobile=width!==1440
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile})
    await ctx.addInitScript(observe)
    const p=await open(ctx)
    const measure=()=>p.evaluate(()=>window.measure())
    const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
    const press=name=>mobile?button(name).tap():button(name).click()
    const cold=await measure()
    const startup=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name))
    assert(!startup.some(path=>/\/(Stage|three|District|Interior|Logistics|Courtyard)-/.test(path)))
    await press('开始新游戏')
    const begin=(await measure()).clock
    await press('确认新游戏')
    await p.locator('.survey').waitFor()
    await p.waitForFunction(()=>window.measure().frames.length>=3)
    const running=await measure()
    const gpu=await p.evaluate(()=>{
      const canvas=document.querySelector('canvas')
      const gl=canvas.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
      return {renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[canvas.width,canvas.height],dpr:devicePixelRatio}
    })
    await p.waitForTimeout(1500)
    await shot('view-'+width)
    const cdp=await ctx.newCDPSession(p)
    async function touch(label,ms,double=false){
      const point=async (name,id)=>{
        const box=await button(name).boundingBox()
        return {x:box.x+box.width/2,y:box.y+box.height/2,id}
      }
      const touchPoints=[await point(label,0)]
      if(double)touchPoints.push(await point('冲刺',1))
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
      await p.waitForTimeout(ms)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    const pos=async()=>Number((await p.locator('.survey').innerText()).match(/\d+/)[0])
    const initial=await pos()
    const audio=[]
    const start=(await measure()).frames.length
    const moves=[]
    for(let i=0;i<4;i++){
      const running=i>=2,key=i%2?'d':'a',ms=running?1000:1830
      if(mobile)await touch(i%2?'向右移动':'向左移动',ms,running)
      else {
        if(running)await p.keyboard.down('Shift')
        await p.keyboard.down(key)
        await p.waitForTimeout(ms)
        await p.keyboard.up(key)
        if(running)await p.keyboard.up('Shift')
      }
      const {frames,...sample}=await measure()
      audio.push(sample)
      moves.push(await pos())
    }
    const end=await measure(),timestamps=end.frames.slice(start)
    const perf=distribution(timestamps)
    const item={width,height,mobile,gpu,titleMs:+cold.clock.toFixed(1),
      firstGLMs:+running.frames[0].toFixed(1),fromConfirmMs:+(running.frames[0]-begin).toFixed(1),
      quality:end.quality,initial,moves,perf,audio}
    await json('frames-'+width+'.json',{...item,timestamps,startup})
    assert(initial-moves[0]>110 && moves[1]-moves[2]>110,'walk and sprint must both travel')
    assert(audio.some(s=>s.rms>.0002 && s.voices>6 && s.state==='running'),'no live mix')
    assert(audio.some(s=>s.pan.some(v=>v<0)&&s.pan.some(v=>v>0)),'no stereo separation')
    assert.equal(end.quality,mobile?'low':'high')
    const stopped=await pos()
    await p.waitForTimeout(350)
    assert(Math.abs(await pos()-stopped)<9)
    await press('暂停')
    await p.waitForFunction(()=>window.measure().state==='suspended')
    const paused=(await measure()).frames.length
    await p.waitForTimeout(450)
    assert((await measure()).frames.length-paused<9)
    await press('设置')
    await p.getByLabel('画质').selectOption('low')
    await p.locator('input[type=range]').press('Home')
    await p.getByLabel('减少动效').check()
    await shot('options-'+width)
    await press('关闭')
    await press('继续游戏')
    await p.getByText(/静音/).first().waitFor()
    await p.waitForTimeout(400)
    const muted=await measure()
    assert.equal(muted.state,'suspended')
    assert.equal(muted.quality,'low')
    await p.reload()
    await press('设置')
    assert.equal(await p.getByLabel('画质').inputValue(),'low')
    assert(await p.getByLabel('减少动效').isChecked())
    assert.equal(await p.locator('input[type=range]').inputValue(),'0')
    await press('关闭')
    await press('继续游玩')
    await press('继续游戏')
    await p.locator('.survey').waitFor()
    assert.equal((await measure()).voices,0)
    assert(Math.abs(await pos()-stopped)<9)
    await ctx.close()
    results.push(item)
    record(width+'×'+height+' '+end.quality+' · '+JSON.stringify(perf))
  }
  await json('performance.json',{machine,results})
  const bad=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}})
  await bad.addInitScript(()=>{window.AudioContext=class {constructor(){throw Error('unavailable')}}})
  const page=await bad.newPage()
  // Chrome may request the title chunk for both modulepreload and import.
  const faults=[],injected=[],exceptions=[]
  const deny=route=>{
    injected.push(route.request().url())
    return route.abort('failed')
  }
  page.on('requestfailed',r=>faults.push(r.url()))
  page.on('pageerror',e=>exceptions.push(e.message))
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await page.route('**/GameScene-*.js',deny)
  await page.goto(url)
  await page.getByRole('alert').filter({hasText:'游戏入口未能加载'}).waitFor({timeout:6500})
  assert(faults.some(f=>f.includes('/GameScene-')))
  await page.screenshot({path:process.env.M1_REPORT+'/title-fallback.png'})
  await page.unroute('**/GameScene-*.js')
  await page.route('**/Stage-*.js',deny)
  await click('重新载入')
  await page.getByRole('button',{name:'开始新游戏'}).waitFor()
  await page.screenshot({path:process.env.M1_REPORT+'/title-recovered.png'})
  record('Cold title chunk failure, initial recovery button and reload passed')
  await click('开始新游戏')
  await click('确认新游戏')
  await page.getByText('场景未能加载').waitFor({timeout:6500})
  await page.screenshot({path:process.env.M1_REPORT+'/asset-fallback.png'})
  assert(faults.some(f=>f.includes('/Stage-')))
  await page.unroute('**/Stage-*.js')
  await click('重新载入')
  await click('继续游玩')
  await click('继续游戏')
  await page.getByText(/音频不可用/).first().waitFor()
  await page.keyboard.down('a')
  await page.waitForTimeout(740)
  await page.keyboard.up('a')
  assert(Number((await page.locator('.survey').innerText()).match(/\d+/)[0])<815)
  await page.screenshot({path:process.env.M1_REPORT+'/silent-retry.png'})
  await json('expected-faults.json',faults)
  await json('injection.json',{injected,exceptions})
  assert.deepEqual(exceptions,[])
  assert.equal(new Set(injected).size,2)
  assert.deepEqual([...faults].sort(),[...injected].sort())
  await bad.close()
  record('Independent failure injection · missing stage retry and unavailable audio with visible HUD passed')
}

// Playwright normally emulates focus on every tab. Release it for the tab under test.
export async function background({ctx,open,shot,record,json,read,fresh,click}){
  await ctx.addInitScript(observe)
  const p=await open(ctx)
  const events=[]
  p.on('console',m=>{if(/^(freeze|resume|visibilitychange|pagehide) /.test(m.text()))events.push(m.text())})
  const cdp=await ctx.newCDPSession(p)
  await cdp.send('Emulation.setHardwareConcurrencyOverride',{hardwareConcurrency:4})
  await p.setViewportSize({width:1440,height:900})
  await p.waitForTimeout(1350)
  await p.bringToFront()
  await p.waitForFunction(()=>!document.hidden)
  await fresh()
  if(await p.getByText('中断已暂停').isVisible()){
    await p.bringToFront()
    await click('继续游戏')
  }
  await p.locator('.survey').waitFor()
  const sample=()=>p.evaluate(()=>{
    const {state,frames,quality}=window.measure()
    return {state,quality,frames:frames.length,visible:document.visibilityState,cores:navigator.hardwareConcurrency,
      buffer:document.querySelector('canvas').width}
  })
  const low=await sample()
  assert.equal(low.quality,'low')
  assert(low.buffer<1440)
  await shot('four-cores')
  await click('暂停')
  await click('设置')
  await p.getByLabel('画质').selectOption('high')
  await click('关闭')
  await click('继续游戏')
  await p.waitForFunction(()=>document.querySelector('canvas').width===1440)
  await p.waitForFunction(()=>window.measure().state==='running')
  const high=await sample()
  assert.equal(high.quality,'high')
  record('Four logical cores emulated · automatic resolution drop and manual override passed')
  await p.keyboard.down('a')
  await p.waitForTimeout(800)
  await p.keyboard.up('a')
  const safe=await read('save')
  await p.evaluate(()=>{
    for(const type of ['visibilitychange','freeze','resume','pagehide'])
      document.addEventListener(type,()=>console.info(type,document.visibilityState))
  })
  const other=await ctx.newPage()
  await other.bringToFront()
  await p.waitForTimeout(800)
  const hidden=await sample()
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
  await other.waitForTimeout(1450)
  await cdp.send('Page.setWebLifecycleState',{state:'active'})
  await p.bringToFront()
  await p.waitForTimeout(450)
  const resumed=await sample()
  await json('background.json',{low,high,hidden,resumed,events})
  await shot('back')
  assert.deepEqual(events,['visibilitychange hidden','freeze hidden','resume hidden','visibilitychange visible'])
  assert.equal(hidden.visible,'hidden')
  assert.equal(hidden.state,'suspended')
  assert.equal(resumed.visible,'visible')
  assert.equal(resumed.state,'suspended')
  await p.getByText('中断已暂停').waitFor()
  const interruption=await read('interrupt')
  assert.equal(interruption.state.pausedBy,'visibility')
  assert.deepEqual(await read('save'),safe)
  await json('background-interrupt.json',interruption)
  await click('继续游戏')
  await p.waitForFunction(()=>window.measure().state==='running')
  await p.waitForTimeout(600)
  const x=Number((await p.locator('.survey').innerText()).match(/\d+/)[0])
  assert(Math.abs(x-interruption.state.player.position.x)<5 && x<800)
  record('Second tab, hidden, frozen, active, resume · no navigation, save unchanged, audio suspended and restored')
  await other.close()
  await p.close()
}
