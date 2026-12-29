<script setup>
import { computed, reactive, ref, shallowRef } from 'vue'
import { importDocs, state, undoImport } from '../lib/store.js'
import { openStatement, prepare } from '../lib/importer.js'
import { complete, FIELDS, merchant, toDocs } from '../lib/statement.js'
import { CAT, PAY } from '../lib/money.js'
import { isIos } from '../lib/notify.js'
import { parse } from '../lib/dates.js'
import Sheet from './Sheet.vue'
import Icon from './Icon.vue'

const emit = defineEmits(['close', 'month'])
const sheet = ref(null)
const step = ref('pick')
const error = ref('')
const busy = ref(false)
const file = shallowRef(null)
const name = ref('')
const result = shallowRef(null)
const last = ref(state.prefs.lastImport || null)
const opt = reactive({ g: true, entrada: !+state.docs.cfg?.renda, fatura: false, resgate: false, outIs: undefined, pay: 'Débito' })
const off = reactive({}); const near = reactive({}); const cats = reactive({}); const cols = reactive({})

// No iPhone, "octet-stream" deixa escolher qualquer arquivo e pula o menu de fotos. No Android, sem filtro: cada app dá um tipo diferente ao CSV.
const accept = isIos ? 'application/octet-stream,text/csv,text/plain,.csv,.xlsx,.ofx,.txt' : undefined
const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const day = (d, year) => parse(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }).replace(/\./g, '')
const some = (n, one, many) => `${n} ${n === 1 ? one : many}`
const total = l => l.reduce((n, x) => n + Math.round(x.v * 100), 0) / 100

function analyze () {
  result.value = prepare(file.value, state.docs, { outIs: opt.outIs ?? file.value.outIs })
  for (const o of [off, near]) for (const k in o) delete o[k]
}
async function pick (e) {
  const f = e.target.files[0]; e.target.value = ''
  if (!f) return
  error.value = ''; busy.value = true
  try {
    if (f.size > 20e6) throw Object.assign(new Error('Este arquivo é grande demais. Exporte um período menor.'), { friendly: true })
    file.value = await openStatement(new Uint8Array(await f.arrayBuffer())); name.value = f.name; opt.outIs = undefined
    for (const k in cats) delete cats[k]
    if (file.value.ok) { analyze(); opt.pay = result.value.card ? 'Cartão 1' : 'Débito'; step.value = 'review' } else askColumns()
  } catch (x) { error.value = x.friendly ? x.message : 'Não consegui ler este arquivo. Baixe de novo em CSV, Excel ou OFX.' }
  busy.value = false
}

/* colunas */
const wide = computed(() => Math.max(0, ...file.value.rows.slice(0, 60).map(r => r.length)))
const show = c => c instanceof Date ? c.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : String(c ?? '')
const columns = computed(() => {
  const { rows, map } = file.value; const body = rows.slice(map.header + 1, map.header + 40)
  return Array.from({ length: wide.value }, (_, i) => { const head = map.header >= 0 && show(rows[map.header][i]); const ex = show(body.map(r => r[i]).find(x => x !== '' && x !== undefined && x !== null)).slice(0, 24); return { i, label: (head || `Coluna ${i + 1}`) + (ex ? `, ex.: ${ex}` : '') } })
})
const ASK = ['date', 'text', 'value', 'cat']
function askColumns () {
  for (const k in cols) delete cols[k]
  const c = file.value.map.cols
  for (const k of ASK) cols[k] = c[k] ?? ''
  step.value = 'columns'
}
const ready = computed(() => cols.date !== '' && cols.text !== '' && cols.value !== '' && new Set([cols.date, cols.text, cols.value]).size === 3)
function useColumns () {
  const { map } = file.value; const c = {}
  for (const k of ASK) if (cols[k] !== '') c[k] = cols[k]
  for (const k of ['kind', 'id', 'pay', 'inst', 'more']) if (map.cols[k] !== undefined && !Object.values(c).includes(map.cols[k])) c[k] = map.cols[k]
  file.value = { ...file.value, map: { ...map, cols: c }, ok: true }
  analyze(); step.value = 'review'
}

/* conferência */
const fresh = computed(() => result.value.items.filter(x => x.st === 'new'))
const group = x => x.why || x.k
const of = g => fresh.value.filter(x => group(x) === g)
const alike = computed(() => result.value.items.filter(x => x.st === 'near'))
const saved = computed(() => result.value.items.filter(x => x.st === 'have' || x.st === 'same').length)
const places = computed(() => {
  const by = new Map()
  for (const x of of('d')) { const k = merchant(x.n) || x.n; const p = by.get(k) || { k, n: x.n, c: x.c, items: [] }; p.items.push(x); by.set(k, p) }
  // Primeiro o que precisa de atenção: sem categoria conhecida, do maior para o menor
  return [...by.values()].map(p => ({ ...p, v: total(p.items) })).sort((a, b) => (b.c === 'outros') - (a.c === 'outros') || b.v - a.v)
})
const EXTRA = [
  ['g', 'Guardado', 'Só soma na reserva a partir de 28/12/2026.'],
  ['entrada', 'Entradas', +state.docs.cfg?.renda ? 'Seu salário já está no Resumo. Ligue só para somar outras.' : 'Salário, Pix recebidos e estornos.'],
  ['fatura', 'Pagamento de fatura', 'Ligue se não for importar a fatura, para não contar em dobro.'],
  ['resgate', 'Resgates', 'Dinheiro seu que voltou para a conta.']
]
const extras = computed(() => EXTRA.map(([k, t, s]) => ({ k, t, s, items: of(k) })).filter(x => x.items.length))
const chosen = computed(() => [
  ...places.value.filter(p => !off[p.k]).flatMap(p => p.items),
  ...extras.value.filter(x => opt[x.k]).flatMap(x => x.items),
  ...alike.value.filter(x => near[x.id])
])
const spends = computed(() => chosen.value.filter(x => x.k === 'd'))
const span = computed(() => { const d = spends.value.map(x => x.dt).sort(); const [a, b] = [d[0], d.at(-1)]; return a === b ? 'em ' + day(a, true) : `de ${day(a, a.slice(0, 4) !== b.slice(0, 4))} a ${day(b, true)}` })
const canFlip = computed(() => result.value.mode !== 'type')
function flip () { opt.outIs = result.value.mode === 'neg' ? 'pos' : 'neg'; analyze() }

const done = ref(0)
async function confirm () {
  busy.value = true
  const items = chosen.value.map(x => ({ ...x, c: cats[merchant(x.n) || x.n] || x.c, p: x.p || opt.pay }))
  try { done.value = await importDocs(name.value, toDocs(items, Date.now())); last.value = state.prefs.lastImport; step.value = 'done' } catch { error.value = 'Não consegui gravar no celular. Tente de novo.' }
  busy.value = false
}
const month = computed(() => chosen.value.map(x => x.dt).sort().at(-1)?.slice(0, 7))
const doneMonth = ref('')
async function go () { doneMonth.value = month.value; await confirm() }
function see () { emit('month', doneMonth.value); sheet.value.close() }
async function undo () { const n = await undoImport(); last.value = null; step.value = 'pick'; error.value = `Importação desfeita. ${some(n, 'lançamento saiu', 'lançamentos saíram')}.` }
</script>

<template>
  <Sheet ref="sheet" title="Importar extrato" class="imp" @close="emit('close')">
    <template v-if="step === 'pick'">
      <p>Abra o extrato do banco, a fatura do cartão ou uma planilha sua. Você confere tudo antes de entrar.</p>
      <label class="b k wide file"><Icon name="open" />{{ busy ? 'Lendo…' : 'Escolher arquivo' }}<input type="file" :accept="accept" :disabled="busy" aria-label="Escolher arquivo" @change="pick"></label>
      <p v-if="error" class="note strong" role="status">{{ error }}</p>
      <p class="note">Aceita CSV, Excel (.xlsx) e OFX. O arquivo é lido aqui no aparelho e não é enviado a ninguém.</p>
      <h3>De um banco</h3>
      <p class="note">No app ou no site do banco, abra o extrato ou a fatura e procure por Exportar ou Baixar.</p>
      <h3>De uma planilha sua</h3>
      <p class="note">Uma linha por gasto, com as colunas Data, Descrição e Valor. Se tiver Categoria, ela também é usada.</p>
      <template v-if="last">
        <h3>Última importação</h3>
        <div class="grp">
          <div class="rw two-l"><b>{{ last.name }}</b><small>{{ some(last.ids.length, 'lançamento', 'lançamentos') }} em {{ new Date(last.at).toLocaleDateString('pt-BR') }}</small></div>
          <button class="rw" @click="undo"><Icon name="trash" /><span>Desfazer importação</span></button>
        </div>
      </template>
    </template>

    <template v-else-if="step === 'columns'">
      <p>Diga o que é cada coluna de <b>{{ name }}</b>.</p>
      <label v-for="k in ASK" :key="k" class="fld">{{ FIELDS[k] }}{{ k === 'cat' ? ' (opcional)' : '' }}
        <select v-model="cols[k]"><option value="">{{ k === 'cat' ? 'Não tem' : 'Escolher' }}</option><option v-for="c in columns" :key="c.i" :value="c.i">{{ c.label }}</option></select>
      </label>
    </template>

    <template v-else-if="step === 'review'">
      <div v-if="fresh.length || alike.length" class="sum"><b>{{ money(total(spends)) }}</b><span>{{ some(spends.length, 'gasto', 'gastos') }}<template v-if="spends.length">, {{ span }}</template></span></div>
      <p v-if="!result.items.length" class="note strong">Nenhuma linha com data e valor. Confira se as colunas estão certas.</p>
      <p v-else-if="!fresh.length && !alike.length" class="note strong">Tudo deste arquivo já está no planner.</p>
      <p v-if="saved && (fresh.length || alike.length)" class="note">{{ some(saved, 'lançamento já estava', 'lançamentos já estavam') }} no planner e {{ saved === 1 ? 'fica' : 'ficam' }} como {{ saved === 1 ? 'está' : 'estão' }}.</p>

      <template v-if="alike.length">
        <h3>Parecem repetidos</h3>
        <p class="note lead">Marque só os que são outro gasto.</p>
        <div class="grp">
          <label v-for="x in alike" :key="x.id" class="rw ck2"><input v-model="near[x.id]" type="checkbox"><span><b>{{ x.n }}, {{ money(x.v) }}</b><small>{{ day(x.dt) }}. Você já lançou {{ x.like.n }}, {{ money(x.like.v) }}, em {{ day(x.like.dt) }}.</small></span></label>
        </div>
      </template>

      <template v-if="extras.length">
        <h3>Incluir também</h3>
        <div class="grp">
          <label v-for="x in extras" :key="x.k" class="rw"><span><b>{{ x.t }}, {{ money(total(x.items)) }}</b><small>{{ x.s }}</small></span><input v-model="opt[x.k]" class="sw" type="checkbox" role="switch"></label>
        </div>
      </template>

      <template v-if="places.length">
        <label class="fld">Pago com<select v-model="opt.pay"><option v-for="p in PAY" :key="p">{{ p }}</option></select></label>
        <p class="note">Vale para os gastos em que o arquivo não diz.</p>
        <h3>Confira as categorias</h3>
        <p class="note lead">Desmarque o que não quer trazer. Na próxima vez, o planner repete suas escolhas.</p>
        <div class="grp">
          <div v-for="p in places" :key="p.k" class="place" :class="{ no: off[p.k] }">
            <label class="ck2"><input type="checkbox" :checked="!off[p.k]" @change="off[p.k] = !$event.target.checked"><span><b>{{ p.n }}</b><small>{{ p.items.length === 1 ? day(p.items[0].dt) : some(p.items.length, 'gasto', 'gastos') }}</small></span><b>{{ money(p.v) }}</b></label>
            <select :value="cats[p.k] || p.c" :disabled="off[p.k]" :aria-label="'Categoria de ' + p.n" @change="cats[p.k] = $event.target.value"><option v-for="(c, k) in CAT" :key="k" :value="k">{{ c[0] }}</option></select>
          </div>
        </div>
      </template>

      <h3>Algo errado?</h3>
      <div class="grp">
        <button v-if="canFlip" class="rw" @click="flip"><Icon name="move" /><span>Trocar gastos por entradas</span></button>
        <button class="rw" @click="askColumns"><Icon name="edit" /><span>Escolher as colunas</span></button>
        <button class="rw" @click="step = 'pick'"><Icon name="open" /><span>Abrir outro arquivo</span></button>
      </div>
      <p v-if="result.skipped" class="note">{{ some(result.skipped, 'linha sem data ou valor ficou', 'linhas sem data ou valor ficaram') }} de fora, como saldos e títulos.</p>
      <p v-if="error" class="note strong" role="alert">{{ error }}</p>
    </template>

    <template v-else>
      <p class="ok" role="status">{{ some(done, 'lançamento entrou', 'lançamentos entraram') }} no planner.</p>
      <p class="note">Em Dinheiro, use as setas para ver os outros meses.</p>
      <button class="b wide" @click="undo">Desfazer importação</button>
    </template>

    <template v-if="step !== 'pick'" #foot>
      <button v-if="step === 'columns'" class="b k wide" :disabled="!ready" @click="useColumns">Continuar</button>
      <button v-else-if="step === 'review'" class="b k wide" :disabled="!chosen.length || busy" @click="go">{{ chosen.length ? `Importar ${some(chosen.length, 'lançamento', 'lançamentos')}` : 'Nada para importar' }}</button>
      <button v-else class="b k wide" @click="see">Ver gastos</button>
    </template>
  </Sheet>
</template>

<style scoped>
.file { position: relative; display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 16px; width: 100%; cursor: pointer; }
.b.k.file:active { background: color-mix(in srgb, var(--en) 82%, var(--ink)); }
.file :deep(.ic) { width: 22px; height: 22px; color: var(--on); }
.strong { color: var(--ink); font-weight: 700; }
.lead { margin: 0 0 8px; }
.fld { display: grid; gap: 6px; margin-top: 16px; font-weight: 700; }
.fld select { width: 100%; min-width: 0; }
.sum { display: grid; }
.sum b { font-size: 34px; line-height: 1.15; }
.sum span { color: var(--soft); }
.rw small, .ck2 small { display: block; color: var(--soft); font-size: 14px; font-weight: 500; line-height: 1.35; }
.ck2 { display: flex; align-items: center; gap: 12px; font-size: 16px; }
.ck2 > span { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.3; }
.ck2 > b { white-space: nowrap; }
.ck2 input { flex: none; width: 24px; height: 24px; min-height: 24px; margin: 0; accent-color: var(--en); }
.rw.ck2 { padding-block: 10px; }
.place { padding: 12px 14px; }
.place + .place { border-top: 1px solid var(--line); }
.place select { width: calc(100% - 36px); min-width: 0; margin: 4px 0 0 36px; font-size: 16px; }
.place.no .ck2 > span, .place.no .ck2 > b { opacity: .5; text-decoration: line-through; }
.ok { font-size: 20px; font-weight: 700; }
.ok ~ .b { margin-top: 16px; }
</style>
