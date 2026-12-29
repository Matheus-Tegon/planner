<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { App as Phone } from '@capacitor/app'
import { startPlanner, template } from './planner.js'
import { host } from './lib/host.js'
import { load, onChange, settled, state } from './lib/store.js'
import { flushSchedule, onOpen, reschedule, rescheduleSoon } from './lib/notify.js'
import { flushWidget, syncWidget, syncWidgetSoon } from './lib/widget.js'
import { iso } from './lib/dates.js'
import Settings from './components/Settings.vue'
import Welcome from './components/Welcome.vue'
import Update from './components/Update.vue'
import Import from './components/Import.vue'
import { check, markHealthy } from './lib/updater.js'

const planner = ref(null)
const welcome = ref(false)
const settings = ref(false)
const importing = ref(false)
const opened = iso(new Date())
const update = ref(null)
let engine, pendingOpen

const look = () => check().then(u => { if (u && !settings.value && !importing.value) update.value = u }).catch(() => {}) // sem internet: tenta na próxima abertura
const showUpdate = u => { settings.value = false; update.value = u }
/** Grava o que estiver sendo digitado antes de trocar de versão. */
async function prepare () { engine?.save(); await new Promise(resolve => setTimeout(resolve, 150)); await settled() }
async function startImport () { await prepare(); settings.value = false; importing.value = true }
function back ({ canGoBack }) {
  const open = document.querySelector('dialog[open]')
  if (open) { if (open.dispatchEvent(new Event('cancel', { cancelable: true }))) open.close() } else if (canGoBack) history.back()
  else Phone.minimizeApp()
}

function open ({ url = '#dia', day }) {
  if (!engine) { pendingOpen = { url, day }; return }
  settings.value = importing.value = false
  if (url === '#dia' && day) engine.openDay(day)
  else engine.go(url.slice(1))
}

async function start () {
  welcome.value = false
  await nextTick()
  engine = startPlanner(host)
  document.getElementById('cfg').addEventListener('click', () => { settings.value = true })
  planner.value.addEventListener('click', e => { if (e.target.closest('[data-importar]')) startImport() })
  if (pendingOpen) setTimeout(() => open(pendingOpen), 60)
  onChange(() => { rescheduleSoon(); syncWidgetSoon() })
  reschedule(); syncWidget()
}

onMounted(async () => {
  planner.value.innerHTML = template
  onOpen(open)
  Phone.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) return setTimeout(() => { flushSchedule(); flushWidget() }, 80)
    // Virou o dia com o app aberto em segundo plano: recarrega para cair em hoje.
    if (iso(new Date()) !== opened) location.reload()
    else { reschedule(); syncWidget(); look() }
  })
  Phone.addListener('backButton', back)
  await load()
  if (Object.keys(state.docs).length || localStorage.getItem('started')) start()
  else welcome.value = true
  await nextTick()
  markHealthy()
  if (!welcome.value) look()
})
const begin = () => { localStorage.setItem('started', '1'); start() }
</script>

<template>
  <div ref="planner" v-show="!welcome"></div>
  <Welcome v-if="welcome" @done="begin" />
  <Settings v-if="settings" @close="settings = false" @update="showUpdate" @importar="startImport" />
  <Import v-if="importing" @close="importing = false" @month="m => engine.openMonth(m)" />
  <Update v-if="update" :update="update" :prepare="prepare" @close="update = null" />
</template>
