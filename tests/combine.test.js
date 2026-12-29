import test from 'node:test'
import assert from 'node:assert/strict'
import { combine, parseUpdate, UPDATE } from '../src/lib/combine.js'

const tx = (n, v, dt, k = 'd') => ({ k, v, n, c: 'mercado', p: 'Pix', dt })
const app = () => ({ 'f-2027-01': { tx: { m1: tx('Mercado', 50, '2027-01-05'), apagado: null } }, cfg: { renda: 5000, orc: { lazer: 200 }, fixas: { luz: { n: 'Luz', v: 90, dia: 10 } } }, 'd-2027-01-05': { t: { a: { t: 'Pagar luz', d: 1 } } } })
const up = (add = {}, set = {}, events = []) => ({ add, set, events })

test('importar o mesmo arquivo duas vezes não duplica', () => {
  const u = up({ 'f-2027-01': { tx: { o1: tx('Uber', 20, '2027-01-06'), o2: tx('Pão', 8.5, '2027-01-06') } } })
  const one = combine(app(), [], u); const two = combine(one.docs, one.events, u)
  assert.equal(one.summary.spends, 2); assert.equal(one.summary.total, 28.5)
  assert.equal(two.summary.spends, 0); assert.equal(two.summary.kept, 2); assert.deepEqual(two.docs, one.docs)
})
test('gasto já lançado à mão não entra de novo, mas um segundo igual entra', () => {
  const r = combine(app(), [], up({ 'f-2027-01': { tx: { o1: tx('SUPERMERCADO X', 50, '2027-01-05'), o2: tx('SUPERMERCADO X', 50, '2027-01-05') } } }))
  assert.equal(r.summary.spends, 1); assert.equal(r.summary.kept, 1)
  assert.equal(r.docs['f-2027-01'].tx.m1.n, 'Mercado')
})
test('o que você apagou ou editou no app continua assim', () => {
  const r = combine(app(), [], up({ 'f-2027-01': { tx: { apagado: tx('Volta?', 9, '2027-01-09') } }, 'd-2027-01-05': { t: { a: { t: 'Pagar luz' }, b: { t: 'Nova' } } }, cfg: { renda: 1, fixas: { luz: { n: 'Luz', v: 1, dia: 1 }, net: { n: 'Internet', v: 100, dia: 5 } } } }))
  assert.equal(r.docs['f-2027-01'].tx.apagado, null)
  assert.equal(r.docs['d-2027-01-05'].t.a.d, 1); assert.equal(r.docs['d-2027-01-05'].t.b.t, 'Nova')
  assert.equal(r.docs.cfg.renda, 5000); assert.equal(r.docs.cfg.fixas.luz.v, 90); assert.equal(r.docs.cfg.fixas.net.v, 100)
  assert.equal(r.summary.others, 2)
})
test('set troca só o campo pedido', () => {
  const r = combine(app(), [], up({}, { cfg: { renda: 6000, orc: { mercado: 800 } } }))
  assert.deepEqual([r.docs.cfg.renda, r.docs.cfg.orc.lazer, r.docs.cfg.orc.mercado, r.summary.changed], [6000, 200, 800, 2])
})
test('lembretes entram uma vez e os originais não mudam', () => {
  const d = app(); const before = JSON.stringify(d)
  const r = combine(d, [{ id: 'x' }], up({ 'f-2027-02': { tx: { z: tx('A', 1, '2027-02-01') } } }, {}, [{ id: 'x' }, { id: 'y' }]))
  assert.equal(r.events.length, 2); assert.equal(JSON.stringify(d), before); assert.equal(r.docs['f-2027-02'].tx.z.v, 1)
})
test('só aceita arquivo de atualização', () => {
  assert.equal(parseUpdate('{'), null); assert.equal(parseUpdate('{"app":"planner-2027","docs":{},"events":[]}'), null)
  assert.ok(parseUpdate(JSON.stringify({ app: UPDATE, add: {} })))
})
