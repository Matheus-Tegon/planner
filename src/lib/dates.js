// Datas locais como texto AAAA-MM-DD. Segunda-feira = 0.
const p2 = n => String(n).padStart(2, '0')
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const weekday = s => (parse(s).getDay() + 6) % 7
export const monday = s => add(s, -weekday(s))
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5)
export const at = (day, time = '00:00') => { const d = parse(day); const [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); return d }
export const WEEKDAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
export const hm = t => { const [h, m] = t.split(':'); return +h + 'h' + (m === '00' ? '' : m) }
