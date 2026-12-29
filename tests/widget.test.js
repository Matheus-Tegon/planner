import test from 'node:test'
import assert from 'node:assert/strict'
import { widgetData } from '../src/lib/widget.js'

test('widget: horários em ordem, tarefas abertas e hábitos do dia', () => {
  const docs = { cfg: { habits: { a: { n: 'Ler' }, b: { n: 'Correr' }, c: null } }, 'd-2027-01-05': { p3: { 1: { t: 'Principal' } }, t: { x: { t: 'Comum', o: 1 }, y: { t: 'Feita', d: 1 } }, hb: { a: 1, c: 1 } } }
  const events = [{ id: '1', t: 'Tarde', day: '2027-01-05', time: '17:30', dur: 60 }, { id: '2', t: 'Cedo', day: '2027-01-04', time: '07:00', dur: 0, days: [0, 1] }, { id: '3', t: 'Dia todo', day: '2027-01-05', time: null }]
  const { days } = widgetData({ docs, events, now: new Date('2027-01-05T09:00') })
  assert.equal(days.length, 14)
  assert.deepEqual(days[0].timed, [{ time: '07:00', min: 15, text: 'Cedo' }, { time: '17:30', min: 60, text: 'Tarde' }])
  assert.deepEqual(days[0].tasks, ['Principal', 'Dia todo', 'Comum'])
  assert.deepEqual([days[0].habitsDone, days[0].habits], [1, 2]); assert.equal(days[1].timed.length, 0)
})
