<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { applyUpdate, backup, onChange, previewUpdate, restore, setPrefs, state } from '../lib/store.js'
import { askPermission, isIos, native, permission, test, upcoming } from '../lib/notify.js'
import { iso } from '../lib/dates.js'
import { widgetStatus } from '../lib/widget.js'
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
const box = ref(null)
const prefs = reactive({ ...state.prefs })
const allowed = ref('granted')
const message = ref('')
const pending = ref(null)
const tick = ref(0)
const stop = onChange(() => tick.value++)
onMounted(async () => { box.value.showModal(); allowed.value = await permission() })
onUnmounted(stop)

const blocked = computed(() => prefs.on && allowed.value === 'denied')
const list = computed(() => { tick.value; return prefs.on ? upcoming() : [] })
const next = computed(() => list.value.slice(0, 6))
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
  } catch (e) { if (!/cancel/i.test(e?.message || '')) message.value = 'Não consegui salvar a cópia. Tente de novo.' }
}
async function pick (e) { const f = e.target.files[0]; e.target.value = ''; if (f) { message.value = ''; const text = await f.text(); pending.value = { name: f.name, text, sum: previewUpdate(text) } } }
const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const some = (n, one, many) => `${n} ${n === 1 ? one : many}`
const nothing = s => !s.spends && !s.others && !s.changed
async function confirmUpdate () {
  try { await applyUpdate(pending.value.text); message.value = 'Pronto, seus dados foram atualizados.' } catch { message.value = 'Não consegui juntar os dados. Nada foi alterado.' }
  pending.value = null
}
async function confirmRestore () {
  try { await restore(pending.value.text); location.reload() } catch (x) { message.value = x.message; pending.value = null }
}
</script>

<template>
  <dialog ref="box" class="settings" aria-labelledby="setT" @close="$emit('close')">
    <h2 id="setT">Ajustes</h2>
    <label class="row"><span>Avisos no celular</span><input v-model="prefs.on" type="checkbox" @change="toggle"></label>
    <p v-if="blocked" class="warn" role="alert">Os avisos estão bloqueados. {{ isIos ? 'Abra Ajustes do iPhone, Notificações, Planner, e permita.' : 'Nas configurações do Android, abra Apps, Planner, Notificações, e permita.' }}</p>
    <template v-if="prefs.on">
      <label class="row"><span>Resumo da manhã</span><input v-model="prefs.morning" type="time" @change="save"></label>
      <label class="row"><span>O que tem amanhã</span><input v-model="prefs.evening" type="time" @change="save"></label>
      <p class="s">Apague o horário para desligar um resumo. Ele só chega quando há algo anotado.</p>
      <button v-if="native()" class="b" @click="runTest">Testar aviso</button>
      <h3>Próximos avisos</h3>
      <ul v-if="next.length"><li v-for="n in next" :key="n.id"><b>{{ n.title }}</b><span class="s">{{ when(n.at) }}</span></li></ul>
      <p v-else class="s">Nenhum por enquanto. Use o ícone de calendário ao lado de um item para criar um lembrete.</p>
    </template>
    <h3>Suas áreas</h3>
    <Areas />
    <template v-if="widgetStatus">
      <h3>Widget</h3>
      <p class="s">{{ widgetStatus === 'ok' ? 'Pronto para usar. Segure o dedo na Tela de Início, toque em Editar, Adicionar Widget e procure Planner.' : 'O programa usado para instalar o app não deixou o widget ler seus dados. O resto funciona normalmente.' }}</p>
    </template>
    <h3>Cópia dos dados</h3>
    <p class="s">Seus dados ficam só neste celular. Se apagar o app, eles somem. Salve uma cópia de vez em quando.</p>
    <div v-if="pending?.sum" class="ask">
      <p v-if="nothing(pending.sum)">Tudo deste arquivo já está no app. Não há nada para juntar.</p>
      <template v-else>
        <p><b>Juntar aos seus dados?</b> Nada do que você já tem será apagado.</p>
        <ul>
          <li v-if="pending.sum.spends">{{ some(pending.sum.spends, 'lançamento novo', 'lançamentos novos') }}<span v-if="pending.sum.total" class="s">{{ money(pending.sum.total) }} em gastos</span></li>
          <li v-if="pending.sum.others">{{ some(pending.sum.others, 'outro item novo', 'outros itens novos') }}</li>
          <li v-if="pending.sum.changed">{{ some(pending.sum.changed, 'informação corrigida', 'informações corrigidas') }}</li>
          <li v-if="pending.sum.kept">{{ some(pending.sum.kept, 'já existe e fica como está', 'já existem e ficam como estão') }}</li>
        </ul>
      </template>
      <div class="two-b"><button class="b" @click="pending = null">{{ nothing(pending.sum) ? 'Fechar arquivo' : 'Cancelar' }}</button><button v-if="!nothing(pending.sum)" class="b k" @click="confirmUpdate">Juntar</button></div>
    </div>
    <div v-else-if="pending" class="ask">
      <p>Trocar tudo o que está no app por <b>{{ pending.name }}</b>? O que você anotou depois dessa cópia será perdido.</p>
      <div class="two-b"><button class="b" @click="pending = null">Cancelar</button><button class="b k" @click="confirmRestore">Trocar dados</button></div>
    </div>
    <div v-else class="two-b"><button class="b" @click="exportCopy">Salvar cópia</button><label class="b">Abrir arquivo<input type="file" accept=".json,application/json" @change="pick"></label></div>
    <p v-if="message" role="status">{{ message }}</p>
    <h3>Versão {{ VERSION }}</h3>
    <button v-if="canUpdate" class="b" :disabled="looking" @click="look">{{ looking ? 'Procurando…' : 'Procurar atualização' }}</button>
    <p v-if="upMessage" class="s" role="status">{{ upMessage }}</p>
    <button class="b k close" @click="box.close()">Fechar</button>
  </dialog>
</template>

<style scoped>
.settings { box-sizing: border-box; }
.settings[open] { display: grid; gap: 12px; }
.settings > * { min-width: 0; }
h3 { margin-top: 12px; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 44px; font-weight: 700; }
.row input[type=checkbox] { width: 28px; height: 28px; accent-color: var(--en); }
.row input[type=time] { min-height: 44px; border: 1.5px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--bg); width: 120px; box-sizing: border-box; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: grid; padding: 8px 0; border-bottom: 1px solid var(--line); }
.two-b { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
label.b { text-align: center; cursor: pointer; }
input[type=file] { position: absolute; opacity: 0; width: 1px; height: 1px; }
.warn { color: var(--co); font-weight: 700; }
.ask { display: grid; gap: 10px; }
.close { margin-top: 8px; }
</style>
