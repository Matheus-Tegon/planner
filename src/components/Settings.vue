<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { applyUpdate, backup, onChange, previewUpdate, restore, setPrefs, state } from '../lib/store.js'
import { askPermission, isIos, native, permission, test, upcoming } from '../lib/notify.js'
import { iso } from '../lib/dates.js'
import { widgetStatus } from '../lib/widget.js'
import Sheet from './Sheet.vue'
import Icon from './Icon.vue'
import Areas from './Areas.vue'
import { canUpdate, check, VERSION } from '../lib/updater.js'

const emit = defineEmits(['close', 'update'])
const looking = ref(false)
const upMessage = ref('')
async function look () {
  looking.value = true; upMessage.value = ''
  try { const u = await check({ manual: true }); if (u) emit('update', u); else upMessage.value = 'Você já tem a versão mais nova.' } catch { upMessage.value = 'Não consegui consultar o GitHub. Confira a internet e tente de novo.' }
  looking.value = false
}
const prefs = reactive({ ...state.prefs })
const allowed = ref('granted')
const message = ref('')
const dataMessage = ref('')
const pending = ref(null)
const tick = ref(0)
const all = ref(false)
const stop = onChange(() => tick.value++)
onMounted(async () => { allowed.value = await permission() })
onUnmounted(stop)

const blocked = computed(() => prefs.on && allowed.value === 'denied')
const list = computed(() => { tick.value; return prefs.on ? upcoming() : [] })
const next = computed(() => list.value.slice(0, all.value ? 12 : 3))
const when = d => (iso(d) === iso(new Date()) ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })) + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

async function toggle () {
  message.value = ''
  if (prefs.on) { allowed.value = await askPermission(); if (native() && allowed.value !== 'granted') { if (allowed.value !== 'denied') prefs.on = false } }
  await setPrefs({ ...prefs })
}
const save = () => setPrefs({ ...prefs })
async function runTest () { await test(); message.value = 'Bloqueie a tela. O aviso chega em 10 segundos.' }

async function exportCopy () {
  const name = `planner-${iso(new Date())}.json`
  try {
    if (native()) {
      const { uri } = await Filesystem.writeFile({ path: name, data: backup(), directory: Directory.Cache, encoding: Encoding.UTF8 })
      await Share.share({ files: [uri], title: name })
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' })); a.download = name; a.click()
    }
  } catch (e) { if (!/cancel/i.test(e?.message || '')) dataMessage.value = 'Não consegui salvar a cópia. Tente de novo.' }
}
async function pick (e) { const f = e.target.files[0]; e.target.value = ''; if (f) { dataMessage.value = ''; const text = await f.text(); pending.value = { name: f.name, text, sum: previewUpdate(text) } } }
const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const some = (n, one, many) => `${n} ${n === 1 ? one : many}`
const nothing = s => !s.spends && !s.others && !s.changed
async function confirmUpdate () {
  try { await applyUpdate(pending.value.text); dataMessage.value = 'Pronto, seus dados foram atualizados.' } catch { dataMessage.value = 'Não consegui juntar os dados. Nada foi alterado.' }
  pending.value = null
}
async function confirmRestore () {
  try { await restore(pending.value.text); location.reload() } catch (x) { dataMessage.value = x.message; pending.value = null }
}
</script>

<template>
  <Sheet title="Ajustes" class="settings" @close="emit('close')">
    <h3>Avisos</h3>
    <div class="grp">
      <label class="rw"><span>Avisos no celular</span><input v-model="prefs.on" class="sw" type="checkbox" role="switch" @change="toggle"></label>
      <template v-if="prefs.on">
        <label class="rw"><span>Resumo da manhã</span><input v-model="prefs.morning" type="time" @change="save"></label>
        <label class="rw"><span>O que tem amanhã</span><input v-model="prefs.evening" type="time" @change="save"></label>
        <button v-if="native()" class="rw" @click="runTest"><Icon name="bell" /><span>Testar aviso</span></button>
      </template>
    </div>
    <p v-if="blocked" class="warn" role="alert">Os avisos estão bloqueados. {{ isIos ? 'Abra Ajustes do iPhone, Notificações, Planner, e permita.' : 'Nas configurações do Android, abra Apps, Planner, Notificações, e permita.' }}</p>
    <p v-else-if="message" class="note" role="status">{{ message }}</p>
    <p v-else-if="prefs.on" class="note">Apague um horário para desligar o resumo. Ele só chega quando há algo anotado.</p>

    <template v-if="prefs.on">
      <h3>Próximos avisos</h3>
      <div v-if="next.length" class="grp">
        <div v-for="n in next" :key="n.id" class="rw two-l"><b>{{ n.title }}</b><small>{{ when(n.at) }}</small></div>
        <button v-if="!all && list.length > 3" class="rw" @click="all = true"><span class="link">Ver mais</span></button>
      </div>
      <p v-else class="note">Nenhum por enquanto. Abra as opções de um item e toque em Criar lembrete.</p>
    </template>

    <h3>Suas áreas</h3>
    <Areas />

    <template v-if="widgetStatus">
      <h3>Widget</h3>
      <p class="note">{{ widgetStatus === 'ok' ? 'Pronto para usar. Segure o dedo na Tela de Início, toque em Editar, Adicionar Widget e procure Planner.' : 'O programa usado para instalar o app não deixou o widget ler seus dados. O resto funciona normalmente.' }}</p>
    </template>

    <h3>Seus dados</h3>
    <div v-if="pending" class="ask">
      <template v-if="pending.sum">
        <p v-if="nothing(pending.sum)">Tudo deste arquivo já está no app. Não há nada para juntar.</p>
        <template v-else>
          <p><b>Juntar aos seus dados?</b> Nada do que você já tem será apagado.</p>
          <ul>
            <li v-if="pending.sum.spends">{{ some(pending.sum.spends, 'lançamento novo', 'lançamentos novos') }}<template v-if="pending.sum.total">, {{ money(pending.sum.total) }} em gastos</template></li>
            <li v-if="pending.sum.others">{{ some(pending.sum.others, 'outro item novo', 'outros itens novos') }}</li>
            <li v-if="pending.sum.changed">{{ some(pending.sum.changed, 'informação corrigida', 'informações corrigidas') }}</li>
            <li v-if="pending.sum.kept">{{ some(pending.sum.kept, 'já existe e fica como está', 'já existem e ficam como estão') }}</li>
          </ul>
        </template>
        <button v-if="!nothing(pending.sum)" class="b k" @click="confirmUpdate">Juntar</button>
        <button class="b" @click="pending = null">{{ nothing(pending.sum) ? 'Fechar arquivo' : 'Cancelar' }}</button>
      </template>
      <template v-else>
        <p>Trocar tudo o que está no app por <b>{{ pending.name }}</b>? O que você anotou depois dessa cópia será perdido.</p>
        <button class="b k" @click="confirmRestore">Trocar dados</button>
        <button class="b" @click="pending = null">Cancelar</button>
      </template>
    </div>
    <div v-else class="grp">
      <button class="rw" @click="exportCopy"><Icon name="save" /><span>Salvar cópia</span></button>
      <label class="rw file"><Icon name="open" /><span>Abrir arquivo</span><input type="file" accept=".json,application/json" @change="pick"></label>
    </div>
    <p v-if="dataMessage" class="note" role="status">{{ dataMessage }}</p>
    <p class="note">Ficam só neste celular. Se apagar o app, eles somem. Salve uma cópia de vez em quando.</p>

    <h3>Versão {{ VERSION }}</h3>
    <div v-if="canUpdate" class="grp"><button class="rw" :disabled="looking" @click="look"><Icon name="refresh" /><span>{{ looking ? 'Procurando…' : 'Procurar atualização' }}</span></button></div>
    <p v-if="upMessage" class="note" role="status">{{ upMessage }}</p>
  </Sheet>
</template>

<style scoped>
h3 { margin: 22px 0 8px; font-size: 16px; }
h3:first-child { margin-top: 4px; }
.grp { border-radius: 16px; background: var(--fill); overflow: hidden; }
.rw { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 6px 14px; border: 0; background: none; color: var(--ink); font-size: 16px; font-weight: 700; text-align: left; }
.rw + .rw { border-top: 1px solid var(--line); }
.rw > span:not(.icw) { flex: 1; min-width: 0; }
.rw :deep(.ic) { width: 22px; height: 22px; color: var(--en); }
button.rw:active, .file:active { background: color-mix(in srgb, var(--ink) 8%, transparent); }
.two-l { display: grid; gap: 0; align-content: center; padding-block: 9px; }
.two-l b { overflow-wrap: anywhere; line-height: 1.3; }
.two-l small { font-weight: 500; }
.link { color: var(--en); }
.rw input[type=time] { flex: none; width: 104px; min-height: 40px; padding: 6px 8px; border: 1.5px solid var(--line); border-radius: 10px; background: var(--bg); text-align: center; font-weight: 700; }
.sw { -webkit-appearance: none; appearance: none; flex: none; position: relative; width: 54px; min-height: 32px; height: 32px; padding: 0; margin: 0; border: 0; border-radius: 16px; background: var(--line); transition: background-color .18s; }
.sw::before { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px #0004; transition: translate .18s; }
.sw:checked { background: var(--en); }
.sw:checked::before { translate: 22px 0; }
.file { position: relative; cursor: pointer; }
.file input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; font-size: 0; }
.note { margin-top: 8px; color: var(--soft); font-size: 14px; line-height: 1.45; }
.warn { margin-top: 8px; color: var(--co); font-weight: 700; }
.ask { display: grid; gap: 10px; }
.ask ul { list-style: none; margin: 0; padding: 0; }
.ask li { padding: 10px 0; border-top: 1px solid var(--line); }
</style>
