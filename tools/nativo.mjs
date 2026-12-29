// Diz qual a versão mínima instalada que consegue rodar as telas atuais.
// Mudou só tela ou regra em src/: o app se atualiza por dentro.
// Mudou plugin, ícone, permissão ou as pastas ios/ e android/: precisa reinstalar.
//   node tools/nativo.mjs --check      confere (o GitHub roda isto)
//   npm run nativo -- 1.2.0            registra que a 1.2.0 exige reinstalar
//   npm run nativo -- --opcional       a parte nativa mudou, mas as telas ainda funcionam no app antigo
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const SKIP = /(^|\/)(build|\.gradle|Pods|DerivedData|public|capacitor-cordova-[a-z]+-plugins|xcuserdata|local\.properties|capacitor\.(config|plugins)\.json|config\.xml|\.DS_Store)(\/|$)/
const files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => { const p = `${d}/${e.name}`; return SKIP.test(p) ? [] : e.isDirectory() ? files(p) : [p] })
export function fingerprint () {
  const h = createHash('sha256')
  for (const f of ['capacitor.config.ts', ...files('ios'), ...files('android')].sort()) h.update(f + '\0' + readFileSync(f, 'latin1').replace(/\r\n/g, '\n') + '\0', 'latin1')
  const { packages } = JSON.parse(readFileSync('package-lock.json'))
  for (const [k, v] of Object.entries(packages).sort()) if (/^node_modules\/(@capacitor|@capacitor-community|@capgo)\/(?!cli$)/.test(k)) h.update(k + '@' + v.version + '\0')
  return h.digest('hex')
}
const FILE = 'nativo.json'
const saved = JSON.parse(readFileSync(FILE, 'utf8'))
const arg = process.argv[2]
if (arg === '--check') {
  if (saved.hash !== fingerprint()) {
    console.error('A parte nativa mudou desde a versão ' + saved.min + '. Rode "npm run nativo -- X.Y.Z" com o número da próxima release, faça commit e lance de novo.')
    process.exit(1)
  }
  console.log(saved.min)
} else if (/^\d+\.\d+\.\d+$/.test(arg || '')) {
  writeFileSync(FILE, JSON.stringify({ min: arg, hash: fingerprint() }, null, 2) + '\n')
  console.log('Registrado: a partir da ' + arg + ' é preciso reinstalar o app uma vez.')
} else if (arg === '--opcional') {
  writeFileSync(FILE, JSON.stringify({ min: saved.min, hash: fingerprint() }, null, 2) + '\n')
  console.log('Registrado: quem tem a ' + saved.min + ' ou mais nova continua se atualizando por dentro.')
} else { console.error('Uso: npm run nativo -- 1.2.0'); process.exit(1) }
