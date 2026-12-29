// Cria a chave que assina o app Android. Rode uma única vez: npm run chave
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import forge from 'node-forge'

if (existsSync('chave/planner.p12')) { console.error('A chave já existe em chave/. Não crie outra: quem já instalou o app não conseguiria atualizar.'); process.exit(1) }
const password = randomBytes(24).toString('base64url')
const keys = forge.pki.rsa.generateKeyPair(3072)
const cert = forge.pki.createCertificate()
cert.publicKey = keys.publicKey
cert.serialNumber = '01' + randomBytes(8).toString('hex')
cert.validity.notBefore = new Date()
cert.validity.notAfter = new Date(Date.now() + 30 * 365 * 864e5)
const name = [{ name: 'commonName', value: 'Planner' }]
cert.setSubject(name); cert.setIssuer(name)
cert.sign(keys.privateKey, forge.md.sha256.create())
const p12 = Buffer.from(forge.asn1.toDer(forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], password, { friendlyName: 'planner', algorithm: '3des' })).getBytes(), 'latin1')
mkdirSync('chave', { recursive: true })
writeFileSync('chave/planner.p12', p12)
writeFileSync('chave/ANDROID_KEYSTORE_BASE64.txt', p12.toString('base64'))
writeFileSync('chave/ANDROID_KEYSTORE_PASSWORD.txt', password)
console.log('Chave criada na pasta chave/. Guarde uma cópia fora do computador: sem ela não dá para lançar atualização para quem já instalou.')
try {
  for (const [k, v] of [['ANDROID_KEYSTORE_BASE64', p12.toString('base64')], ['ANDROID_KEYSTORE_PASSWORD', password]]) execFileSync('gh', ['secret', 'set', k], { input: v, stdio: ['pipe', 'ignore', 'ignore'] })
  console.log('Segredos cadastrados no GitHub.')
} catch {
  console.log('Agora, no GitHub, abra Settings > Secrets and variables > Actions > New repository secret e crie dois segredos.\nO nome de cada um é o nome do arquivo .txt, e o valor é o conteúdo dele.')
}
