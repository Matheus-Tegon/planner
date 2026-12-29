<script setup>
import { onMounted, ref } from 'vue'
import { swipeToClose } from '../lib/sheet.js'
import Icon from './Icon.vue'

const props = defineProps({ title: String, locked: Boolean })
const emit = defineEmits(['close'])
const box = ref(null)
const id = 's' + Math.random().toString(36).slice(2, 8)
onMounted(() => { swipeToClose(box.value, { locked: () => props.locked }); box.value.showModal() })
defineExpose({ close: () => box.value.close() })
</script>

<template>
  <dialog ref="box" :aria-labelledby="id" @cancel="e => locked && e.preventDefault()" @close="emit('close')">
    <header class="shh"><i class="grab"></i><h2 :id="id" tabindex="-1" autofocus>{{ title }}</h2><button class="ib" aria-label="Fechar" :disabled="locked" @click="box.close()"><Icon name="x" /></button></header>
    <div class="shb"><slot /></div>
    <footer v-if="$slots.foot" class="shf"><slot name="foot" /></footer>
  </dialog>
</template>
