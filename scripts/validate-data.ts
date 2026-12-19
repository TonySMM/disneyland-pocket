import { activePlan, departure, removePlan, reorder, savePlan, stats, toggle, warnings, withStops } from '../src/planning'
import { backup, restore } from '../src/storage'
import { calendar, fold } from '../src/calendar'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { places, byId, rides, extras, overview, colors, levels } from '../src/places'
import { trip, sources, sessions, canRedeem, validPasses, lands } from '../src/trip'
import { isScore, parseState, blank, redeem } from '../src/storage'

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
assert.equal(extras.filter(p=>p.kind==='rest' && p.source?.status==='verified').length, 2)
assert.equal(extras.filter(p=>p.kind==='game' && p.source?.status==='verified').length, 3)
assert.equal(byId.get('toss')?.status, 'unverified')
assert.equal(byId.get('toss')?.source, undefined)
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
  assert.equal(ride.tips.length, 5)
  for (const tip of ride.tips) if (tip.status==='verified') assert.ok(tip.source?.url && tip.text && tip.platform)
  for (const a of ride.assets) if (a.status==='verified') {
    assert.ok(a.localPath && a.sourceUrl && existsSync('public/' + a.localPath))
    assert.equal(new URL(a.sourceUrl).protocol, 'https:')
  }
}
const brightness = levels.map(n=>[1,3,5].map(i=>parseInt(colors[n].slice(i,i+2),16)).reduce((s,c)=>s+c,0))
assert.ok(brightness.every((v,i)=>!i || v<brightness[i-1]))
console.log('目录通过 · 8 园区 / 31 体验 / 124 图位 / 2 休息 / 3 已收录互动 + 1 待核')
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
let state = blank()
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
assert.equal(removePlan(state),state)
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
