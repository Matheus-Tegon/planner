import test from 'node:test'
import assert from 'node:assert/strict'
import { choose, compare } from '../src/lib/release.js'

const hash = 'a'.repeat(64)
const release = (v, min, extra = {}) => ({
  tag_name: 'v' + v, body: 'Novidades', html_url: 'https://github.com/x/y/releases/v' + v,
  assets: [
    { name: `Planner-${v}.apk`, browser_download_url: 'apk' }, { name: `Planner-${v}.ipa`, browser_download_url: 'ipa' },
    { name: `planner-web-${v}-min${min}.zip`, browser_download_url: 'zip', digest: 'sha256:' + hash }
  ], ...extra
})
const phone = (platform, current, shell = current) => ({ platform, current, shell })

test('compara versões como números', () => { assert.ok(compare('1.10.0', '1.9.9') > 0); assert.equal(compare('v1.0.0', '1.0.0'), 0) })
test('atualiza por dentro nos dois sistemas', () => {
  for (const p of ['ios', 'android']) { const u = choose(release('1.1.0', '1.0.0'), phone(p, '1.0.0')); assert.equal(u.kind, 'inside'); assert.equal(u.checksum, hash); assert.equal(u.version, '1.1.0') }
})
test('parte nativa nova: APK no Android, computador no iPhone', () => {
  assert.equal(choose(release('2.0.0', '2.0.0'), phone('android', '1.3.0', '1.0.0')).kind, 'apk')
  assert.equal(choose(release('2.0.0', '2.0.0'), phone('ios', '1.3.0', '1.0.0')).kind, 'computer')
  assert.equal(choose(release('2.1.0', '2.0.0'), phone('ios', '2.0.0')).kind, 'inside')
})
test('não oferece versão igual, antiga, rascunho, prévia ou incompleta', () => {
  assert.equal(choose(release('1.0.0', '1.0.0'), phone('ios', '1.0.0')), null)
  assert.equal(choose(release('0.9.0', '0.9.0'), phone('ios', '1.0.0')), null)
  assert.equal(choose(release('1.1.0', '1.0.0', { prerelease: true }), phone('ios', '1.0.0')), null)
  assert.equal(choose(release('1.1.0', '1.0.0', { assets: [] }), phone('ios', '1.0.0')), null)
  assert.equal(choose({ ...release('1.1.0', '1.0.0'), tag_name: 'teste' }, phone('ios', '1.0.0')), null)
})
test('sem código de verificação, não instala', () => {
  const r = release('1.1.0', '1.0.0'); delete r.assets[2].digest
  assert.equal(choose(r, phone('ios', '1.0.0')), null)
})
