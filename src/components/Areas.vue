<script setup>
import { reactive } from 'vue'
import { AREAS } from '../lib/areas.js'
import { patchDoc, state } from '../lib/store.js'

const names = reactive(Object.fromEntries(Object.keys(AREAS).map(k => [k, state.docs.cfg?.goals?.[k] || ''])))
const save = k => patchDoc('cfg', { goals: { [k]: names[k].trim() || null } })
</script>

<template>
  <div class="areas">
    <label v-for="(name, k) in AREAS" :key="k" :class="k"><i></i><input v-model="names[k]" :placeholder="name" :aria-label="'Área: ' + name" maxlength="32" @change="save(k)"></label>
  </div>
</template>

<style scoped>
.areas { display: grid; gap: 8px; width: 100%; }
label { display: flex; align-items: center; gap: 12px; }
i { width: 14px; height: 14px; border-radius: 4px; background: var(--c); flex: none; }
input { flex: 1; min-width: 0; min-height: 48px; box-sizing: border-box; border: 1.5px solid var(--line); border-radius: 12px; padding: 0 12px; background: var(--bg); font-size: 16px; }
</style>
