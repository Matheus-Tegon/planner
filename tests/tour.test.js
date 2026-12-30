import test from 'node:test'
import assert from 'node:assert/strict'
import { placeCard, STEPS } from '../src/lib/tour.js'

const area = { top: 60, bottom: 800 }
test('tutorial: o cartão não cobre o destaque quando há espaço', () => {
  assert.equal(placeCard({ top: 100, bottom: 150 }, 220, area), 164) // embaixo
  assert.equal(placeCard({ top: 700, bottom: 760 }, 220, area), 466) // em cima
  assert.equal(placeCard(null, 220, area), 320) // no meio
})
test('tutorial: destaque grande demais, o cartão fica dentro da tela', () => {
  for (const h of [{ top: 70, bottom: 790 }, { top: 10, bottom: 600 }, { top: 200, bottom: 900 }]) { const y = placeCard(h, 220, area); assert.ok(y >= area.top && y + 220 <= area.bottom, String(y)) }
})
test('tutorial: todo passo tem título e texto curtos', () => {
  assert.ok(STEPS.length > 8)
  for (const s of STEPS) { assert.ok(s.t && s.t.length < 32, s.t); assert.ok(s.d.length < 150, s.t) }
})
