// Lê extratos e relatórios (CSV, Excel, OFX) e transforma em lançamentos. Só cálculo, para poder testar.
import { iso } from './dates.js'

const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/* ---------- arquivo -> linhas ---------- */

/** Bancos brasileiros usam UTF-8 ou Windows-1252. */
export function decode (bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '') } catch { return new TextDecoder('windows-1252').decode(bytes) }
}

export function parseCsv (text) {
  text = text.replace(/^sep=(.)\r?\n/i, '')
  const sample = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 40)
  // O separador é o que mais se repete na mesma quantidade em várias linhas
  const score = d => { const n = sample.map(l => l.replace(/"[^"]*"/g, '').split(d).length - 1).filter(Boolean); return n.length * (n.length ? Math.max(...n) : 0) }
  const sep = [';', '\t', ',', '|'].reduce((a, b) => score(b) > score(a) ? b : a)
  const rows = []; let row = []; let cell = ''; let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false } else if (c === '"' && !cell.trim()) { quoted = true; cell = '' } else if (c === sep) { row.push(cell.trim()); cell = '' } else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = '' } else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row) }
  return rows.filter(r => r.some(Boolean))
}

/** OFX não tem colunas: já vira a mesma tabela, com cabeçalho. */
export function parseOfx (text) {
  const field = (b, n) => (new RegExp(`<${n}>([^<\\r\\n]*)`, 'i').exec(b)?.[1] || '').trim().replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  const rows = text.split(/<STMTTRN>/i).slice(1).map(b => {
    const d = field(b, 'DTPOSTED'); const memo = field(b, 'MEMO'); const name = field(b, 'NAME')
    return [d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8), memo && name && !memo.includes(name) ? name + ' ' + memo : memo || name, field(b, 'TRNAMT'), field(b, 'FITID')]
  })
  return [['Data', 'Descrição', 'Valor', 'Identificador'], ...rows]
}

/* ---------- valores ---------- */

/** 1.234,56  1,234.56  R$ 10  - 29,90  (45,90)  45,90 D */
export function money (v) {
  if (typeof v === 'number') return isFinite(v) ? v : null
  let s = String(v ?? '').replace(/\u2212|\u2013/g, '-').trim()
  if (!/\d/.test(s) || /[a-z]{4,}/i.test(s)) return null
  const minus = /^\(.*\)$/.test(s) || /-/.test(s) || /\d\s*d$/i.test(s)
  s = s.replace(/[^\d.,]/g, '')
  const last = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'))
  const decimals = last < 0 ? 0 : s.length - last - 1
  const cents = last >= 0 && decimals !== 3 && decimals > 0
  const n = parseFloat(cents ? s.slice(0, last).replace(/[.,]/g, '') + '.' + s.slice(last + 1) : s.replace(/[.,]/g, ''))
  return isFinite(n) ? (minus ? -n : n) : null
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MONTHS_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const make = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d && y > 1999 && y < 2100 ? iso(x) : null }
export function toDate (v, { today = new Date(), monthFirst = false } = {}) {
  if (v instanceof Date) return isNaN(v) ? null : v.toISOString().slice(0, 10) // o Excel guarda datas sem fuso
  if (typeof v === 'number') return v > 36000 && v < 73000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : null
  const s = plain(v)
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s)
  if (m) return make(+m[1], +m[2], +m[3])
  m = /^(\d{4})(\d{2})(\d{2})(\d{6})?$/.exec(s)
  if (m) return make(+m[1], +m[2], +m[3])
  const year = y => y ? (y.length === 2 ? 2000 + +y : +y) : null
  // Sem ano, como nas faturas: vale a data mais recente que não esteja no futuro
  const guess = (mo, d) => { const y = today.getFullYear(); const x = make(y, mo, d); return x && x > iso(new Date(+today + 45 * 864e5)) ? make(y - 1, mo, d) : x }
  m = /^(?:[a-z]{3,}\.?,? )?(\d{1,2})[-/. ](\d{1,2})(?:[-/. ](\d{4}|\d{2}))?(?!\d)/.exec(s)
  if (m && !m[3] && !/^\D*\d+[-/]/.test(s)) m = null // 10.50 é valor, não data
  if (m) { const [d, mo] = monthFirst ? [+m[2], +m[1]] : [+m[1], +m[2]]; return m[3] ? make(year(m[3]), mo, d) : guess(mo, d) }
  m = /(\d{1,2})[-/. ]*(?:de )?([a-z]{3})[a-z]*\.?[-/. ,]*(?:de )?(\d{4}|\d{2})?(?!\d)/.exec(s)
  if (m) { const mo = Math.max(MONTHS.indexOf(m[2]), MONTHS_EN.indexOf(m[2])) + 1; if (mo) return m[3] ? make(year(m[3]), mo, +m[1]) : guess(mo, +m[1]) }
  return null
}

/* ---------- colunas ---------- */

export const FIELDS = { date: 'Data', text: 'Descrição', value: 'Valor', out: 'Saída', in: 'Entrada', kind: 'Tipo', cat: 'Categoria', pay: 'Pago com', id: 'Identificador' }
const NAMES = {
  date: [/^data( (d[aeo] )?(compra|lancamento|transacao|movimento|mov|operacao|pagamento))?$/, /^date$/, /^dt\b/, /^data\b(?!.*(contabil|balancete|vencimento|fatura|cadastro))/, /release_date|transaction date|posted/, /^dia$/],
  text: [/^descri/, /^title$|^titulo$/, /^estabelecimento/, /^(nome|local|loja|comercio)$/, /^lancamentos?$/, /^historico/, /^transaction_type$|^description$|^memo$/, /descri|estabelecimento|historico/],
  value: [/^valor$/, /^amount$/, /^valor\b.*(r\$|brl|reais)/, /^valor( (da|do|final|total|pago).*)?$/, /net_amount|^quantia$|^total$|^preco$/, /^valor\b(?!.*(us\$|dolar|cotac))/],
  out: [/^(saida|debito|despesa|gasto|debit)s?\b/, /valor.*(saida|debito)/],
  in: [/^(entrada|credito|receita|credit)s?\b/, /valor.*(entrada|credito)/],
  kind: [/^tipo/, /^(natureza|movimentacao|operacao|type|d\/c|c\/d)$/],
  cat: [/^categoria/, /^category$/, /^subcategoria/],
  pay: [/^(forma|meio|metodo).*pag/, /^pago com/, /^(conta|cartao|banco|instituicao)$/],
  more: [/^detalhes?$/, /^complemento/],
  inst: [/^parcelas?$/],
  id: [/^identificador/, /^fitid$|reference_id|^id( .*)?$|^uuid$/]
}
/** Acha a linha de cabeçalho, mesmo com linhas de título antes, e o papel de cada coluna. */
export function detect (rows) {
  let best = { score: 0, header: -1, cols: {} }
  rows.slice(0, 40).forEach((r, i) => {
    const names = r.map(plain); const cols = {}; const used = new Set()
    for (const [f, tests] of Object.entries(NAMES)) for (const t of tests) { const c = names.findIndex((n, j) => n && n.length < 45 && !used.has(j) && t.test(n)); if (c >= 0) { cols[f] = c; used.add(c); break } }
    const has = k => cols[k] !== undefined
    const score = (has('date') ? 3 : 0) + (has('value') || has('out') ? 3 : 0) + (has('text') ? 2 : 0) + (has('cat') ? .3 : 0) + (has('in') ? .3 : 0) + (has('kind') ? .2 : 0)
    if (score > best.score) best = { score, header: i, cols }
  })
  if (best.score >= 6) { if (best.cols.value !== undefined && best.cols.out !== undefined) { delete best.cols.out; delete best.cols.in } return best }
  // Sem cabeçalho: descobre pelo conteúdo
  const body = rows.slice(0, 60); const wide = Math.max(0, ...rows.map(r => r.length)); const cols = {}
  const share = (c, f) => { const v = body.map(r => r[c]).filter(x => x !== undefined && x !== null && x !== ''); return v.length ? v.filter(f).length / Math.max(v.length, body.length * .5) : 0 }
  const pick = (f, skip = []) => { let b = -1; let s = .5; for (let c = 0; c < wide; c++) { if (skip.includes(c)) continue; const x = share(c, f); if (x > s) { s = x; b = c } } return b }
  const d = pick(v => toDate(v) !== null)
  if (d >= 0) cols.date = d
  const v = pick(x => typeof x === 'number' || (typeof x === 'string' && /^[^a-z]*\d[\d.]*[.,]\d{2}\D{0,3}$/i.test(x) && toDate(x) === null), [d])
  if (v >= 0) cols.value = v
  let t = -1; let len = 3
  for (let c = 0; c < wide; c++) { if (c === d || c === v) continue; const w = body.reduce((n, r) => n + (/[a-z]{2}/i.test(r[c] || '') ? String(r[c]).length : 0), 0) / (body.length || 1); if (w > len) { len = w; t = c } }
  if (t >= 0) cols.text = t
  return { score: best.score, header: best.score >= 3 ? best.header : -1, cols: { ...best.cols, ...cols } }
}
export const complete = c => c.date !== undefined && c.text !== undefined && (c.value !== undefined || c.out !== undefined)

/* ---------- linhas -> lançamentos ---------- */

const CATS = [
  ['assina', /netflix|spotify|prime ?video|amazon prime|disney|\bhbo|youtube|globoplay|deezer|google (one|storage)|apple\.com|icloud|openai|chatgpt|claude\.ai|anthropic|assinatura/],
  ['compras', /mercado ?livre|mercadolivre|amazon|shopee|shein|aliexpress|magalu|magazine|casas bahia|americanas|\brenner|riachuelo|\bc&a\b|\bzara\b|\bhavan\b|kabum/],
  ['fora', /ifood|i ?food|rappi|ze delivery|restaurante|lanch|pizz|burg|hamburg|mc ?donald|\bbk\b|subway|churrasc|sorvet|acai|cafe(teria)?\b|\bbar\b|delivery/],
  ['mercado', /mercado(?! ?pago)|supermerc|atacad|assai|carrefour|hortifrut|sacolao|padaria|panific|acougue|quitanda|mercearia/],
  ['transporte', /uber|\b99( ?(app|pop|taxi))?\b|cabify|\bposto\b|combust|gasolina|ipiranga|shell|petrobras|estaciona|pedagio|sem parar|onibus|\bmetro\b|passagem|oficina|auto ?pecas/],
  ['saude', /farma|drog(a|aria)|hospital|clinic|odonto|dentist|laborat|medic|unimed|terapia|psicolog|otica/],
  ['treino', /academia|smart ?fit|gympass|wellhub|totalpass|crossfit|centauro|decathlon|netshoes/],
  ['moradia', /aluguel|condominio|iptu|imobili|financiamento imob/],
  ['contas', /energia|eletric|cpfl|enel|cemig|copel|neoenergia|\bluz\b|\bagua\b|sabesp|saneamento|\bgas\b|internet|\bvivo\b|\bclaro\b|\btim\b|\boi\b|\bvero\b|telefon|celular/],
  ['estudo', /\bcursos?\b|escola|faculdade|universid|udemy|alura|coursera|livraria|\blivro|papelaria|idioma/],
  ['lazer', /cinema|ingresso|steam|playstation|\bpsn\b|xbox|nintendo|show\b|teatro|parque|hotel|airbnb|booking|decolar|viagem/],
  ['presente', /presente|floricultura/]
]
const OWN = { ...Object.fromEntries(['moradia', 'contas', 'mercado', 'transporte', 'saude', 'estudo', 'treino', 'fora', 'lazer', 'compras', 'assina', 'presente', 'outros'].map(k => [k, k])), alimentacao: 'mercado', supermercado: 'mercado', restaurante: 'fora', restaurantes: 'fora', delivery: 'fora', casa: 'moradia', habitacao: 'moradia', educacao: 'estudo', assinaturas: 'assina', servicos: 'contas', 'contas da casa': 'contas', entretenimento: 'lazer', viagem: 'lazer', viagens: 'lazer', vestuario: 'compras', roupas: 'compras', shopping: 'compras', farmacia: 'saude', esporte: 'treino', esportes: 'treino', academia: 'treino', presentes: 'presente', combustivel: 'transporte', carro: 'transporte', veiculo: 'transporte' }
/** O mesmo estabelecimento escrito de formas parecidas. */
export const merchant = s => plain(s).replace(/\d+/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\b(parcela|de|do|da|compra|pix|enviado|recebido|debito|credito|transferencia)\b/g, ' ').replace(/\s+/g, ' ').trim()

/** O que a pessoa já classificou antes vale mais do que o palpite. */
export function learn (docs) {
  const seen = new Map()
  for (const [id, doc] of Object.entries(docs)) if (/^f-/.test(id)) for (const t of Object.values(doc?.tx || {})) if (t?.k === 'd' && t.c && merchant(t.n)) { const k = merchant(t.n); if (!seen.has(k) || (t.o || 0) >= seen.get(k).o) seen.set(k, { c: t.c, o: t.o || 0 }) }
  return new Map([...seen].map(([k, v]) => [k, v.c]))
}
export function guessCategory (text, from, known = new Map()) {
  const k = merchant(text)
  if (known.has(k)) return known.get(k)
  const f = plain(from)
  if (f) { if (OWN[f]) return OWN[f]; const w = f.split(/[^a-z]+/).find(x => OWN[x]); if (w) return OWN[w] }
  const s = plain(text + ' ' + (from || ''))
  return CATS.find(([, r]) => r.test(s))?.[0] || 'outros'
}

const hash = s => { let a = 0x811c9dc5; let b = 0x1000193; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b + s.charCodeAt(i), 0x85ebca6b) ^ (b >>> 13) } return (a >>> 0).toString(36) + (b >>> 0).toString(36) }
const BILL = /pagamento (de |da |efetuado )?(fatura|cartao|boleto cartao)|pagamento recebido|pag(to|amento)?\.? (fatura|cartao)|fatura (do )?cartao|credit card payment|^pagamento em \d/
const SAVE = /aplicacao|aplicado|guardad|caixinha|cofrinho|poupanca|rdb|\bcdb\b|investimento|tesouro direto/
const TAKE = /resgate|resgatad|retirad/

/** Tira o "Compra no débito - " da frente, os números de conta do fim e as maiúsculas gritadas. */
export function tidy (text) {
  let s = String(text ?? '').replace(/\s+/g, ' ').trim()
  const m = /^(?:transfer|pix|compra|pagamento|estorno|dep[oó]sito)[^-]*? - ([^-]*[^-\s][^-]*?)(?: - .*)?$/i.exec(s)
  if (m) s = m[1].trim()
  if (s.length > 3 && s === s.toUpperCase() && /[A-Z]{3}/.test(s)) s = s.toLowerCase().replace(/(^|[^\p{L}\d'])(\p{L})(\p{L}*)/gu, (w, a, b, c, i) => i && /^(de|da|do|das|dos|e|em|no|na)$/.test(b + c) ? w : a + b.toUpperCase() + c)
  return s.slice(0, 80)
}

/**
 * rows + colunas -> lançamentos para conferir.
 * outIs: 'neg' (valor negativo é gasto) ou 'pos'. Sem informar, descobre.
 */
export function interpret (rows, { header, cols }, { outIs, pay = '', today = new Date(), known } = {}) {
  const body = rows.slice(header + 1); const at = (r, f) => cols[f] === undefined ? undefined : r[cols[f]]
  const parts = body.map(r => /^(\d{1,2})[-/.](\d{1,2})\b/.exec(String(at(r, 'date') ?? ''))).filter(Boolean)
  const monthFirst = parts.some(m => +m[2] > 12) && !parts.some(m => +m[1] > 12)
  const split = cols.value === undefined
  const kindOf = r => { const k = plain(at(r, 'kind')); return !k ? '' : /^(d|c)$/.test(k) ? { d: 'd', c: 'e' }[k] : /despesa|debito|saida|gasto|debit|compra|pagamento/.test(k) ? 'd' : /receita|credito|entrada|credit|recebi|deposito|salario/.test(k) ? 'e' : '' }
  const values = split ? [] : body.map(r => money(at(r, 'value'))).filter(v => v)
  const neg = values.filter(v => v < 0).length
  const typed = !split && values.length > 0 && !neg && body.filter(r => kindOf(r)).length > body.length * .6
  const head = (rows[header] || []).map(plain)
  const card = /^date,(category,)?title,amount/.test(head.join())
  const account = head.some(h => /^(saldo|identificador)/.test(h)) // extrato de conta: positivo é entrada mesmo sem nenhum negativo
  const mode = split || typed ? 'type' : outIs || (card || (!neg && !account) ? 'pos' : 'neg')
  const count = {}; const items = []; let skipped = 0
  for (const r of body) {
    let dt = toDate(at(r, 'date'), { today, monthFirst }); const inst = String(at(r, 'inst') ?? '').trim(); const part = /(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/.exec(inst)
    const text = [at(r, 'text'), at(r, 'more')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
    let v; let k
    if (split) { const o = money(at(r, 'out')); const i = money(at(r, 'in')); v = Math.abs(o || i || 0); k = o ? 'd' : 'e' } else {
      const raw = money(at(r, 'value')); v = Math.abs(raw || 0)
      k = mode === 'type' ? kindOf(r) || 'd' : (raw < 0) === (mode === 'neg') ? 'd' : 'e'
    }
    const s = plain(text)
    if (!dt || !v || /^(saldo|total|s a l d o)\b/.test(s)) { if (r.some(x => x !== '' && x !== null && x !== undefined)) skipped++; continue }
    let why = ''
    if (BILL.test(s)) why = 'fatura'
    else if (SAVE.test(s) && k === 'd') k = 'g'
    else if ((TAKE.test(s) || SAVE.test(s)) && k === 'e') why = 'resgate'
    else if (k === 'e') why = 'entrada'
    const cents = Math.round(v * 100); const own = String(at(r, 'id') ?? '').trim()
    // Mesmo lançamento, mesmo código. Dois iguais no mesmo dia recebem números diferentes.
    const base = own ? `${own}|${k === 'e' ? 'e' : 'd'}|${cents}` : `${dt}|${k === 'e' ? 'e' : 'd'}|${cents}|${s}${part ? '|' + part[1] + '/' + part[2] : ''}`
    const n = count[base] = (count[base] || 0) + 1
    if (part && +part[1] > 1 && /compra/.test(head[cols.date] || '')) dt = shift(dt, part[1] - 1) // a data é a da compra: a parcela conta no mês dela
    const name = tidy(text) + (part && !text.includes(part[0]) ? ` (${+part[1]}/${+part[2]})` : '')
    const p = plain(at(r, 'pay')) + ' ' + s
    items.push({ id: 'im-' + hash(base + '|' + n), k, v: cents / 100, n: name || 'Sem descrição', c: guessCategory(name, at(r, 'cat'), known), p: /\bpix\b/.test(p) ? 'Pix' : /boleto/.test(p) ? 'Boleto' : /\bdebito\b/.test(p) ? 'Débito' : pay, dt, why })
  }
  return { items, skipped, mode, card: !!card || (mode === 'pos' && !neg) }
}

const shift = (dt, n) => { const [y, m, d] = dt.split('-').map(Number); return iso(new Date(y, m - 1 + +n, Math.min(d, new Date(y, m + +n, 0).getDate()))) }

/**
 * Compara com o que já está no planner. st:
 *   new   entra
 *   have  já importado, ou importado e apagado depois
 *   same  já lançado à mão ou por outro arquivo: mesmo tipo, valor e dia
 *   near  parecido com um lançado à mão em dia próximo, ou com uma conta fixa paga: a pessoa decide
 */
export function review (items, docs) {
  const ids = new Set(items.map(x => x.id)); const saved = []; const has = new Set()
  for (const [id, doc] of Object.entries(docs)) if (/^f-/.test(id)) for (const [k, t] of Object.entries(doc?.tx || {})) { if (ids.has(k)) has.add(k); else if (t) saved.push({ ...t, id: k }) }
  const used = new Set(); const kind = x => x.k === 'e' ? 'e' : 'd'; const cents = x => Math.round(x.v * 100); const gap = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5
  const words = s => plain(s).split(/[^a-z]+/).filter(w => w.length > 3)
  const take = f => { const t = saved.find(t => !used.has(t.id) && f(t)); if (t) used.add(t.id); return t }
  const out = items.map(x => ({ ...x, st: has.has(x.id) ? 'have' : take(t => kind(t) === kind(x) && cents(t) === cents(x) && t.dt === x.dt) ? 'same' : 'new' }))
  for (const x of out) {
    if (x.st !== 'new') continue
    const t = take(t => !t.id.startsWith('im-') && kind(t) === kind(x) && (t.id.startsWith('fx-')
      ? t.dt.slice(0, 7) === x.dt.slice(0, 7) && (cents(t) === cents(x) || words(t.n).some(w => words(x.n).includes(w)))
      : cents(t) === cents(x) && gap(t.dt, x.dt) <= 3))
    if (t) { x.st = 'near'; x.like = { n: t.n, dt: t.dt, v: t.v } }
  }
  return out
}

/** Monta o pedaço que entra no planner, mês a mês. */
export function toDocs (items, order = 0) {
  const add = {}
  items.forEach((x, i) => { const t = { k: x.k, v: x.v, n: x.n, dt: x.dt, o: order + i + 1 }; if (x.k === 'd') Object.assign(t, { c: x.c, p: x.p || 'Débito' }); ((add['f-' + x.dt.slice(0, 7)] ||= { tx: {} }).tx)[x.id] = t })
  return add
}
