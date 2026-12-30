// Juntar dinheiro para um objetivo, com ou sem data. Só cálculo, para poder testar.
const cents = v => Math.round((+v || 0) * 100)
const index = m => +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1
export const addMonths = (m, n) => { const i = index(m) + n; return Math.floor(i / 12) + '-' + String(i % 12 + 1).padStart(2, '0') }

/** Depósitos de cada objetivo: { id: { 'AAAA-MM': valor } }. Tirar dinheiro é um depósito negativo. */
export function deposits (docs) {
  const out = {}
  for (const [id, doc] of Object.entries(docs)) {
    if (!/^f-\d{4}-\d{2}$/.test(id)) continue
    for (const t of Object.values(doc?.tx || {})) if (t?.k === 'g' && t.j) { const o = out[t.j] ||= {}; const m = id.slice(2); o[m] = (cents(o[m]) + cents(t.v)) / 100 }
  }
  return out
}

/**
 * x: { v: quanto precisa, ini: já tinha, by: data ou nada, pm: quanto por mês ou nada }. byMonth: depósitos por mês.
 * Com data: divide o que faltava no começo do mês pelos meses até lá, contando este e sem contar o da data.
 * Sem data: usa o valor por mês escolhido ou, na falta dele, a média do que a pessoa guardou nos últimos 3 meses.
 */
export function planJar (x, byMonth = {}, today) {
  const month = today.slice(0, 7); const goal = cents(x.v)
  const saved = Object.values(byMonth).reduce((n, v) => n + cents(v), 0); const now = cents(byMonth[month])
  const have = cents(x.ini) + saved; const need = Math.max(0, goal - have); const start = Math.max(0, goal - (have - now))
  const r = { have: have / 100, need: need / 100, pct: goal ? Math.min(1, Math.max(0, have / goal)) : null, now: now / 100, done: goal > 0 && !need }
  if (!goal || r.done) return { ...r, how: goal ? 'done' : 'none' }
  const round = c => Math.min(start, Math.ceil(c / 100) * 100)
  const share = c => ({ quota: c / 100, left: Math.max(0, Math.min(need, c - now)) / 100 })
  if (x.by) {
    if (x.by < today) return { ...r, how: 'late' }
    const months = Math.max(1, index(x.by.slice(0, 7)) - index(month))
    return { ...r, how: 'date', months, ...share(round(start / months)) }
  }
  if (cents(x.pm) > 0) {
    const pm = Math.min(cents(x.pm), start)
    return { ...r, how: 'plan', end: addMonths(month, Math.ceil(start / cents(x.pm)) - 1), ...share(pm) }
  }
  const used = Object.keys(byMonth).filter(m => m <= month && cents(byMonth[m]) > 0).sort()
  if (!used.length) return { ...r, how: 'none' }
  const span = Math.min(3, index(month) - index(used[0]) + 1)
  const pace = Array.from({ length: span }, (_, i) => cents(byMonth[addMonths(month, -i)])).reduce((a, b) => a + b, 0) / span
  if (pace <= 0) return { ...r, how: 'none' }
  const n = Math.ceil(need / pace)
  return n > 600 ? { ...r, how: 'none' } : { ...r, how: 'pace', pace: Math.round(pace) / 100, end: addMonths(month, n) }
}

/**
 * Ao usar o dinheiro juntado: ele já saiu do mês quando foi guardado.
 * Só o que passar disso vira gasto, e o que sobrar volta para o mês.
 */
export const settle = (spent, have) => { const d = cents(spent) - Math.max(0, cents(have)); return { extra: Math.max(0, d) / 100, back: Math.max(0, -d) / 100 } }
