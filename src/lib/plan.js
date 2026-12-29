// Decide o que avisar e quando. Só cálculo, sem tocar no iPhone, para poder testar.
import { add, at, hm, iso, monday, weekday, WEEKDAYS } from './dates.js'
import { occurrences } from './events.js'

export const LIMIT = 60 // o iOS guarda no máximo 64 avisos agendados por app
const HORIZON = 30

const live = m => Object.values(m || {}).filter(x => x && typeof x === 'object' && x.t && !x.d).sort((a, b) => (a.o || 0) - (b.o || 0)).map(x => x.t.trim())
const GOALS = ['en', 'co', 'fi', 'ma']
export const linkKey = (id, path) => (id + '|' + path).replace(/[^\w-]/g, '_')

const join = (list, max = 4) => list.length <= max ? list.join(' · ') : list.slice(0, max).join(' · ') + ` · mais ${list.length - max}`

/** Lembretes ligados a itens já feitos ou apagados. */
export function finishedEvents (docs) {
  const done = new Set()
  const links = docs.agenda?.items || {}
  const walk = (id, o, path) => {
    for (const [k, v] of Object.entries(o || {})) {
      if (!v || typeof v !== 'object') continue
      const p = path ? path + '.' + k : k
      const link = links[linkKey(id, p)]
      if (link?.id && v.d) done.add(link.id)
      if (link?.id && v.m > 0 && !v.s && +v.a >= v.m) done.add(link.id)
      walk(id, v, p)
    }
  }
  for (const [id, doc] of Object.entries(docs)) if (id !== 'agenda') walk(id, doc, '')
  return done
}

/** Tarefas de um dia, sem a rotina que se repete toda semana. */
export function dayItems (docs, events, day, done = finishedEvents(docs)) {
  const d = docs['d-' + day] || {}
  const timed = events.filter(e => !e.days?.length && !done.has(e.id) && occurrences(e, day, day).length)
    .sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(e => (e.time ? hm(e.time) + ' ' : '') + e.t)
  const all = [...live(d.p3), ...timed, ...(d.ev?.trim() ? [d.ev.trim()] : []), ...live(d.t)]
  return [...new Set(all)]
}

function weekItems (docs, day) {
  const w = docs['w-' + monday(day)] || {}
  return [...GOALS.flatMap(g => live(w.g?.[g])), ...live(w.t), ...Object.values(docs.kan?.i || {}).filter(x => x && !x.d && (x.c === 's' || x.c === 'f') && x.t).map(x => x.t.trim())]
}

const whenText = (min, day, time, fire) => {
  const gap = Math.round((at(day) - at(iso(fire))) / 864e5)
  const when = gap === 0 ? 'Hoje' : gap === 1 ? 'Amanhã' : WEEKDAYS[weekday(day)].replace(/^./, c => c.toUpperCase())
  if (!time) return `${when}, sem hora marcada`
  if (min === 0) return 'Agora'
  return min < 60 ? `Em ${min} minutos, às ${hm(time)}` : `${when}, às ${hm(time)}`
}

/** Lista de avisos futuros em ordem de horário, já dentro do limite do iOS. */
export function planNotifications ({ docs, events, prefs, now }) {
  const out = []
  const today = iso(now)
  const end = add(today, HORIZON)
  const done = finishedEvents(docs)

  for (const e of events) {
    if (done.has(e.id)) continue
    for (const day of occurrences(e, today, end)) {
      for (const min of new Set(e.av || [])) {
        const base = at(day, e.time || '00:00')
        const fire = new Date(base.getFullYear(), base.getMonth(), base.getDate(), base.getHours(), base.getMinutes() - min)
        // Compromisso único: se um resumo já fala dele na mesma hora, não repete.
        const near = t => t && Math.abs(at(iso(fire), t) - fire) <= 36e5
        if (!e.days?.length && (min >= 60 || min < 0)) {
          if (iso(fire) === day && near(prefs.morning)) continue
          if (iso(fire) === add(day, -1) && near(prefs.evening)) continue
        }
        out.push({ at: fire, title: e.t, body: whenText(min, day, e.time, fire), url: '#dia', day })
      }
    }
  }

  for (let day = today; day < end; day = add(day, 1)) {
    const wd = weekday(day)
    if (prefs.morning) {
      const items = dayItems(docs, events, day, done)
      const week = wd === 0 || wd >= 3 ? weekItems(docs, day) : []
      if (items.length || week.length) {
        const parts = []
        if (items.length) parts.push(join(items))
        if (week.length) parts.push((wd === 0 ? 'Nesta semana: ' : 'Falta nesta semana: ') + join(week, 3))
        out.push({ at: at(day, prefs.morning), title: items.length ? `Hoje: ${items.length} ${items.length > 1 ? 'tarefas' : 'tarefa'}` : wd === 0 ? 'Sua semana' : 'Ainda dá tempo', body: parts.join('\n'), url: items.length ? '#dia' : '#tarefas', day })
      }
    }
    if (prefs.evening) {
      const next = add(day, 1)
      const items = dayItems(docs, events, next, done)
      if (items.length) out.push({ at: at(day, prefs.evening), title: 'Amanhã você tem', body: join(items), url: '#dia', day: next })
    }
  }

  const future = out.filter(n => n.at > now).sort((a, b) => a.at - b.at)
  let list = future
  if (future.length > LIMIT) {
    list = future.slice(0, LIMIT - 1)
    const last = list[list.length - 1]
    list.push({ at: new Date(+last.at + 6e4), title: 'Abra o Planner', body: 'Seus avisos agendados acabaram. Abrir o app agenda os próximos dias.', url: '#dia', day: last.day })
  }
  return list.map((n, i) => ({ id: i + 1, ...n }))
}
