<script setup>
import { computed, ref } from 'vue'
import Sheet from './Sheet.vue'
import { install, postpone, VERSION } from '../lib/updater.js'

const props = defineProps({ update: Object, prepare: Function })
const emit = defineEmits(['close'])
const box = ref(null)
const busy = ref(false)
const percent = ref(0)
const error = ref('')
const apkReady = ref(false)
const how = computed(() => ({
  inside: 'Leva poucos segundos e seus dados continuam aqui.',
  apk: 'O Android vai pedir para instalar. Seus dados continuam aqui.',
  computer: 'Esta versão precisa ser instalada pelo computador, por cima da atual. Não apague o app, para não perder seus dados.'
})[props.update.kind])

async function go () {
  busy.value = true; error.value = ''; percent.value = 0
  try {
    await props.prepare()
    await install(props.update, p => { percent.value = p })
    apkReady.value = props.update.kind === 'apk'
  } catch (e) { console.error(e); error.value = 'Não consegui atualizar. Confira a internet e tente de novo.' }
  busy.value = false
}
function later () { postpone(props.update.version); box.value.close() }
</script>

<template>
  <Sheet ref="box" class="update" :title="`Versão ${update.version} disponível`" :locked="busy" @close="emit('close')">
    <p class="s">Você está na {{ VERSION }}. {{ how }}</p>
    <p v-if="update.notes" class="notes">{{ update.notes }}</p>
    <p v-if="apkReady" class="s" role="status">Se a instalação não abriu, permita instalar apps do Planner e toque em Atualizar de novo.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template #foot>
      <div v-if="busy" role="status"><progress :value="percent" max="100"></progress><p class="s">Baixando, {{ percent }}%</p></div>
      <a v-if="update.kind === 'computer'" class="b k" :href="update.page" target="_blank" rel="noopener">Ver no GitHub</a>
      <button v-else class="b k" :disabled="busy" @click="go">{{ busy ? 'Atualizando…' : 'Atualizar' }}</button>
      <button class="b" :disabled="busy" @click="later">Depois</button>
    </template>
  </Sheet>
</template>

<style scoped>
.notes { white-space: pre-line; border-top: 1px solid var(--line); margin-top: 14px; padding-top: 14px; overflow-wrap: anywhere; }
progress { width: 100%; height: 10px; accent-color: var(--en); }
.error { color: var(--co); font-weight: 700; margin-top: 12px; }
</style>
