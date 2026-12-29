import test from 'node:test'
import assert from 'node:assert/strict'
import { googleLink, withLogin } from '../src/lib/gcal.js'
import { fromRequest } from '../src/lib/events.js'

const o = { today: '2026-12-29', zone: 'America/Sao_Paulo' }
const q = (e, x = o) => { const u = new URL(googleLink(e, x)); assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render'); return Object.fromEntries(u.searchParams) }

test('Google Agenda: uma vez, com hora e fuso', () => {
  assert.deepEqual(q({ t: 'Dentista & café', day: '2027-01-06', time: '12:40', dur: 10 }), { action: 'TEMPLATE', text: 'Dentista & café', dates: '20270106T124000/20270106T125000', ctz: 'America/Sao_Paulo' })
  assert.equal(q({ t: 'x', day: '2027-01-06', time: '23:45', dur: 30 }).dates, '20270106T234500/20270107T001500')
})
test('Google Agenda: dia inteiro', () => {
  assert.deepEqual(q({ t: 'Revisão', day: '2027-12-31', time: null }), { action: 'TEMPLATE', text: 'Revisão', dates: '20271231/20280101' })
})
test('Google Agenda: semanal começa em um dos dias escolhidos', () => {
  const r = q({ t: 'Corrida', day: '2026-12-29', time: '17:30', dur: 60, days: [3, 0] }) // terça; os dias são segunda e quinta
  assert.equal(r.dates, '20261231T173000/20261231T183000'); assert.equal(r.recur, 'RRULE:FREQ=WEEKLY;BYDAY=MO,TH')
})
test('Google Agenda: repetição antiga entra a partir de hoje e respeita o fim', () => {
  const r = q({ t: 'x', day: '2027-01-04', time: '20:00', dur: 20, days: [0, 2, 4], until: '2027-03-31' }, { ...o, today: '2027-02-09' })
  assert.equal(r.dates, '20270210T200000/20270210T202000'); assert.equal(r.recur, 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20270401T025900Z')
  assert.equal(q({ t: 'x', day: '2027-01-04', time: null, days: [0], until: '2027-03-31' }).recur, 'RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20270331')
})
test('Google Agenda: semana sim, semana não', () => {
  const r = q({ t: 'x', day: '2027-01-05', time: '17:30', dur: 60, days: [1], every: 2 }, { ...o, today: '2027-01-06' })
  assert.equal(r.dates.slice(0, 8), '20270119'); assert.equal(r.recur, 'RRULE:FREQ=WEEKLY;INTERVAL=2;WKST=MO;BYDAY=TU')
})
test('Google Agenda: igual ao lembrete criado no planner', () => {
  const e = fromRequest({ summary: 'Ler', startTime: '2027-01-04T21:00:00', endTime: '2027-01-04T21:20:00', recurrenceData: ['RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270401T025959Z'] }, 'a')
  assert.equal(q(e).recur, 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270401T025900Z')
})
test('Google Agenda: o login devolve para o mesmo evento', () => {
  const link = googleLink({ t: 'Café & pão', day: '2027-01-04', time: '08:00', dur: 30, days: [0] }, o)
  const u = new URL(withLogin(link)); assert.equal(u.hostname, 'accounts.google.com'); assert.equal(u.searchParams.get('continue'), link)
})
