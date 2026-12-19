import { Fragment } from 'react'
import type { Land, Score } from './model'
import { colors } from './places'

// DISNEY_DESIGN_SPEC §1.2 评分五档：分越高越深，全部落在皇家蓝色相内。
export const scoreRamp: Record<Score, { fill: string; fg: string; ring: string; ringW: number; sparkle?: boolean }> = {
  1: { fill: colors[1], fg: '#0F1B3D', ring: '#E8D6B3', ringW: 1.5 },
  2: { fill: colors[2], fg: '#0F1B3D', ring: '#FFFBF3', ringW: 1.5 },
  3: { fill: colors[3], fg: '#0F1B3D', ring: '#FFFBF3', ringW: 2 },
  4: { fill: colors[4], fg: '#FFFFFF', ring: '#D8B76E', ringW: 2 },
  5: { fill: colors[5], fg: '#FFFFFF', ring: '#C9A55A', ringW: 2.5, sparkle: true },
}
export const scoreName: Record<Score, string> = { 1: '顺路', 2: '可玩', 3: '推荐', 4: '强推', 5: '必玩' }

// §1.1 八大园区识别色
export const landTone: Record<Land, string> = {
  avenue: '#C8645A', gardens: '#7FA77C', fantasy: '#D9A0AE', toys: '#E2B54F',
  tomorrow: '#6F98C2', cove: '#4E9696', isle: '#B9784C', zoo: '#D98B4E',
}
// 标牌文字（浅底时用的加深色，保证 4.5:1）
export const landInk: Record<Land, string> = {
  avenue: '#9A3F37', gardens: '#3F6A3D', fantasy: '#8F4A5C', toys: '#7A5A10',
  tomorrow: '#2F5A86', cove: '#24605F', isle: '#7E4A27', zoo: '#94531F',
}

// 长项目名按“——”“：”“·”等断点分段，每段不拆，避免单字孤行。
export function Name({ text }: { text: string }) {
  const parts = text.split(/(?<=——|：|·| – )/)
  return <>{parts.map((part, i) => <Fragment key={i}>
    {i > 0 && <wbr/>}<span className="seg">{part}</span>
  </Fragment>)}</>
}

export const sparklePath = 'M0 -5C.6 -1.4 1.4 -.6 5 0C1.4 .6 .6 1.4 0 5C-.6 1.4 -1.4 .6 -5 0C-1.4 -.6 -.6 -1.4 0 -5Z'
