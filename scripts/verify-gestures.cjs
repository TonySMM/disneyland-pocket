// PW_CORE 指向 Playwright 包目录。需安装 Playwright WebKit 与 Chrome。
// node scripts/verify-gestures.cjs <URL> <输出目录> [baseline]
const pw = require(process.env.PW_CORE || 'playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const [, , url, dir, mode] = process.argv
const baseline = mode === 'baseline'
fs.mkdirSync(dir,{recursive:true})

// WebKit 的公开 touchscreen 只有 tap，使用随浏览器发行的 Input 协议同时发送两个触点。
async function touchDriver(page,engine) {
  const wk=engine==='webkit'
  const session=wk ? page._connection.toImpl(page).delegate._pageProxySession : await page.context().newCDPSession(page)
  let prev=[]
  return async (type,...points)=>{
    const next=points.map(([x,y],i)=>({x:Math.round(x),y:Math.round(y),id:i+1}))
    const touchPoints=wk && type==='touchEnd' ? prev : next
    await session.send('Input.dispatchTouchEvent',{type,touchPoints})
    prev=next
  }
}

function startTrack(){
  const frames=[], ids=new Set(), trusted=[], q=s=>Array.from(document.querySelectorAll(s))
  let released=false
  function watch(e){if(e.type==='pointerup')released=true
    if(e.pointerType==='touch'){trusted.push(e.isTrusted);ids.add(e.pointerId)}}
  for(const e of ['pointerdown','pointermove','pointerup']) document.addEventListener(e,watch,true)
  let tick
  function measure(){
    const w=document.querySelector('.world').getBoundingClientRect(), z=w.width/393, frame={z,x:w.x,y:w.y,released,points:{}}
    function track(el,key,x,y){
      const r=el.getBoundingClientRect()
      frame.points[key]=[r.x+r.width/2-w.x-x,r.y+r.height/2-w.y-y]
    }
    for(const p of q('.pin')){
      const {place,geoX,geoY}=p.dataset
      track(p,'.'+place,+geoX,+geoY)
      const t=p.querySelector('.pinText')
      if(t)track(t,'#'+place,+geoX,+geoY)
      for(const b of p.querySelectorAll('.order,.ticket,.rush,.repair'))track(b,'+'+place+'/'+b.className,+geoX,+geoY)
    }
    for(const e of q('.landSign')){
      const r=e.getBoundingClientRect()
      frame.points['@'+e.textContent]=[(r.x+r.width/2-w.x)/z,(r.y+r.height/2-w.y)/z]
    }
    const path=document.querySelector('.routeLine path')?.getAttribute('d')
    if(path){
      const line=q('.pin.inRoute').map(p=>p.dataset.geoX+' '+p.dataset.geoY).join('L')
      if('M'+line!==path)throw Error('路线偏离真实锚点')
    }
    frames.push(frame)
    tick=requestAnimationFrame(measure)
  }
  measure()
  window.stopTrack=()=>{
    cancelAnimationFrame(tick)
    for(const e of ['pointerdown','pointermove','pointerup'])document.removeEventListener(e,watch,true)
    return {frames,trusted:trusted.length>0&&trusted.every(Boolean),touches:ids.size}
  }
}

function report({frames,trusted,touches}){
  const peak={'.':0,'#':0,'@':0,'+':0}, worst={}, start={}, range={...peak}
  let changes=0,flips=0,changesAfterEnd=0
  const round=n=>+n.toFixed(3)
  const rows=frames.map((f,i)=>{
    const d={'.':0,'#':0,'@':0,'+':0},prev=frames[i-1]
    if(prev && Math.abs(prev.z-f.z)>.0001)changes++
    for(const [key,pt] of Object.entries(f.points)){
      const type=key[0], a=prev?.points[key]
      const dist=b=>Math.hypot(pt[0]-b[0],pt[1]-b[1])
      start[key]??=pt
      range[type]=Math.max(range[type],dist(start[key]))
      if(!a)continue
      if(type==='#' && dist(a)>12)flips++
      d[type]=Math.max(d[type],dist(a))
      if(peak[type]<dist(a)){peak[type]=dist(a);worst[type]=key.slice(1)}
      if(f.released&&dist(a)>.01)changesAfterEnd++
    }
    return [i,round(f.z),round(f.x),round(f.y),...Object.values(d).map(round),Object.keys(f.points).length,+f.released].join(',')
  })
  const summary={frames:frames.length,released:frames.filter(f=>f.released).length,changes,trusted,touches,peak:Object.values(peak).map(round),range:Object.values(range).map(round),worst,flips,changesAfterEnd,
    min:round(Math.min(...frames.map(f=>f.z))),max:round(Math.max(...frames.map(f=>f.z))),end:round(frames.at(-1).z)}
  return {summary,csv:['frame,zoom,left,top,pinDelta,labelDelta,landDelta,badgeDelta,tracked,released',...rows].join('\n')+'\n'}
}

async function checkPhoto(page,touch,engine){
  const cards=page.locator('.poseCard'),stage=page.locator('.pvStage')
  await page.locator('nav button').nth(4).click()
  assert.equal(await cards.count(),9)
  await cards.nth(7).click()
  await stage.waitFor()
  const img=stage.locator('img')
  const current=async n=>{
    await page.waitForTimeout(320)
    assert.equal(await img.getAttribute('alt'),'姿势模板 '+n)
  }
  const move=async (dx,dy=0)=>{
    const x=195-dx/2,y=360
    await touch('touchStart',[x,y])
    for(let i=1;i<=6;i++)await touch('touchMove',[x+dx*i/6,y+dy*i/6])
    await touch('touchEnd')
  }
  const control=name=>page.locator('.poseViewer [aria-label="'+name+'"]')
  await current(8)
  await move(138); await current(9)
  await move(138); await current(9)
  assert(await control('下一张').isDisabled())
  await move(-138); await current(8)
  await control('第 1 张').click()
  await move(-160); await current(1)
  assert(await control('上一张').isDisabled())
  await control('下一张').click(); await current(2)
  await control('上一张').click(); await current(1)
  await touch('touchStart',[150,375],[240,375])
  for(let d=55;d<=125;d+=10)await touch('touchMove',[195-d,375],[195+d,375])
  await touch('touchEnd')
  await current(1)
  assert(+await stage.getAttribute('data-scale')>2)
  const left=(await img.boundingBox()).x
  await move(132); await current(1)
  assert((await img.boundingBox()).x-left>55)
  await control('还原 1×').click(); await current(1)
  assert.equal(+await stage.getAttribute('data-scale'),1)
  await move(0,183)
  await stage.waitFor({state:'detached'})
  await page.locator('.photoSeg button').nth(1).click()
  assert.equal(await page.locator('.eggs li').count(),5)
  assert.equal(await page.locator('main > :not(.photoSeg):not(.eggs)').count(),0)
  await page.screenshot({path:dir+'/'+engine+'-eggs.png',scale:'css'})
  console.log(engine,'9 张模板，8→9→9→8、首张边界、按键、捏合、平移、还原、下拉关闭、单卡 5 条通过')
}

async function check(engine){
  const b=await pw[engine].launch(engine==='chromium'?{channel:'chrome'}:{})
  try{
    const cfg=pw.devices['iPhone 15 Pro']
    const page=await b.newPage({...cfg,viewport:{width:393,height:852},locale:'zh-CN',serviceWorkers:'block'})
    page.setDefaultTimeout(12000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
    await page.goto(url)
    await page.waitForSelector('.pin')
    const touch=await touchDriver(page,engine)
    const button=id=>page.locator('[data-filter='+id+']')
    await button('game').click()
    await button('firework').click()
    for(const scene of ['garden','dense']){
      if(scene==='dense'){
        await page.locator('[aria-label=重置全园]').click()
        for(const layer of ['firework','show','rest'])await button(layer).click()
      }
      const box=await page.locator('.mapBox').boundingBox()
      const x=scene==='garden'?187:160,y=Math.round(box.y+box.height*(scene==='garden'?.51:.41))
      await page.waitForTimeout(950)
      await page.evaluate(startTrack)
      const input=(type,d)=>touch(type,[x-d,y],[x+d,y])
      await input('touchStart',30)
      for(const [from,to] of [[30,138],[138,30],[30,94],[94,46],[46,105]]){
        const n=Math.ceil(Math.abs(to-from)/4)
        for(let k=1;k<=n;k++){
          await input('touchMove',Math.round(from+(to-from)*k/n))
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())))
        }
        await page.waitForTimeout(95)
      }
      await page.waitForTimeout(110)
      await touch('touchEnd')
      await page.waitForTimeout(330)
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      const r=report(await page.evaluate(()=>window.stopTrack()))
      console.log(engine,scene,JSON.stringify(r.summary))
      fs.writeFileSync(dir+'/'+engine+'-'+scene+'.csv',r.csv)
      await page.screenshot({path:dir+'/'+engine+'-'+scene+'.png',scale:'css'})
      assert(r.summary.trusted&&r.summary.touches>=2&&r.summary.max>4&&r.summary.changes>30)
      if(!baseline){
        assert(r.summary.peak.every(x=>x<.55))
        assert(r.summary.range.every(x=>x<.55))
        assert(r.summary.released>=2)
        assert.equal(r.summary.changesAfterEnd,0)
        assert.equal(r.summary.flips,0)
        assert(Math.abs(r.summary.end-3.5)<.03)
      }
    }
    if(!baseline){
      await page.reload()
      for(const [id,tip] of [['zoo','进警局'],['tron','左侧储物柜'],['rex','提前寄存']]){
        await page.locator('[data-place='+id+']').click()
        const text=await page.locator('[data-pointers='+id+']').innerText()
        assert(text.includes(tip))
        await page.keyboard.press('Escape')
        await page.waitForSelector('dialog',{state:'detached'})
      }
      await checkPhoto(page,touch,engine)
    }
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
Promise.all(['webkit','chromium'].map(check)).catch(e=>{console.error(e);process.exitCode=1})
