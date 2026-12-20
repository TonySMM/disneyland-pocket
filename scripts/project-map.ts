// npx tsx scripts/project-map.ts [OSM map.json]  输出所有锚点，传入原始 OSM 快照时另校验抽稀误差。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import layout from '../data-research/geo-layout.json'
import points from '../data-research/geo-points.json'
import { geoFor, northAngle, pixelsPerMetre, project, projectRing } from '../src/geo'
import { places } from '../src/places'
import { sessions } from '../src/trip'

console.log('真北顺时针偏角', northAngle.toFixed(4), '°，每米',pixelsPerMetre,'画布单位')
console.log('| ID | 项目或活动 | 纬度 | 经度 | 投影 x, y | source | 位置依据 |')
console.log('|---|---|---:|---:|---:|---|---|')
for (const p of [...places,...sessions]) {
  const {lat,lng,source,ref}=points[p.id as keyof typeof points]
  const {x,y}=geoFor(p.id)
  const evidence=ref.replace(/^(node|way)\/(\d+)/, '[$&](https://www.openstreetmap.org/$&)')
  console.log(`| \`${p.id}\` | ${p.name} | ${lat} | ${lng} | ${x.toFixed(2)}, ${y.toFixed(2)} | ${source} | ${evidence} |`)
}

if (process.argv[2]) {
  type Node = {type:'node';id:number;lat:number;lon:number}
  type Way = {type:'way';id:number;nodes:number[]}
  const raw: (Node | Way)[] = JSON.parse(readFileSync(process.argv[2],'utf8')).elements
  const nodes = new Map(raw.filter(v=>v.type==='node').map(v=>[v.id,project(v.lat,v.lon)]))
  const ways = new Map(raw.filter(v=>v.type==='way').map(v=>[v.id,v.nodes]))
  const features = [layout.park,...layout.roads,...layout.water.flat(),...layout.rapids,...layout.buildings]
  for (const land of Object.keys(layout.regions) as (keyof typeof layout.regions)[]) {
    const ids=layout.regionNodes[land]
    assert.equal(ids.length,layout.regions[land].length)
    layout.regions[land].forEach(([lat,lng],i)=>assert.deepEqual(project(lat,lng),nodes.get(ids[i])))
  }
  let maxError=0,count=0
  for (const shape of features) {
    const ids=ways.get(shape.id)
    assert.ok(ids, 'OSM 快照缺少 way/' + shape.id)
    const path=projectRing(shape.path)
    if (ids[0]===ids.at(-1)) path.push(path[0])
    for (const id of ids) {
      const p=nodes.get(id)!
      let error=Infinity
      for (let j=1;j<path.length;j++) {
        const [x,y]=path[j-1], dx=path[j][0]-x, dy=path[j][1]-y
        const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1)))
        error=Math.min(error,Math.hypot(p.x-x-t*dx,p.y-y-t*dy))
      }
      maxError=Math.max(maxError,error/pixelsPerMetre)
      count++
    }
  }
  console.log(features.length,'条 OSM 线面，',count,'个原始顶点，最大偏差',maxError.toFixed(3),'m')
  assert.ok(maxError<.4,'请检查原始快照版本与简化容差')
}
