import points from '../data-research/geo-points.json'
import layout from '../data-research/geo-layout.json'
import { gatePoint, geoFor, pixelsPerMetre, project } from '../src/geo'
import { addPlinko, allowed, activePlan, departure, needsPlinko, removePlan, reorder, savePlan, stats, toggle, warnings, withStops } from '../src/planning'
import { backup, restore } from '../src/storage'
import { calendar, fold } from '../src/calendar'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import sharp from 'sharp'
import research from '../data-research/remaining-22.json'
import report from '../data-research/photo-cache-report.json'
import { checkIds, checklist } from '../src/checklist'
import { places, byId, rides, extras, overview, colors, levels, coreIds, retiredIds } from '../src/places'
import { scoreRamp } from '../src/theme'
import { trip, sources, sessions, canRedeem, validPasses, lands, showById } from '../src/trip'
import { eggs, pointers, shotIds } from '../src/pointers'
import { poses } from '../src/poseData'
import { bearing, fireworks } from '../src/fireworks'
import { key, isScore, parseState, redeem } from '../src/storage'

assert.equal(trip.date, '2026-12-23')
assert.equal(new Date(trip.date).getUTCDay(), 3)
assert.equal(trip.zone, 'Asia/Shanghai')
assert.equal(Object.keys(lands).length, 8)
assert.equal(new Set(places.map(p => p.land)).size, 8)
assert.equal(byId.size, places.length)
assert.equal(rides.length, 31)
assert.equal(new Set(rides.map(r=>r.name)).size, 31)
assert.equal(rides.filter(p=>p.scoreSource===sources.ranking).length, 18)
assert.ok(rides.every(p=>p.scoreSource?.status==='verified' && p.scoreBasis))
const rests=extras.filter(p=>p.kind==='rest')
assert.ok(rests.length>=4 && rests.every(p=>p.source?.status==='verified' && p.access && p.note))
assert.ok(rests.some(p=>p.access==='anytime') && rests.some(p=>p.access==='showtime'))
assert.match(byId.get('marvel-rest')!.note!,/09:30–20:45/)
assert.equal(extras.filter(p=>p.kind==='game' && p.source?.status==='verified').length, 5)
assert.equal(byId.get('toss')?.name, '史迪奇星球投投乐')
assert.match(byId.get('toss')!.note!,/原名在营/)
assert.match(byId.get('rocket')!.note!,/疑似更名待现场核实/)
// 全园机位暂时清空（等主人提供机位与样例图）：旧 9 个预填机位全部下线，筛选胶囊保留为空入口
assert.equal(extras.filter(p=>p.kind==='photo').length, 0)
assert.equal(retiredIds.size, 9)
for (const id of retiredIds) assert.ok(!byId.has(id) && !existsSync('public/photos/'+id), id)
for (const p of places) {
  assert.ok(p.land in lands && p.x>=0 && p.y>=0 && p.x<=400 && p.y<=540, p.id)
  if (p.kind==='game') assert.ok(p.prize)
}
for (const source of Object.values(sources)) assert.equal(new URL(source.url).protocol, 'https:')
const assets = rides.flatMap(p=>p.assets)
assert.equal(new Set(assets.map(a=>a.id)).size, 124)
for (const ride of rides) {
  assert.ok(isScore(ride.defaultScore))
  assert.equal(ride.assets.length, 4)
  assert.deepEqual(ride.assets.map(a=>a.role), ['subject','sample','sample','sample'])
  assert.ok(!('tips' in ride),ride.id+' 旧现场攻略应已清空')
  for (const a of ride.assets) if (a.status==='verified') {
    assert.ok(a.localPath && a.sourceUrl && existsSync('public/' + a.localPath))
    assert.equal(new URL(a.sourceUrl).protocol, 'https:')
  }
}
// 核心 9 项：33VIP 8 项 + 热力追踪，全部 1 本体 + 3 样例离线真图，攻略按核实等级诚实标注
const core9=rides.filter(r=>coreIds.has(r.id))
assert.deepEqual(core9.map(r=>r.id).sort(),[...trip.passes.map(p=>p.placeId),'zoo'].sort())
for (const p of core9) {
  assert.equal(p.assets.filter(a=>a.status==='verified').length,4,p.id)
  for (const a of p.assets) {
    const record=report.images.find(v=>v.localPath===a.localPath)
    assert.ok(record && record.sourceUrl===a.sourceUrl && record.placeId===p.id && a.credit && a.license && a.sourcePage,p.id)
    if (a.role==='sample') assert.ok(a.composition)
  }
}
for (const e of extras) for (const a of e.assets ?? []) {
  assert.equal(a.status,'verified')
  assert.ok(report.images.some(v=>v.localPath===a.localPath && v.sourceUrl===a.sourceUrl),e.id)
}
console.log('核心通过 ·',core9.length,'项 × 4 图 / 设施配图',extras.filter(e=>e.assets?.length).length,'处')
const remaining=rides.filter(r=>r.id!=='zoo' && !trip.passes.some(pass=>pass.placeId===r.id))
assert.equal(research.places.length,22)
assert.deepEqual(new Set(research.places.map(p=>p.id)),new Set(remaining.map(p=>p.id)))
for (const p of remaining) {
  const r=research.places.find(r=>r.id===p.id)!
  assert.deepEqual([p.name,p.land,p.height,p.defaultScore,p.scoreSource.url],[r.name,r.land,r.height,r.defaultScore,r.scoreSource])
  assert.match(p.setting!,/^室[内外]/)
  assert.equal(p.assets[0].status,'verified')
  assert.equal(r.assets.length,4)
  for (const [i,a] of p.assets.entries()) {
    assert.equal(r.assets[i].role,i?'sample'+i:'subject')
    // remaining-22 的空位由 gap-fill-22 补齐：原为 pending 的图位现在必须是 verified
    assert.equal(a.status,'verified',p.id+i)
    const record=report.images.find(v=>v.localPath===a.localPath)
    assert.ok(record && a.sourcePage && a.credit && a.license)
    assert.equal(record.sourceUrl,a.sourceUrl)
    assert.equal(record.sourcePage,a.sourcePage)
    assert.equal(record.author,a.credit)
    assert.equal(record.license,a.license)
    assert.equal(record.placeId,p.id)
    assert.equal(record.role,r.assets[i].role)
    assert.equal(record.httpStatus,200)
    assert.match(record.contentType,/^image\//)
    if(i) assert.ok(a.composition && (a.license.startsWith('©') || a.licenseUrl),p.id+i)
  }
}
assert.equal(new Set(report.images.map(a=>a.localPath)).size,report.images.length)
// 124 / 124：31 个体验 × 4 图全部有离线文件，且各自独立（无重复图位）
const allRide=rides.flatMap(r=>r.assets)
assert.equal(allRide.filter(a=>a.status==='verified' && a.localPath && existsSync('public'+a.localPath)).length,124)
assert.equal(new Set(allRide.map(a=>a.localPath)).size,124)
assert.equal(new Set(allRide.map(a=>a.sourceUrl)).size,124)
assert.equal(allRide.filter(a=>a.promo).length,18)
for (const a of allRide) if (a.license?.includes('ND')) assert.ok(!report.images.find(v=>v.localPath===a.localPath)?.rotate)
// 拍法样例空占位槽已整块删除（阶段 11）：数据上不再携带，也不影响存档
for (const r of rides) assert.ok(!('poseSamples' in r),r.id)
console.log('满配通过 · 124 / 124 图位离线可用 · 官方宣传图',allRide.filter(a=>a.promo).length,'张 · CC BY-ND',allRide.filter(a=>a.license?.includes('ND')).length,'张未旋转裁切')
assert.equal(report.totalBytes,report.images.reduce((sum,a)=>sum+a.bytes,0))
for (const a of report.images) {
  assert.match(a.localPath,/^\/photos\/[a-z0-9-]+\/(subject|sample[1-3])\.jpg$/)
  const file='public'+a.localPath
  assert.equal(statSync(file).size,a.bytes)
  const image=sharp(file,{failOn:'error'})
  const info=await image.metadata()
  assert.deepEqual([info.format,info.width,info.height],['jpeg',a.width,a.height])
  assert.ok(a.width<=960 && a.height<=1280)
  await image.raw().toBuffer()
}
// 无孤儿文件、无死链：public/photos 下每张 JPEG 都在报告（= SW 预缓存清单）里，页面引用的每张图都有离线文件
const onDisk=readdirSync('public/photos',{withFileTypes:true}).filter(d=>d.isDirectory())
  .flatMap(d=>readdirSync('public/photos/'+d.name).map(f=>'/photos/'+d.name+'/'+f))
assert.deepEqual(onDisk.sort(),report.images.map(a=>a.localPath).sort())
for (const a of places.flatMap(p=>p.assets ?? [])) if (a.localPath) assert.ok(report.images.some(v=>v.localPath===a.localPath),a.id)
assert.equal(allRide.filter(a=>report.images.some(v=>v.localPath===a.localPath)).length,124)
console.log('图片通过 ·',report.images.length,'张 JPEG /',report.totalBytes,'字节，已检查来源、尺寸及完整解码')
// 拍照姿势模板：9 张裁切图与 poseData 一一对应、尺寸合理、完整解码，上下首尾各 4 行都不是状态栏 / 深灰 / 黑边
assert.deepEqual(readdirSync('public/poses').sort(),poses.map(p=>p.id+'.jpg'))
let poseBytes=0
for (const p of poses) {
  const file='public/poses/'+p.id+'.jpg', image=sharp(file,{failOn:'error'}), info=await image.metadata()
  assert.deepEqual([info.format,info.width,info.height],['jpeg',p.w,p.h],p.id)
  assert.ok(Math.max(p.w,p.h)<=1280 && Math.min(p.w,p.h)>=600,p.id)
  assert.equal(p.src,'poses/'+p.id+'.jpg')
  const {data}=await image.removeAlpha().raw().toBuffer({resolveWithObject:true})
  const border=(y:number)=>{const row:number[][]=[];for(let x=0;x<p.w;x+=2){const k=(y*p.w+x)*3;row.push([data[k],data[k+1],data[k+2]])}
    const med=[0,1,2].map(c=>row.map(v=>v[c]).sort((a,b)=>a-b)[row.length>>1])
    if(Math.max(...med)>150||Math.max(...med)-Math.min(...med)>22)return false
    return row.filter(v=>Math.abs(v[0]-med[0])+Math.abs(v[1]-med[1])+Math.abs(v[2]-med[2])<36).length/row.length>=.8}
  for (const y of [0,1,2,3,p.h-4,p.h-3,p.h-2,p.h-1]) assert.ok(!border(y),p.id+' 第 '+y+' 行疑似残留黑边')
  poseBytes+=statSync(file).size
}
assert.ok(poseBytes>1e6 && poseBytes<4e6,'姿势图总体积 '+poseBytes)
console.log('姿势模板通过 · 9 张 /',(poseBytes/1048576).toFixed(2),'MB / 首尾无黑边 / 完整解码')
const brightness = levels.map(n=>[1,3,5].map(i=>parseInt(colors[n].slice(i,i+2),16)).reduce((s,c)=>s+c,0))
assert.ok(brightness.every((v,i)=>!i || v<brightness[i-1]))
assert.ok(levels.every(n=>scoreRamp[n].fill===colors[n]))
console.log('目录通过 · 8 园区 / 31 体验 / 124 图位 /',rests.length,'休息 / 5 互动 / 0 机位（待主人提供）')
assert.deepEqual(trip.passes.map(p=>p.placeId), ['soaring','rapids','tron','mine','pirates','pooh','peter','buzz'])
assert.equal(validPasses.length, 7)
assert.ok(trip.passes.every(p=>overview.has(p.placeId) && byId.get(p.placeId)?.kind==='ride'))
assert.ok(!canRedeem('zoo') && !canRedeem('rapids'))
assert.equal(byId.get('rapids')?.status,'maintenance')
for (const id of ['peter','pirates']) {
  assert.equal(rides.find(r=>r.id===id)?.height,81)
  assert.equal(trip.passes.find(p=>p.placeId===id)?.posterHeight,'不限身高')
}
assert.ok(sessions.length>=7 && new Set(sessions.map(s=>s.id)).size===sessions.length)
for (const s of sessions) {
  assert.ok(s.leadMinutes>0 && s.date===trip.date)
  if (s.status==='pending') assert.equal(s.at,null)
  else if (s.status==='verified') assert.match(s.at ?? '',/^([01]\d|2[0-3]):[0-5]\d$/)
}
assert.equal(key, 'disneyland:2026-12-23')
assert.equal(trip.hours.open+'–'+trip.hours.close,'08:30–21:30')
const fresh = parseState(null)
assert.equal(fresh.activeId,'official-19')
assert.equal(activePlan(fresh).name,'官方行程 · 含对对乐 (20 项)')
assert.deepEqual(activePlan(fresh).stops.map(s=>s.kind+':'+s.id), [
  'place:zoo','place:pooh','place:honey','place:mine','show:frozen','place:woody','place:rex',
  'place:slinky','place:hamm','place:plinko','place:tron','place:buzz','show:mickey-book','show:linabell',
  'place:ropes','place:soaring','show:stunt','place:pirates','place:grotto','place:carousel'])
assert.ok(activePlan(fresh).stops.every(allowed))
assert.equal(stats(fresh).passes,6)
assert.equal(activePlan(fresh).stops.filter(s=>s.kind==='place' && byId.get(s.id)?.kind==='ride').length,14)
assert.ok(!activePlan(fresh).stops.some(s=>s.id==='peter'))
assert.equal(sessions.find(s=>s.id==='linabell')?.land,'isle')
assert.match(sessions.find(s=>s.id==='mickey-book')!.venue,/华特迪士尼大剧院/)
assert.equal(sessions.length,54)
assert.equal(new Set(sessions.map(s=>s.name)).size,sessions.length)
for(const s of sessions) {
  assert.ok(!byId.has(s.id) && s.land in lands && s.venue && s.x>0 && s.x<400 && s.y>0 && s.y<540,s.id)
  assert.equal(s.at,null)
}
assert.ok(byId.get('dumbo')!.x<byId.get('castle')!.x && byId.get('castle')!.x<byId.get('carousel')!.x)

// 现场要点：旧攻略全部清空，只留主人 8 张截图归纳 + 旧攻略里已核实的非排队选座提醒（储物 / 单人 / 避坑），每条一句话
const tags=new Set(['选道','座位','近道','储物','单人','避坑','出片'])
assert.deepEqual(shotIds.sort(),['carousel','grotto','honey','maze','mickey-book','mine','peter','pirates','rex','soaring','stunt','tron','woody','zoo'])
for (const [id,list] of Object.entries(pointers)) {
  assert.ok(byId.get(id)?.kind==='ride' || sessions.some(s=>s.id===id),id)
  assert.ok(list.length>=1 && list.length<=5,id)
  assert.equal(new Set(list.map(t=>t.tag)).size,list.length,id+' 同一标签只写一遍')
  for (const t of list) {
    const plain=t.text.replaceAll('**','')
    assert.ok(tags.has(t.tag) && plain.trim() && plain.length<=44,id+t.tag+plain.length)
    assert.equal(t.text.split('**').length%2,1,id+' 加粗标记成对')
    assert.ok(!/待核|暂无可靠来源|部分核实|20:30/.test(plain),id)
  }
}
for (const id of ['zoo','soaring','pirates','tron','mine','rex','grotto','peter','honey','woody','mickey-book','stunt']) {
  const list=pointers[id]
  assert.ok(list.some(t=>t.from==='shot' && (t.tag==='选道' || t.tag==='座位' || t.tag==='储物')),id)
}
assert.ok(pointers.zoo.some(t=>t.tag==='近道' && t.text.includes('7–8')))
assert.ok(pointers.pirates.some(t=>t.text.includes('右支')) && pointers.soaring.some(t=>t.text.includes('最左侧')))
assert.equal(pointers.tron.filter(t=>t.tag==='储物').length,1)
for (const id of ['dumbo','buzz','pooh','castle']) assert.ok(!pointers[id],id+' 无截图覆盖，详情页不显示要点卡')
assert.equal(eggs.length,5)
assert.ok(eggs.every(([k,v])=>k && v.replaceAll('**','').length<=40))
console.log('要点通过 · 截图覆盖',shotIds.length,'项 / 共',Object.values(pointers).flat().length,'条（保留旧攻略实用提醒',
  Object.values(pointers).flat().filter(t=>t.from==='kept').length,'条）/ 隐藏彩蛋',eggs.length,'条')

// 烟花位：图 1 的 4 个位置，OSM 原始节点经同一投影落点；独立图层，全园机位仍为 0、也不进入路线存档
assert.equal(fireworks.length,4)
assert.deepEqual(fireworks.map(f=>f.n),[1,2,3,4])
assert.equal(extras.filter(p=>p.kind==='photo').length,0)
for (const f of fireworks) {
  assert.ok(!byId.has(f.id) && !showById.has(f.id) && !(f.id in points),f.id)
  assert.deepEqual({x:f.x,y:f.y},project(f.lat,f.lng),f.id)
  assert.ok(f.x>0 && f.x<400 && f.y>0 && f.y<540 && f.tip && f.name,f.id)
  assert.match(f.ref,/(node|way)\/\d+/)
  assert.ok(f.tip.length<=26,f.id)
}
const fw=(n:number)=>fireworks[n-1], castle=geoFor('castle'), m=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y)/pixelsPerMetre
assert.ok(fw(1).x<fw(2).x && fw(1).y>castle.y && fw(2).y>castle.y,'花园桥左右')
assert.ok(m(fw(2),geoFor('carousel'))<m(fw(1),geoFor('carousel')) && m(fw(2),geoFor('carousel'))<60,'桥右侧近旋转木马')
assert.ok(Math.abs(fw(3).x-castle.x)<1 && fw(3).y>castle.y && m(fw(3),castle)<100,'城堡正对面中轴')
assert.ok(Math.abs(fw(4).x-castle.x)<1 && fw(4).y<196-13 && m(fw(4),castle)<200,'城堡北面：中轴线上、塔尖插画之外')
assert.deepEqual(fireworks.map(f=>bearing(f).side.slice(0,4)),['城堡正面','城堡正面','城堡正面','城堡背面'])
console.log('烟花位通过 · 4 处 OSM 锚点 / 同一投影 / 与全园机位 (0) 分离 ·',fireworks.map(f=>f.short+' '+bearing(f).metres+' m').join(' / '))
assert.equal(byId.get('hamm')!.kind,'game')

// 用原始地理锚点验证方向与比例，屏幕上的标签避让不参与计算。
assert.deepEqual(Object.keys(layout.regions).sort(), Object.keys(lands).sort())
assert.equal(layout.park.id,494725605)
assert.ok(layout.water.every(w=>w.length && w.every(r=>r.path.length>=3)))
assert.ok([403969018,494346594,490511410,754485726].every(id=>layout.roads.some(w=>w.id===id)))
assert.deepEqual(Object.keys(points).sort(),[...places,...sessions].map(p=>p.id).sort())
for (const p of [...places,...sessions]) {
  const g=points[p.id as keyof typeof points]
  assert.ok(['osm','official-cross-ref','estimated'].includes(g.source) && g.ref)
  assert.deepEqual({x:p.x,y:p.y},project(g.lat,g.lng),p.id)
}
const metres = (a:string,b:string) => Math.hypot(geoFor(a).x-geoFor(b).x,geoFor(a).y-geoFor(b).y)/pixelsPerMetre
assert.ok(Math.abs(gatePoint.x-geoFor('castle').x)<.001 && gatePoint.y>geoFor('castle').y)
assert.ok(metres('pooh','honey')>29 && metres('pooh','honey')<31)
assert.ok(geoFor('honey').y>geoFor('pooh').y && geoFor('mine').y>geoFor('zoo').y)
assert.ok(geoFor('rex').y<geoFor('hamm').y && geoFor('woody').x>geoFor('hamm').x && metres('slinky','hamm')<35)
assert.ok(geoFor('linabell').x>geoFor('carousel').x && geoFor('mickey-book').x<gatePoint.x)
assert.ok(geoFor('tron').y<geoFor('buzz').y && geoFor('pirates').y<geoFor('stunt').y)
assert.ok(geoFor('rapids').x<geoFor('ropes').x && geoFor('ropes').x<geoFor('soaring').x)
for (const k of ['hamm','plinko','rocket','chip','toss'] as const) assert.equal(points[k].source,'estimated')
assert.deepEqual(restore(backup(fresh)),fresh)
const removed = removePlan(fresh)
assert.deepEqual(parseState(JSON.stringify(removed)),removed)
assert.deepEqual(restore(backup(removed)),removed)
assert.equal(removePlan(removed),removed)
assert.deepEqual(restore(backup(withStops(fresh,[]))),withStops(fresh,[]))
// 派对恐龙对对乐：全新用户默认 20 站；旧存档里改过的路线不覆盖，只在路线页一键顺路追加到钓钓乐后面
assert.equal(activePlan(fresh).stops.length,20)
assert.ok(!needsPlinko(fresh) && addPlinko(fresh)===fresh)
assert.match(byId.get('plinko')!.note!,/约 35 元\/次（参考抖音实拍，以现场标价为准）/)
const stage9=parseState(readFileSync('scripts/fixtures/stage9-save.json','utf8'))
assert.equal(activePlan(stage9).stops.length,18)
assert.equal(activePlan(stage9).name,'官方 19 项行程')
assert.ok(needsPlinko(stage9))
const plus=addPlinko(stage9), at=activePlan(plus).stops.findIndex(s=>s.id==='hamm')
assert.deepEqual(activePlan(plus).stops[at+1],{kind:'place',id:'plinko'})
assert.deepEqual(activePlan(plus).stops.filter(s=>s.id!=='plinko'),activePlan(stage9).stops)
assert.deepEqual({...plus,plans:stage9.plans},stage9)
assert.ok(!needsPlinko(plus) && addPlinko(plus)===plus)
assert.deepEqual(parseState(JSON.stringify(plus)),plus)
assert.deepEqual(restore(backup(plus)),plus)
assert.ok(!needsPlinko({...stage9,activeId:'default'}))
console.log('官方行程通过 · 20 站含对对乐 / 6 张快通 / 54 项活动 / 阶段 9 旧存档 18 站原样保留、一键顺路追加对对乐')
let state = parseState(JSON.stringify({schemaVersion:1,route:[]}))
for (const {placeId} of trip.passes) state = redeem(state,placeId)
assert.equal(state.redemptions.length,7)
assert.equal(redeem(state,'rapids'),state)
assert.equal(redeem(state,'zoo'),state)
assert.equal(redeem(state,'mine').redemptions.length,6)
state.scores.zoo = 5
state.notes.push({placeId:'rapids',at:new Date().toISOString(),text:'测试记录'})
activePlan(state).stops.push({kind:'place',id:'zoo'},{kind:'show',id:'night'})
assert.deepEqual(parseState(JSON.stringify(state)),state)
assert.throws(()=>parseState('{"schemaVersion":2}'))
assert.throws(()=>parseState('invalid'))
const dirty = parseState(JSON.stringify({ ...state, scores: {zoo:7, unknown:4},
  redemptions:[...state.redemptions,state.redemptions[0],{placeId:'rapids',redeemedAt:new Date().toISOString()}],
  plans:[{...activePlan(state),stops:[...activePlan(state).stops,{kind:'place',id:'rapids'},null]}] }))
assert.deepEqual(dirty.scores,{})
assert.deepEqual(dirty.redemptions,state.redemptions)
assert.deepEqual(activePlan(dirty).stops,activePlan(state).stops)
const legacy=parseState(JSON.stringify({...state,schemaVersion:1,route:activePlan(state).stops}))
assert.deepEqual(legacy,state)
// 旧存档 / 旧备份里引用了已下线机位：安全忽略这些站点，评分、核销、备注、其他站点与方案全部原样保留
const oldSave = {...state, checked:['identity'], draft:'待联系', plans:[activePlan(state),
  {id:'personal',name:'官方 19 项行程',stops:[{kind:'show' as const,id:'frozen'}]}],
  shows:Object.fromEntries(Object.entries(state.shows).slice(0,10))}
oldSave.shows.frozen = {at:'14:25',watch:true,lead:32}
const migrated = parseState(JSON.stringify(oldSave))
assert.deepEqual(migrated.plans.slice(0,2),oldSave.plans)
assert.equal(migrated.plans[2].id,'official-19')
assert.deepEqual({...migrated,plans:oldSave.plans,shows:Object.fromEntries(Object.entries(migrated.shows).slice(0,10))},oldSave)
assert.deepEqual(restore(backup(oldSave)),migrated)
assert.deepEqual(parseState(JSON.stringify(migrated)),migrated)
const withRetired={...state,plans:[{...activePlan(state),stops:[{kind:'place',id:'castle-photo'},...activePlan(state).stops,{kind:'place',id:'town-photo'}]}]}
assert.deepEqual(parseState(JSON.stringify(withRetired)),state)
assert.deepEqual(parseState(JSON.stringify({...withRetired,schemaVersion:1,route:withRetired.plans[0].stops})),state)
assert.deepEqual(restore(backup(withRetired as typeof state)),state)
console.log('行程通过 · 7 张可用 / 维修锁定 / 身高分离 / 存档迁移与异常过滤')
let multi=savePlan(state,'雨天备选',true)
assert.equal(activePlan(multi).stops.length,0)
assert.throws(()=>savePlan(multi,'我的路线',false))
assert.throws(()=>savePlan(multi,' ',true))
multi=savePlan(multi,'午后出发',false)
assert.equal(activePlan(multi).name,'午后出发')
assert.equal(toggle(multi,{kind:'place',id:'rapids'}),multi)
for (const id of ['zoo','soaring','pirates','tron']) multi=toggle(multi,{kind:'place',id})
const current=activePlan(multi).stops
assert.equal(activePlan(toggle(multi,current[0])).stops.length,3)
assert.equal(stats(multi).passes,0)
assert.deepEqual(stats({...multi,redemptions:[]}),{count:4,passes:3,crossings:3,min:30,max:60})
assert.deepEqual(reorder(current,true).map(s=>s.id),['tron','zoo','pirates','soaring'])
assert.deepEqual(reorder(current,false).map(s=>s.id),['soaring','pirates','zoo','tron'])
const anchored=[...current.slice(0,2),{kind:'show' as const,id:'snow'},...current.slice(2)]
assert.equal(reorder(anchored,true)[2].id,'snow')
assert.deepEqual(removePlan(multi),state)
assert.deepEqual(removePlan(state).plans,[state.plans[1]])
assert.deepEqual(parseState(JSON.stringify(multi)),multi)
console.log('路线通过 · 新建 / 重命名 / 移除 / 双向重排 / 统计 / 多方案恢复')
assert.equal(calendar(multi),'')
multi.shows.night={at:'20:00',watch:true,lead:45}
multi.shows.snow.watch=true
assert.equal(departure('20:00',45),'19:15')
assert.equal(departure('00:05',15),'前一天 23:50')
assert.equal(warnings(multi).length,0)
const ics=calendar(multi,new Date('2026-12-19T09:00:00Z'))
assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && ics.endsWith('END:VCALENDAR\r\n'))
assert.ok(!ics.replaceAll('\r\n','').match(/[\r\n]/))
assert.equal(ics.match(/BEGIN:VEVENT/g)?.length,1)
assert.ok(ics.includes('DTSTAMP:20261219T090000Z'))
assert.ok(ics.includes('BEGIN:VTIMEZONE\r\nTZID:Asia/Shanghai'))
assert.ok(ics.includes('DTSTART;TZID=Asia/Shanghai:20261223T200000'))
assert.ok(ics.includes('BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT45M'))
assert.equal(fold('雪❄️'.repeat(100)).replaceAll('\r\n ',''),'雪❄️'.repeat(100))
assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
multi.shows.snow.at='19:30'
assert.ok(warnings(multi)[0].includes('重叠'))
assert.equal(calendar(multi).match(/BEGIN:VALARM/g)?.length,2)
multi.shows.snow.at='19:05'
assert.ok(warnings(multi)[0].includes('较紧'))
multi.shows.snow.at='16:00'
assert.deepEqual(warnings(multi),[])
const reverse=withStops(multi,[{kind:'show',id:'night'},{kind:'show',id:'snow'}])
assert.ok(warnings(reverse)[0].includes('相反'))
assert.ok(warnings({...reverse,shows:{...reverse.shows,snow:{at:'19:40',lead:10,watch:false}}})[0].includes('相反'))
console.log('活动通过 · 上海时间 / 前日出发 / 占位冲突 / 临近与逆序 / RFC 5545 折行与闹钟')
multi.draft='备份测试'
assert.deepEqual(restore(backup(multi)),multi)
for(const raw of ['{','null','{}','[]',backup(multi).replace('2026-12-23','2026-12-24'),
  backup(multi).replace('20:00','24:00'),backup(multi).replace('"lead": 45','"lead": -5'),
  backup(multi).replace('"placeId": "soaring"','"placeId": "rapids"'),
  backup(multi).replace('"zoo": 5','"zoo": 10'),
  backup(multi).replace('"id": "tron"','"id": "rapids"'),
  backup(multi).replace('"name": "午后出发"','"name": "我的路线"')]) assert.throws(()=>restore(raw))
console.log('备份通过 · 完整导出导入 / 损坏 JSON、错误日期、异常评分、失效快通、无效方案拦截')
assert.equal(checkIds.size,15)
assert.equal(checkIds.size,checklist.reduce((sum,c)=>sum+c.items.length,0))
const checked={...multi,checked:[...checkIds]}
assert.deepEqual(restore(backup(checked)),checked)
const previous=JSON.parse(backup(multi))
delete previous.state.checked
assert.deepEqual(restore(JSON.stringify(previous)),multi)
assert.deepEqual(parseState(JSON.stringify({...multi,checked:['identity','identity','missing',1]})).checked,['identity'])
for (const value of [['identity','identity'],['missing'],null,{},'identity']) {
  previous.state.checked=value
  assert.throws(()=>restore(JSON.stringify(previous)))
}
console.log('随身清单通过 · 15 项 / 刷新与备份恢复 / 旧存档兼容 / 无效项拦截')
