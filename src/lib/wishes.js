// Lista de desejos: três níveis, prazo para decidir e o que cabe no dinheiro do mês. Só cálculo, para poder testar.
import { add } from './dates.js'
import { money, toDate } from './statement.js'

export const LEVELS = {
  a: ['Preciso agora', 'O que eu tinha quebrou ou acabou', 'co'],
  b: ['Preciso, mas dá para esperar', 'O que tenho ainda serve', 'fi'],
  c: ['Eu quero', 'Seria bom ter', 'en']
}
export const WAIT = 30

/**
 * items: [id, desejo] em aberto. free: quanto sobra no mês, ou null se a renda não foi preenchida.
 * O dinheiro é distribuído na ordem da lista: primeiro o que precisa agora, por último o que só quer.
 * Um "eu quero" ainda no prazo de espera não disputa esse dinheiro, nem o que já tem dinheiro sendo juntado (jar).
 */
export function planWishes (items, { free = null, today }) {
  const out = { a: [], b: [], c: [] }; const total = { a: 0, b: 0, c: 0, all: 0 }; let left = free
  for (const [id, x] of items) {
    const lv = out[x.lv] ? x.lv : 'c'
    const when = !x.by ? '' : lv === 'c' ? (x.by > today ? 'wait' : 'decide') : x.by >= today ? 'until' : 'late'
    out[lv].push({ ...x, id, lv, when })
    total[lv] += Math.round((+x.v || 0) * 100)
  }
  for (const lv of 'abc') {
    out[lv].sort((x, y) => (x.by || '9999').localeCompare(y.by || '9999') || (x.o || 0) - (y.o || 0))
    for (const x of out[lv]) {
      if (left === null || !(x.v > 0) || x.when === 'wait' || x.jar) continue
      x.fits = x.v <= left + 0.001
      if (x.fits) left -= x.v
    }
    total.all += total[lv]; total[lv] /= 100
  }
  total.all /= 100
  return { ...out, total, left }
}

/** Ao virar "eu quero", ganha 30 dias para pensar. Ao deixar de ser, perde esse prazo se ninguém mexeu nele. */
export function changeLevel (x, lv, today, last) {
  const set = { lv }
  if (lv === 'c' && !x.by) { const d = add(today, WAIT); set.by = set.auto = d > last ? last : d }
  if (lv !== 'c' && x.by && x.by === x.auto) { set.by = null; set.auto = null }
  return set
}

/** Só endereços de internet viram link. "loja.com.br/x" também vale. */
export function webLink (s) {
  s = String(s || '').trim()
  if (/\s/.test(s)) s = s.split(/\s+/).find(p => /^https?:\/\//i.test(p)) || ''
  if (/^(www\.|[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|br|net|org|shop|store|app)(\/|$))/i.test(s)) s = 'https://' + s
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : '' } catch { return '' }
}

/** A lista antiga tinha três textos livres: o que quero, preço, decidir em. */
export function fromOldRow (r, today) {
  const n = String(r?.a || '').trim(); if (!n) return null
  const by = toDate(r.c || '', { today: new Date(today + 'T12:00:00') }); const v = money(r.b)
  return { n, lv: 'c', c: 'compras', o: r.o || 0, ...(v > 0 ? { v } : {}), ...(by ? { by } : {}), ...(r.c && !by ? { why: 'Decidir em ' + r.c } : {}) }
}
