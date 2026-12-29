// Resumo dos próximos dias para o widget da Tela de Início. O cálculo fica separado para poder testar.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { add, iso } from './dates.js'
import { occurrences } from './events.js'
import { finishedEvents } from './plan.js'
import { state } from './store.js'

const DAYS = 14
const open = m => Object.values(m || {}).filter(x => x && typeof x === 'object' && x.t?.trim() && !x.d).sort((a, b) => (a.o || 0) - (b.o || 0)).map(x => x.t.trim())

export function widgetData ({ docs, events, now }) {
  const done = finishedEvents(docs)
  const habits = Object.entries(docs.cfg?.habits || {}).filter(([, h]) => h).map(([k]) => k)
  const days = Array.from({ length: DAYS }, (_, i) => {
    const day = add(iso(now), i)
    const doc = docs['d-' + day] || {}
    const today = events.filter(e => !done.has(e.id) && occurrences(e, day, day).length)
    return {
      day,
      timed: today.filter(e => e.time).sort((a, b) => a.time.localeCompare(b.time)).map(e => ({ time: e.time, min: Math.max(e.dur || 0, 15), text: e.t })),
      tasks: [...new Set([...open(doc.p3), ...today.filter(e => !e.time).map(e => e.t), ...(doc.ev?.trim() ? [doc.ev.trim()] : []), ...open(doc.t)])].slice(0, 8),
      habits: habits.length, habitsDone: habits.filter(k => doc.hb?.[k]).length
    }
  })
  return { v: 1, days }
}

const Widget = registerPlugin('PlannerWidget')
let timer = null
/** "ok", "sem-acesso" (a instalação não deixa o widget ler os dados) ou null (sem widget neste aparelho). */
export let widgetStatus = null
export async function syncWidget () {
  clearTimeout(timer); timer = null
  if (Capacitor.getPlatform() !== 'ios') return
  try { widgetStatus = (await Widget.update({ json: JSON.stringify(widgetData({ ...state, now: new Date() })) })).status } catch { widgetStatus = null }
}
export const syncWidgetSoon = () => { clearTimeout(timer); timer = setTimeout(syncWidget, 1200) }
export const flushWidget = () => { if (timer !== null) syncWidget() }
