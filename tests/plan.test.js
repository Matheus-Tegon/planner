import test from 'node:test'
import assert from 'node:assert/strict'
import { fromRequest, occurrences, toPlanner } from '../src/lib/events.js'
import { LIMIT, planNotifications } from '../src/lib/plan.js'

const prefs = { on: true, morning: '07:00', evening: '20:00' }
const off = { on: true, morning: '', evening: '' }
const at = s => new Date(s)
const stamp = n => { const d = n.at; const p = x => String(x).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}` }
const once = { id: 'a', t: 'Dentista', day: '2027-01-06', time: '12:40', dur: 10, av: [1440, 340, 30] }

test('um dia antes, 7h e 30 minutos antes', () => {
  const r = planNotifications({ docs: {}, events: [once], prefs: off, now: at('2027-01-04T10:00') })
  assert.deepEqual(r.map(stamp), ['05/01 12:40', '06/01 07:00', '06/01 12:10'])
  assert.deepEqual(r.map(n => n.body), ['Amanhã, às 12h40', 'Hoje, às 12h40', 'Em 30 minutos, às 12h40'])
})
test('o resumo da manhã substitui o aviso das 7h, sem repetir', () => {
  const r = planNotifications({ docs: {}, events: [once], prefs, now: at('2027-01-04T10:00') })
  assert.deepEqual(r.map(stamp), ['05/01 12:40', '05/01 20:00', '06/01 07:00', '06/01 12:10'])
  assert.match(r[2].body, /12h40 Dentista/)
})
test('dia inteiro avisa às 20h da véspera e às 7h', () => {
  const e = fromRequest({ summary: 'Revisão', startTime: '2027-03-31T00:00:00', endTime: '2027-04-01T00:00:00', allDay: true, overrideReminders: [{ minutes: 240 }, { minutes: -420 }] }, 'x')
  const r = planNotifications({ docs: {}, events: [e], prefs: off, now: at('2027-03-29T10:00') })
  assert.deepEqual(r.map(stamp), ['30/03 20:00', '31/03 07:00'])
})
test('repetição semanal, com fim, exceção e datas avulsas', () => {
  const e = fromRequest({ summary: 'Corrida', startTime: '2027-01-04T17:30:00', endTime: '2027-01-04T18:30:00', recurrenceData: ['RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270119T025959Z'], overrideReminders: [{ minutes: 10 }] }, 'c')
  assert.equal(e.until, '2027-01-18')
  e.ex = ['2027-01-11']; e.dates = ['2027-01-05']
  assert.deepEqual(occurrences(e, '2027-01-01', '2027-02-01'), ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-14', '2027-01-18'])
  assert.equal(toPlanner([e], '2027-01-04', '2027-01-11').length, 3)
})
test('tarefas do dia e da semana, sem as feitas', () => {
  const docs = { 'd-2027-01-05': { t: { a: { t: 'Pagar luz', o: 1 }, b: { t: 'Feita', d: 1 }, c: null } }, 'w-2027-01-04': { g: { en: { a: { t: 'Marcar aula' } } } } }
  const r = planNotifications({ docs, events: [], prefs, now: at('2027-01-04T06:00') })
  assert.equal(stamp(r[0]), '04/01 07:00'); assert.equal(r[0].body, 'Nesta semana: Marcar aula')
  const d = r.find(n => stamp(n) === '05/01 07:00'); assert.equal(d.body, 'Pagar luz')
  assert.ok(!r.some(n => /Feita/.test(n.body)))
})
test('item concluído para de avisar', () => {
  const docs = { 'd-2027-01-06': { t: { a: { t: 'Dentista', d: 1 } } }, agenda: { items: { 'd-2027-01-06_t_a': { id: 'a' } } } }
  assert.equal(planNotifications({ docs, events: [once], prefs, now: at('2027-01-04T10:00') }).length, 0)
})
test('respeita o limite do iOS e pede para abrir o app no fim', () => {
  const daily = [0, 1, 2, 3].map(i => ({ id: 'e' + i, t: 'E' + i, day: '2027-01-01', time: `1${i}:00`, days: [0, 1, 2, 3, 4, 5, 6], av: [10] }))
  const r = planNotifications({ docs: {}, events: daily, prefs, now: at('2027-01-04T06:00') })
  assert.equal(r.length, LIMIT); assert.equal(r.at(-1).title, 'Abra o Planner')
  assert.ok(r.every((n, i) => !i || n.at >= r[i - 1].at)); assert.equal(new Set(r.map(n => n.id)).size, LIMIT)
})
