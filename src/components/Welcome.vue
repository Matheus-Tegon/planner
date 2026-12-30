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
    <div class="cover" aria-hidden="true"><div class="page">27<i></i><i></i><i></i></div></div>
    <div class="body">
      <template v-if="step === 'data'">
        <h1>Planner 2027</h1>
        <p>Seu ano em metas por trimestre, hábitos, tarefas e dinheiro. Tudo o que você escrever fica só neste celular.</p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="go"><button class="b k" @click="step = 'areas'">Começar</button>
          <label class="b">Já tenho uma cópia<input type="file" accept=".json,application/json" @change="pick"></label></div>
      </template>
      <template v-else-if="step === 'areas'">
        <h1>O que importa para você em 2027?</h1>
        <p>O planner tem quatro áreas. Troque os nomes ou deixe como estão. Dá para mudar depois em Ajustes.</p>
        <Areas />
        <div class="go"><button class="b k" @click="step = 'alerts'">Continuar</button></div>
      </template>
      <template v-else>
        <h1>Posso te avisar?</h1>
        <p>Você recebe um aviso um dia antes, outro de manhã e outro 30 minutos antes do que marcar. Funciona sem internet.</p>
        <div class="go"><button class="b k" @click="allow">Ativar avisos</button>
          <button class="b" @click="emit('done')">Agora não</button></div>
      </template>
      <p class="mark">Feito por Tellaz</p>
    </div>
  </main>
</template>

<style scoped>
.welcome { min-height: 100dvh; box-sizing: border-box; display: flex; flex-direction: column; background: var(--bg); }
.cover { flex: none; display: grid; place-items: end center; height: calc(env(safe-area-inset-top) + 190px); background: var(--desk); overflow: hidden; }
.page { position: relative; width: 128px; height: 132px; display: grid; place-items: center; border-radius: 16px 16px 0 0; background: var(--bg); color: var(--ink); font-size: 72px; font-weight: 900; letter-spacing: -.04em; line-height: 1; }
.page i { position: absolute; left: 100%; width: 22px; height: 28px; border-radius: 0 8px 8px 0; background: var(--en); top: 20px; }
.page i + i { background: var(--co); top: 54px; }
.page i + i + i { background: var(--fi); top: 88px; }
.body { flex: 1; display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 520px; margin: 0 auto; box-sizing: border-box; padding: 28px 24px calc(env(safe-area-inset-bottom) + 20px); }
h1 { font-size: 28px; }
p { font-size: 17px; max-width: 40ch; }
.go { display: grid; gap: 10px; margin-top: auto; padding-top: 16px; }
.go .b { min-height: 54px; }
label { position: relative; }
input[type=file] { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; font-size: 0; }
.error { color: var(--co); font-weight: 700; }
.body .mark { padding: 0; }
</style>
