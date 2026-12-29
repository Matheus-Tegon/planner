// Abre o arquivo escolhido e descobre o formato. Nada sai do aparelho.
import { complete, decode, detect, interpret, learn, parseCsv, parseOfx, review } from './statement.js'

const fail = m => Object.assign(new Error(m), { friendly: true })
const starts = (b, ...n) => n.every((x, i) => b[i] === x)

export function parseHtml (text) {
  return [...new DOMParser().parseFromString(text, 'text/html').querySelectorAll('tr')].map(r => [...r.children].map(c => c.textContent.trim())).filter(r => r.some(Boolean))
}

/** Uma ou mais tabelas. Cada aba do Excel é uma. */
async function tables (bytes) {
  if (starts(bytes, 0x25, 0x50, 0x44, 0x46)) throw fail('Não dá para ler PDF. Baixe o extrato em CSV, Excel ou OFX.')
  if (starts(bytes, 0xD0, 0xCF, 0x11, 0xE0)) throw fail('Este Excel é do formato antigo (.xls) ou tem senha. Abra a planilha no computador, salve como .xlsx ou CSV e tente de novo.')
  if (starts(bytes, 0x50, 0x4B)) {
    const { default: read } = await import('read-excel-file/universal-single-thread')
    try { return (await read(bytes)).map(s => ({ rows: s.data.map(r => r.map(c => c ?? '')).filter(r => r.some(c => c !== '')) })) } catch { throw fail('Não consegui abrir esta planilha. Salve como .xlsx ou CSV e tente de novo.') }
  }
  const text = decode(bytes)
  if (/<OFX>|OFXHEADER/i.test(text.slice(0, 3000))) return [{ rows: parseOfx(text), outIs: 'neg' }]
  if (/^\s*\{/.test(text)) throw fail('Este arquivo é do próprio planner. Abra em Ajustes, por Abrir cópia do planner.')
  if (/^\s*</.test(text) && /<table/i.test(text)) return [{ rows: parseHtml(text) }]
  return [{ rows: parseCsv(text) }]
}

export async function openStatement (bytes) {
  const all = (await tables(bytes)).filter(t => t.rows.length)
  if (!all.length) throw fail('Este arquivo está vazio.')
  const found = all.map(t => ({ ...t, map: detect(t.rows) }))
  const good = found.filter(t => complete(t.map.cols)).sort((a, b) => b.rows.length - a.rows.length)
  if (!good.length) { const t = found.sort((a, b) => b.rows.length - a.rows.length)[0]; return { ...t, ok: false } }
  // Uma aba por mês ou por conta: junta as que têm o mesmo cabeçalho
  const head = t => t.map.header < 0 ? '' : JSON.stringify(t.rows[t.map.header]); const [first] = good; const rows = [...first.rows]
  if (head(first)) for (const t of good.slice(1)) if (head(t) === head(first)) rows.push(...t.rows.slice(t.map.header + 1))
  return { rows, map: first.map, outIs: first.outIs, ok: true }
}

const LAST = '2027-12-31'
export function prepare ({ rows, map, outIs }, docs, options = {}) {
  const r = interpret(rows, map, { outIs, known: learn(docs), ...options })
  const inside = r.items.filter(x => x.dt <= LAST)
  const items = review(inside, docs); const days = items.map(x => x.dt).sort()
  return { ...r, items, skipped: r.skipped + r.items.length - inside.length, from: days[0], to: days.at(-1) }
}
