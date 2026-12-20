import points from '../data-research/geo-points.json'
import layout from '../data-research/geo-layout.json'

// 球面局部等距圆柱投影。沿入口至城堡轴旋转，屏幕 y 轴向下；同一比例用于两轴。
const rad = Math.PI / 180
const metre = 6371008.8 * rad
const east = metre * Math.cos(31.144 * rad)
const origin = points.castle
export const pixelsPerMetre = .385
const angle = Math.atan2((layout.axis[1] - origin.lng) * east, (origin.lat - layout.axis[0]) * metre)
export const northAngle = angle / rad
const c = Math.cos(angle), s = Math.sin(angle)

export function project(lat: number, lng: number) {
  const e = (lng - origin.lng) * east, n = (lat - origin.lat) * metre
  return { x: 190 + pixelsPerMetre * (e*c + n*s), y: 246 + pixelsPerMetre * (e*s - n*c) }
}

const locations = new Map(Object.entries(points).map(([id, p]) => [id, project(p.lat, p.lng)]))
export function geoFor(id: string) {
  const p = locations.get(id)
  if (!p) throw new Error('缺少地图锚点 ' + id)
  return p
}

export function projectRing(path: number[][]): [number, number][] {
  return path.map(([lat,lng]) => {
    const {x,y} = project(lat,lng)
    return [+x.toFixed(2), +y.toFixed(2)]
  })
}
export const gatePoint = project(layout.axis[0], layout.axis[1])
