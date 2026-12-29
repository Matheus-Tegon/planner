<script setup>
import { ref } from 'vue'
import { restore, setPrefs } from '../lib/store.js'
import { askPermission, native } from '../lib/notify.js'
import Areas from './Areas.vue'

const emit = defineEmits(['done'])
const step = ref('data')
const error = ref('')
async function pick (e) {
  const file = e.target.files[0]
  if (!file) return
  error.value = ''
  try { await restore(await file.text()); step.value = 'alerts' } catch (x) { error.value = x.message }
  e.target.value = ''
}
async function allow () {
  const p = await askPermission()
  await setPrefs({ on: p === 'granted' || !native() })
  emit('done')
}
</script>

<template>
  <main class="welcome">
    <template v-if="step === 'data'">
      <h1>Planner 2027</h1>
      <p>Seu ano em metas por trimestre, hábitos, tarefas e dinheiro. Tudo o que você escrever fica só neste celular.</p>
      <button class="b k" @click="step = 'areas'">Começar</button>
      <label class="b">Já tenho uma cópia<input type="file" accept=".json,application/json" @change="pick"></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </template>
    <template v-else-if="step === 'areas'">
      <h1>O que importa para você em 2027?</h1>
      <p>O planner tem quatro áreas. Troque os nomes ou deixe como estão. Dá para mudar depois em Ajustes.</p>
      <Areas />
      <button class="b k" @click="step = 'alerts'">Continuar</button>
    </template>
    <template v-else>
      <h1>Posso te avisar?</h1>
      <p>Você recebe um aviso um dia antes, outro de manhã e outro 30 minutos antes do que marcar. Funciona sem internet.</p>
      <button class="b k" @click="allow">Ativar avisos</button>
      <button class="b" @click="emit('done')">Agora não</button>
    </template>
  </main>
</template>

<style scoped>
.welcome { min-height: 100dvh; box-sizing: border-box; background: var(--bg); padding: calc(env(safe-area-inset-top) + 72px) 28px calc(env(safe-area-inset-bottom) + 28px); display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
p { max-width: 38ch; font-size: 18px; margin-bottom: 8px; }
.b { width: 100%; max-width: 340px; box-sizing: border-box; text-align: center; min-height: 52px; display: grid; place-items: center; }
input[type=file] { position: absolute; opacity: 0; width: 1px; height: 1px; }
.error { color: var(--co); font-weight: 700; }
</style>
