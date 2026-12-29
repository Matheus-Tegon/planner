// Junta as telas em planner-web-VERSAO-minMINIMA.zip, que o app baixa para se atualizar.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zipSync } from 'fflate'

const pkg = JSON.parse(readFileSync('package.json'))
const version = process.env.APP_VERSION || pkg.version
const { min } = JSON.parse(readFileSync('nativo.json'))
const files = {}
const walk = d => readdirSync(d, { withFileTypes: true }).forEach(e => { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else files[p.slice('dist/'.length)] = new Uint8Array(readFileSync(p)) })
walk('dist')
const name = `planner-web-${version}-min${min}.zip`
writeFileSync(name, zipSync(files, { level: 9 }))
console.log(name, Object.keys(files).length, 'arquivos')
