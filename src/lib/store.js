// Tudo fica no aparelho. No iPhone usa o armazenamento do sistema; no navegador, o localStorage.
import { Preferences } from '@capacitor/preferences'
import { combine, parseUpdate } from './combine.js'

export const DEFAULT_PREFS = { on: false, morning: '07:00', evening: '20:00' }
export const state = { docs: {}, events: [], prefs: { ...DEFAULT_PREFS } }
const listeners = new Set()
export const onChange = f => { listeners.add(f); return () => listeners.delete(f) }
const emit = () => listeners.forEach(f => f())

export const clone = o => JSON.parse(JSON.stringify(o))
const isObject = o => o && typeof o === 'object' && !Array.isArray(o)
export function merge (a, b) {
  const r = { ...(a || {}) }
  for (const k in b) r[k] = isObject(b[k]) ? merge(isObject(r[k]) ? r[k] : {}, b[k]) : b[k]
  return r
}

let queue = Promise.resolve()
/** Espera tudo terminar de gravar no aparelho. */
export const settled = () => queue
const KEYS = ['docs', 'events', 'prefs']
function save (...keys) {
  const data = keys.map(k => [k, JSON.stringify(state[k])])
  const job = queue.then(async () => { for (const [key, value] of data) await Preferences.set({ key, value }) })
  queue = job.catch(() => {})
  return job
}

export async function load () {
  for (const key of KEYS) {
    const { value } = await Preferences.get({ key })
    if (value) state[key] = key === 'prefs' ? { ...DEFAULT_PREFS, ...JSON.parse(value) } : JSON.parse(value)
  }
}
export async function patchDoc (id, patch) { state.docs[id] = merge(state.docs[id], clone(patch)); await save('docs'); emit() }
export async function addEvent (e) { state.events.push(e); await save('events'); emit() }
export async function moveEvent (id, day) { state.events = state.events.map(e => e.id === id && !e.days?.length ? { ...e, day } : e); await save('events'); emit() }
export async function removeEvent (id) { state.events = state.events.filter(e => e.id !== id); await save('events'); emit() }
export async function setPrefs (p) { Object.assign(state.prefs, p); await save('prefs'); emit() }

export const backup = () => JSON.stringify({ app: 'planner-2027', version: 1, savedAt: new Date().toISOString(), docs: state.docs, events: state.events }, null, 1)
/** Mostra o que um arquivo de atualização faria. Null se for outro tipo de arquivo. */
export const previewUpdate = text => { const u = parseUpdate(text); return u && combine(state.docs, state.events, u).summary }
export async function applyUpdate (text) {
  const r = combine(state.docs, state.events, parseUpdate(text))
  state.docs = r.docs; state.events = r.events
  await save('docs', 'events'); emit()
}
export async function restore (text) {
  if (parseUpdate(text)) throw new Error('Este arquivo é uma atualização. Entre no planner e abra por Ajustes.')
  let b
  try { b = JSON.parse(text) } catch { throw new Error('Este arquivo não é uma cópia do Planner.') }
  if (b?.app !== 'planner-2027' || !isObject(b.docs) || !Array.isArray(b.events)) throw new Error('Este arquivo não é uma cópia do Planner.')
  state.docs = b.docs; state.events = b.events
  await save('docs', 'events'); emit()
}
