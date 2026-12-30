import test from 'node:test'
import assert from 'node:assert/strict'
import { addMonths, deposits, planJar, settle } from '../src/lib/jars.js'

const today = '2027-01-10'
test('juntar: com data, divide pelos meses que faltam', () => {
  const r = planJar({ v: 3000, by: '2027-07-10' }, {}, today)
  assert.deepEqual([r.how, r.months, r.quota, r.left, r.need, r.pct], ['date', 6, 500, 500, 3000, 0])
})
test('juntar: conta o que já tinha e o que guardou neste mês', () => {
  const r = planJar({ v: 3000, ini: 600, by: '2027-07-10' }, { '2027-01': 150 }, today)
  assert.deepEqual([r.have, r.need, r.quota, r.now, r.left], [750, 2250, 400, 150, 250])
  assert.equal(planJar({ v: 3000, ini: 600, by: '2027-07-10' }, { '2027-01': 400 }, today).left, 0)
  // no mês seguinte a parcela continua a mesma
  assert.equal(planJar({ v: 3000, ini: 600, by: '2027-07-10' }, { '2027-01': 400 }, '2027-02-03').quota, 400)
})
test('juntar: quem atrasou num mês vê a parcela subir', () => {
  assert.equal(planJar({ v: 3000, by: '2027-07-10' }, { '2027-01': 0 }, '2027-02-03').quota, 600)
})
test('juntar: arredonda para cima, sem passar do que falta', () => {
  assert.equal(planJar({ v: 1000, by: '2027-04-20' }, {}, today).quota, 334)
  assert.deepEqual((r => [r.quota, r.left])(planJar({ v: 100.5, by: '2027-01-20' }, {}, today)), [100.5, 100.5])
  assert.equal(planJar({ v: 100.5, by: '2027-02-20' }, {}, today).quota, 100.5)
})
test('juntar: data que passou, pronto e sem valor', () => {
  assert.equal(planJar({ v: 100, by: '2027-01-09' }, {}, today).how, 'late')
  const d = planJar({ v: 100, by: '2027-01-09' }, { '2027-01': 100 }, today); assert.ok(d.done); assert.equal(d.pct, 1)
  assert.equal(planJar({}, {}, today).how, 'none')
})
test('juntar: sem data, com valor por mês', () => {
  const r = planJar({ v: 1000, pm: 300 }, {}, today); assert.deepEqual([r.how, r.end, r.quota, r.left], ['plan', '2027-04', 300, 300])
  assert.equal(planJar({ v: 1000, pm: 300 }, { '2027-01': 300 }, today).end, '2027-04')
  assert.equal(planJar({ v: 200, pm: 300 }, {}, today).quota, 200)
})
test('juntar: sem data e sem valor, segue o ritmo real', () => {
  const r = planJar({ v: 1000 }, { '2026-12': 100, '2027-01': 200 }, today); assert.deepEqual([r.how, r.pace, r.end], ['pace', 150, '2027-06'])
  assert.equal(planJar({ v: 1000 }, { '2026-06': 900 }, today).how, 'none') // parou de guardar
  assert.equal(planJar({ v: 1000 }, {}, today).how, 'none')
})
test('juntar: soma depósitos e retiradas de todos os meses', () => {
  const d = deposits({ 'f-2026-12': { tx: { a: { k: 'g', v: 100.1, j: 'x' }, b: { k: 'g', v: 50 }, c: null } }, 'f-2027-01': { tx: { a: { k: 'g', v: 0.2, j: 'x' }, b: { k: 'g', v: -30, j: 'x' }, c: { k: 'd', v: 9, j: 'x' } } }, cfg: {} })
  assert.deepEqual(d, { x: { '2026-12': 100.1, '2027-01': -29.8 } })
  assert.equal(planJar({ v: 100 }, d.x, today).have, 70.3)
})
test('juntar: usar o dinheiro não conta duas vezes', () => {
  assert.deepEqual(settle(900, 200), { extra: 700, back: 0 }); assert.deepEqual(settle(800, 900), { extra: 0, back: 100 }); assert.deepEqual(settle(900, 900), { extra: 0, back: 0 })
  assert.equal(addMonths('2027-11', 3), '2028-02'); assert.equal(addMonths('2027-01', -1), '2026-12')
})
