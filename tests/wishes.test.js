import test from 'node:test'
import assert from 'node:assert/strict'
import { changeLevel, fromOldRow, planWishes, webLink } from '../src/lib/wishes.js'

const today = '2026-12-30'
const L = o => Object.entries(o)

test('desejos: separa por nível e soma', () => {
  const r = planWishes(L({ m: { n: 'Mouse', lv: 'a', v: 120.1, o: 1 }, r: { n: 'Roupas', lv: 'b', v: 300.2, o: 2 }, f: { n: 'Fone', lv: 'c', o: 3 }, z: { n: 'Sem nível', v: 1, o: 4 } }), { today })
  assert.deepEqual([r.a.length, r.b.length, r.c.length], [1, 1, 2])
  assert.deepEqual(r.total, { a: 120.1, b: 300.2, c: 1, all: 421.3 })
  assert.equal(r.a[0].fits, undefined) // sem renda, não opina
})
test('desejos: o dinheiro vai primeiro para o que precisa agora', () => {
  const r = planWishes(L({ q: { lv: 'c', v: 50, by: '2026-12-01' }, r: { lv: 'b', v: 300 }, m: { lv: 'a', v: 120 }, g: { lv: 'a', v: 900 } }), { today, free: 400 })
  assert.deepEqual(r.a.map(x => x.fits), [true, false]); assert.equal(r.b[0].fits, false); assert.equal(r.c[0].fits, true); assert.equal(r.left, 230)
})
test('desejos: quem ainda está no prazo de pensar não disputa o dinheiro', () => {
  const r = planWishes(L({ a: { lv: 'c', v: 100, by: '2027-01-29' }, b: { lv: 'c', v: 100, by: today }, c: { lv: 'c', v: 100 } }), { today, free: 200 })
  assert.deepEqual(r.c.map(x => [x.id, x.when, x.fits]), [['b', 'decide', true], ['a', 'wait', undefined], ['c', '', true]])
})
test('desejos: prazo de compra e atraso', () => {
  const r = planWishes(L({ a: { lv: 'a', by: '2026-12-29' }, b: { lv: 'a', by: today }, c: { lv: 'b' } }), { today, free: -50 })
  assert.deepEqual(r.a.map(x => x.when), ['late', 'until']); assert.equal(r.b[0].when, '')
  assert.equal(planWishes(L({ a: { lv: 'a', v: 10 } }), { today, free: -50 }).a[0].fits, false)
})
test('desejos: 30 dias ao virar "eu quero", e só some se foi automático', () => {
  const s = changeLevel({ n: 'x' }, 'c', today, '2027-12-31'); assert.deepEqual(s, { lv: 'c', by: '2027-01-29', auto: '2027-01-29' })
  assert.deepEqual(changeLevel({ ...s }, 'a', today, '2027-12-31'), { lv: 'a', by: null, auto: null })
  assert.deepEqual(changeLevel({ ...s, by: '2027-03-01' }, 'b', today, '2027-12-31'), { lv: 'b' })
  assert.equal(changeLevel({}, 'c', '2027-12-20', '2027-12-31').by, '2027-12-31')
})
test('desejos: link só de internet', () => {
  assert.equal(webLink('https://loja.com.br/mouse?x=1'), 'https://loja.com.br/mouse?x=1'); assert.equal(webLink('www.loja.com/a'), 'https://www.loja.com/a'); assert.equal(webLink('loja.com.br/a'), 'https://loja.com.br/a')
  assert.equal(webLink('Olha isso: https://loja.com/a'), 'https://loja.com/a')
  for (const x of ['', 'Loja do Zé', 'javascript:alert(1)', 'file:///etc', 'centro.', 'http://']) assert.equal(webLink(x), '', x)
})
test('desejos: traz a lista antiga', () => {
  assert.deepEqual(fromOldRow({ a: 'Fone', b: 'R$ 250,00', c: '31/01/2027', o: 5 }, today), { n: 'Fone', lv: 'c', c: 'compras', o: 5, v: 250, by: '2027-01-31' })
  assert.deepEqual(fromOldRow({ a: 'Tênis', b: 'caro', c: 'aniversário', o: 6 }, today), { n: 'Tênis', lv: 'c', c: 'compras', o: 6, why: 'Decidir em aniversário' })
  assert.equal(fromOldRow({ a: ' ', b: '1' }, today), null)
})
