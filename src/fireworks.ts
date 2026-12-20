import data from '../data-research/geo-fireworks.json'
import { geoFor, pixelsPerMetre, project } from './geo'
import type { FireworkSpot, Land } from './model'

// 主人截图图 1 的 4 个看烟花位置：OSM 原始节点经 geo.ts 同一投影落点（与 96 个项目 / 活动锚点同一公式）。
// 独立「烟花位」图层：不属于全园机位（仍为 0），也不写入路线存档。
export const fireworks: FireworkSpot[] = data.spots.map(s => ({
  kind: 'firework', id: s.id, n: s.n as FireworkSpot['n'], name: s.name, short: s.short, land: s.land as Land,
  status: 'verified', tip: s.tip, ref: s.ref, lat: s.lat, lng: s.lng, ...project(s.lat, s.lng),
}))
export const fireworkById = new Map(fireworks.map(f => [f.id, f]))

/** 方位：在城堡正面还是背面（地图向上 = 城堡背面），直线距离由同一投影的画布距离换算成米 */
export function bearing(f: FireworkSpot) {
  const c = geoFor('castle')
  const dx = f.x - c.x, dy = f.y - c.y
  const side = dy > 0 ? '城堡正面 · 奇想花园一侧' : '城堡背面 · 梦幻世界一侧'
  return { metres: Math.round(Math.hypot(dx, dy) / pixelsPerMetre / 5) * 5, side }
}
