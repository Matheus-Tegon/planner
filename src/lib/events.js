// Lembrete: { id, t, day, time|null, dur, days:[0..6]|null, every:1|2, until, dates:[], ex:[], av:[minutos] }
import { add, at, daysBetween, iso, monday, weekday } from './dates.js'

const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

/** Converte o pedido feito pelo planner em um lembrete guardado no aparelho. */
export function fromRequest (q, id) {
  const [day, clock = '00:00'] = q.startTime.split('T')
  const rule = (q.recurrenceData || []).find(r => r.startsWith('RRULE'))
  const e = {
    id, t: q.summary, day, time: q.allDay ? null : clock.slice(0, 5),
    dur: q.allDay ? 0 : Math.round((new Date(q.endTime) - new Date(q.startTime)) / 6e4),
    av: (q.overrideReminders || []).map(r => r.minutes)
  }
  if (rule) {
    e.days = (rule.match(/BYDAY=([^;]+)/)?.[1] || '').split(',').map(c => CODES.indexOf(c)).filter(i => i >= 0)
    e.every = 1
    if (!e.time && !e.av.length) e.av = [-420] // sem hora: 7h do dia
    const u = rule.match(/UNTIL=(\d{4})(\d\d)(\d\d)(T)?/)
    // UNTIL com hora está em UTC (02:59 do dia seguinte no Brasil)
    if (u) { const d = `${u[1]}-${u[2]}-${u[3]}`; e.until = u[4] ? add(d, -1) : d }
  }
  return e
}

/** Dias em que o lembrete acontece, de `from` a `to`, inclusive. */
export function occurrences (e, from, to) {
  const out = new Set()
  if (e.days?.length) {
    for (let d = from > e.day ? from : e.day; d <= to && (!e.until || d <= e.until); d = add(d, 1)) {
      if (!e.days.includes(weekday(d))) continue
      if ((e.every || 1) > 1 && (daysBetween(monday(e.day), monday(d)) / 7) % e.every) continue
      out.add(d)
    }
  } else if (e.day >= from && e.day <= to) out.add(e.day)
  for (const d of e.dates || []) if (d >= from && d <= to) out.add(d)
  for (const d of e.ex || []) out.delete(d)
  return [...out].sort()
}

/** Mesmo formato que o planner já sabe ler. */
export function toPlanner (events, from, to) {
  const last = add(to, -1)
  return events.flatMap(e => occurrences(e, from, last).map(d => {
    if (!e.time) return { id: e.id, summary: e.t, start: { date: d } }
    return { id: e.id, summary: e.t, start: { dateTime: `${iso(at(d))}T${e.time}:00` } }
  }))
}
