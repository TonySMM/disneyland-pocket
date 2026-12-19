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
state.route.push({kind:'place',id:'zoo'},{kind:'show',id:'night'})
assert.deepEqual(parseState(JSON.stringify(state)),state)
assert.throws(()=>parseState('{"schemaVersion":2}'))
assert.throws(()=>parseState('invalid'))
const dirty = parseState(JSON.stringify({ ...state, scores: {zoo:7, unknown:4},
  redemptions:[...state.redemptions,state.redemptions[0],{placeId:'rapids',redeemedAt:new Date().toISOString()}],
  route:[...state.route,{kind:'place',id:'rapids'},null] }))
assert.deepEqual(dirty.scores,{})
assert.deepEqual(dirty.redemptions,state.redemptions)
assert.deepEqual(dirty.route,state.route)
console.log('行程通过 · 7 张可用 / 维修锁定 / 官方与海报分离 / 场次待核 / 存档往返与异常过滤')
