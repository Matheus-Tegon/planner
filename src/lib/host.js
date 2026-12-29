// Ponte entre o planner e o armazenamento do aparelho, com a mesma interface que ele já usava.
import { fromRequest, toPlanner } from './events.js'
import { Capacitor } from '@capacitor/core'
import { googleLink, withLogin } from './gcal.js'
import { addEvent, clone, moveEvent, onChange, patchDoc, removeEvent, state } from './store.js'

const newId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

const collection = {
  limit: () => collection,
  onSnapshot (next) {
    const send = () => {
      const docs = Object.entries(state.docs).map(([id, d]) => ({ id, exists: true, data: () => clone(d) }))
      next({ docs, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } })
    }
    setTimeout(send)
    return onChange(send)
  },
  doc: id => ({
    get: async () => ({ id, exists: !!state.docs[id], data: () => clone(state.docs[id] || {}) }),
    set: d => patchDoc(id, d),
    update: d => patchDoc(id, d)
  })
}

const reminders = {
  watchTool (_s, _t, q, handler) {
    const send = () => handler({ type: 'data', result: { payload: { events: toPlanner(state.events, q.startTime.slice(0, 10), q.endTime.slice(0, 10)) } } })
    setTimeout(send)
    return onChange(send)
  },
  async callTool (_s, tool, q) {
    if (tool === 'create_event') { const e = fromRequest(q, newId()); await addEvent(e); return { payload: { id: e.id } } }
    if (tool === 'move_event') { await moveEvent(q.eventId, q.day); return { payload: {} } }
    if (tool === 'delete_event') { await removeEvent(q.eventId); return { payload: {} } }
    throw { code: 'bad_request' }
  },
  /** Endereço do Google Agenda para um lembrete salvo (id) ou para um que está sendo criado (pedido). */
  google (x) { const e = typeof x === 'string' ? state.events.find(e => e.id === x) : fromRequest(x, ''); if (!e) return null; const link = googleLink(e); return Capacitor.getPlatform() === 'android' ? link : withLogin(link) },
  invalidate: async () => {}
}

export const host = {
  async use (name) {
    if (name === 'db') return { collection: () => collection }
    if (name === 'user') return { id: async () => 'eu' }
    if (name === 'mcp') return reminders
    return null
  }
}
