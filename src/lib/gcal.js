// Link que abre o Google Agenda com o evento preenchido, na conta que já está no aparelho.
// No Android o endereço direto abre o app da Agenda. No iPhone abre o Safari: sem conta conectada, o Google
// mostraria uma página de propaganda e perderia o evento. Por isso passa antes pelo login, que segue direto se já houver conta.
// O app não sabe de quem é a conta nem recebe nada de volta: a pessoa confere e salva lá.
import { add, at, iso } from './dates.js'
import { occurrences } from './events.js'

const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const compact = s => s.replace(/[-:]/g, '')
const local = d => compact(iso(d)) + 'T' + [d.getHours(), d.getMinutes(), 0].map(n => String(n).padStart(2, '0')).join('')
const utc = d => compact(d.toISOString().slice(0, 19)) + 'Z'

export const withLogin = link => 'https://accounts.google.com/ServiceLogin?service=cl&continue=' + encodeURIComponent(link)

export function googleLink (e, { today = iso(new Date()), zone = Intl.DateTimeFormat().resolvedOptions().timeZone } = {}) {
  const weekly = !!e.days?.length
  // Uma repetição que já começou entra a partir do próximo dia, e o primeiro dia precisa ser um dos escolhidos
  const from = weekly && today > e.day ? today : e.day
  const day = weekly ? occurrences({ ...e, dates: [] }, from, add(from, 60))[0] || e.day : e.day
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.t })
  if (e.time) {
    const start = at(day, e.time)
    q.set('dates', local(start) + '/' + local(new Date(+start + (e.dur || 30) * 6e4)))
    if (zone) q.set('ctz', zone)
  } else q.set('dates', compact(day) + '/' + compact(add(day, 1)))
  if (weekly) {
    const rule = ['FREQ=WEEKLY']
    if ((e.every || 1) > 1) rule.push('INTERVAL=' + e.every, 'WKST=MO')
    rule.push('BYDAY=' + [...e.days].sort().map(i => CODES[i]).join(','))
    if (e.until) rule.push('UNTIL=' + (e.time ? utc(at(e.until, '23:59')) : compact(e.until)))
    q.set('recur', 'RRULE:' + rule.join(';'))
  }
  return 'https://calendar.google.com/calendar/render?' + q.toString().replace(/\+/g, '%20')
}
