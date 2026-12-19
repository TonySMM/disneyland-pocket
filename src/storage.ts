import type { Score, UserState } from './model'
import { places, rides } from './places'
import { canRedeem, sessions, trip } from './trip'

export const key = 'disneyland:' + trip.date
export const blank = (): UserState => ({
  schemaVersion: 1, scores: {}, redemptions: [], notes: [], route: [], draft: '',
})
export const isScore = (n: unknown): n is Score => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5
const dateOk = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
export function parseState(raw: string | null) {
  const state = blank()
  if (!raw) return state
  const saved = JSON.parse(raw)
  if (saved?.schemaVersion !== 1) throw new Error('无法识别存档版本')
  for (const { id } of rides) {
    const score = saved.scores?.[id]
    if (isScore(score)) state.scores[id] = score
  }
  if (Array.isArray(saved.redemptions)) for (const r of saved.redemptions) {
    if (canRedeem(r?.placeId) && dateOk(r.redeemedAt) && !state.redemptions.some(v => v.placeId === r.placeId)) {
      state.redemptions.push({ placeId: r.placeId, redeemedAt: r.redeemedAt })
    }
  }
  if (Array.isArray(saved.notes)) for (const n of saved.notes) {
    if (n?.placeId === 'rapids' && dateOk(n.at) && typeof n.text === 'string' && n.text.trim())
      state.notes.push({ placeId: n.placeId, text: n.text, at: n.at })
  }
  if (typeof saved.draft === 'string') state.draft = saved.draft
  if (Array.isArray(saved.route)) for (const stop of saved.route) {
    const allowed = stop?.kind === 'place'
      ? places.some(p => p.id === stop.id && !['maintenance', 'seasonal_closed'].includes(p.status))
      : stop?.kind === 'show' && sessions.some(s => s.id === stop.id)
    if (allowed && !state.route.some(s => s.id === stop.id && s.kind === stop.kind))
      state.route.push({ kind: stop.kind, id: stop.id })
  }
  return state
}

export function redeem(state: UserState, id: string): UserState {
  if (!canRedeem(id)) return state
  const used = state.redemptions.some(r => r.placeId === id)
  return { ...state, redemptions: used ? state.redemptions.filter(r => r.placeId !== id)
    : [...state.redemptions, { placeId: id, redeemedAt: new Date().toISOString() }] }
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleString('zh-CN', { timeZone: trip.zone, month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false })
}
