// Junta um arquivo de atualização aos dados do app, sem duplicar. Só cálculo, para poder testar.
//
// { "app": "planner-2027-update", "add": { docs }, "set": { docs }, "events": [] }
//   add: entra só o que ainda não existe. O que já está no app, ou foi apagado nele, fica como está.
//   set: troca o valor atual. Para corrigir uma informação, como a renda.
export const UPDATE = 'planner-2027-update'
const isObject = o => o && typeof o === 'object' && !Array.isArray(o)
const clone = o => JSON.parse(JSON.stringify(o))
const cents = v => Math.round(v * 100)
const sameSpend = t => [t.k, cents(t.v), t.dt].join('|')

export function parseUpdate (text) {
  let u
  try { u = JSON.parse(text) } catch { return null }
  if (u?.app !== UPDATE) return null
  const { add = {}, set = {}, events = [] } = u
  if (!isObject(add) || !isObject(set) || !Array.isArray(events)) return null
  return { add, set, events }
}

/** Devolve { docs, events, summary } já combinados, sem mexer nos originais. */
export function combine (docs, events, update) {
  const out = clone(docs)
  const s = { spends: 0, total: 0, others: 0, changed: 0, kept: 0 }

  const addInto = (target, source) => {
    for (const [k, v] of Object.entries(source)) {
      if (!Object.hasOwn(target, k)) {
        target[k] = isObject(v) ? {} : v
        if (!isObject(v)) { s.others++; continue }
        if (Object.values(v).some(x => !isObject(x))) { target[k] = clone(v); s.others++; continue }
      } else if (!isObject(target[k]) || !isObject(v)) { s.kept++; continue } // já existe, ou foi apagado (null)
      else if (Object.values(target[k]).some(x => x !== null && !isObject(x))) { s.kept++; continue } // item já existe: vale o do app
      addInto(target[k], v)
    }
  }

  const addSpends = (id, incoming) => {
    const doc = out[id] ||= {}
    const tx = doc.tx ||= {}
    // Lançado à mão no app e também no relatório: mesmo tipo, valor e dia. Cada um cobre um só.
    const manual = {}
    for (const [k, t] of Object.entries(tx)) if (t && !Object.hasOwn(incoming, k)) manual[sameSpend(t)] = (manual[sameSpend(t)] || 0) + 1
    for (const [k, t] of Object.entries(incoming)) {
      if (Object.hasOwn(tx, k)) { s.kept++; continue }
      if (manual[sameSpend(t)] > 0) { manual[sameSpend(t)]--; s.kept++; continue }
      tx[k] = clone(t); s.spends++
      s.total += t.k === 'd' ? cents(t.v) : 0
    }
  }

  for (const [id, doc] of Object.entries(update.add)) {
    const { tx, ...rest } = doc
    if (/^f-/.test(id) && isObject(tx)) addSpends(id, tx)
    addInto(out[id] ||= {}, rest)
  }

  const setInto = (target, source) => {
    for (const [k, v] of Object.entries(source)) {
      if (isObject(v)) setInto(target[k] = isObject(target[k]) ? target[k] : {}, v)
      else if (target[k] !== v) { target[k] = v; s.changed++ }
    }
  }
  for (const [id, doc] of Object.entries(update.set)) setInto(out[id] ||= {}, doc)

  const ids = new Set(events.map(e => e.id))
  const fresh = update.events.filter(e => !ids.has(e.id))
  s.others += fresh.length; s.kept += update.events.length - fresh.length
  s.total /= 100
  return { docs: out, events: [...clone(events), ...clone(fresh)], summary: s }
}
