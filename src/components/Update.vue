<script setup>
import { computed, onMounted, ref } from 'vue'
import { install, postpone, VERSION } from '../lib/updater.js'

const props = defineProps({ update: Object, prepare: Function })
const emit = defineEmits(['close'])
const box = ref(null)
const busy = ref(false)
const percent = ref(0)
const error = ref('')
const apkReady = ref(false)
onMounted(() => box.value.showModal())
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
  <dialog ref="box" class="update" aria-labelledby="upT" @cancel="e => busy && e.preventDefault()" @close="emit('close')">
    <h2 id="upT">Versão {{ update.version }} disponível</h2>
    <p class="s">Você está na {{ VERSION }}. {{ how }}</p>
    <p v-if="update.notes" class="notes">{{ update.notes }}</p>
    <div v-if="busy" role="status"><progress :value="percent" max="100"></progress><p class="s">Baixando, {{ percent }}%</p></div>
    <p v-if="apkReady" class="s" role="status">Se a instalação não abriu, permita instalar apps do Planner e toque em Atualizar de novo.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <a v-if="update.kind === 'computer'" class="b k" :href="update.page" target="_blank" rel="noopener">Ver no GitHub</a>
    <button v-else class="b k" :disabled="busy" @click="go">{{ busy ? 'Atualizando…' : 'Atualizar' }}</button>
    <button class="b" :disabled="busy" @click="later">Depois</button>
  </dialog>
</template>

<style scoped>
.update { box-sizing: border-box; }
.update[open] { display: grid; gap: 12px; }
.notes { white-space: pre-line; max-height: 34vh; overflow: auto; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 12px 0; overflow-wrap: anywhere; }
progress { width: 100%; height: 10px; accent-color: var(--en); }
a.b { text-align: center; text-decoration: none; box-sizing: border-box; }
.b:disabled { opacity: .55; }
.error { color: var(--co); font-weight: 700; }
</style>
