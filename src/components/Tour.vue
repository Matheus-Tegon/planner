<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { placeCard, STEPS } from '../lib/tour.js'

// Escurece a tela e deixa clara só a parte explicada. Quem abriu decide o que gravar quando termina.
const props = defineProps({ show: { type: Function, required: true } })
const emit = defineEmits(['done'])
const phone = matchMedia('(max-width:820px),(max-height:500px) and (pointer:coarse)').matches
const steps = STEPS.filter(s => phone || s.only !== 'mob')
const box = ref(null); const card = ref(null); const title = ref(null)
const i = ref(0); const hole = ref(null); const top = ref(0); const ready = ref(false)
const step = computed(() => steps[i.value])
const text = computed(() => (!phone && step.value.dd) || step.value.d)
const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

function targets () {
  const sel = (!phone && step.value.desk) || step.value.sel
  if (!sel) return []
  // Vírgula é ordem de preferência: usa o primeiro que existir na tela
  for (const s of sel.split(',')) { const l = [...document.querySelectorAll(s.trim())].filter(e => e.getBoundingClientRect().width); if (l.length) return step.value.all ? l : l.slice(0, 1) }
  return []
}
function measure () {
  if (!box.value) return
  const css = getComputedStyle(box.value); const safe = { top: parseFloat(css.paddingTop) || 0, bottom: parseFloat(css.paddingBottom) || 0 }
  const area = { top: safe.top + 12, bottom: innerHeight - safe.bottom - 12 }
  const l = targets().map(e => e.getBoundingClientRect())
  if (l.length) {
    const p = 6; const x1 = Math.max(4, Math.min(...l.map(r => r.left)) - p); const x2 = Math.min(innerWidth - 4, Math.max(...l.map(r => r.right)) + p)
    const y1 = Math.max(4, Math.min(...l.map(r => r.top)) - p); const y2 = Math.min(innerHeight - 4, Math.max(...l.map(r => r.bottom)) + p)
    hole.value = { top: y1, bottom: y2, left: x1, width: x2 - x1, height: y2 - y1 }
  } else hole.value = null
  top.value = placeCard(hole.value, card.value?.offsetHeight || 220, area)
}
const covers = () => hole.value && top.value < hole.value.bottom && top.value + (card.value?.offsetHeight || 0) > hole.value.top
async function open (n) {
  i.value = n
  const s = step.value
  if (s.v) props.show(s.v, s.z)
  await nextTick(); await frame()
  const [el] = targets()
  if (el?.closest('#main')) el.scrollIntoView({ block: 'center', behavior: 'instant' }); else scrollTo(0, 0)
  await frame()
  measure()
  // Tela baixa: sobe o destaque até o cabeçalho, para sobrar espaço embaixo
  for (let n = 0; n < 2 && el?.closest('#main') && covers(); n++) { scrollBy({ top: hole.value.top - (document.getElementById('head').getBoundingClientRect().bottom + 6), behavior: 'instant' }); await frame(); measure() }
  ready.value = true
  title.value?.focus({ preventScroll: true })
}
const end = () => emit('done')
const next = () => i.value < steps.length - 1 ? open(i.value + 1) : end()
const prev = () => i.value ? open(i.value - 1) : null
function key (e) { if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev() }
// Esc no computador pula. O botão voltar do Android volta um passo.
const cancel = e => { e.preventDefault(); if (e.isTrusted || !i.value) end(); else prev() }

onMounted(() => { box.value.showModal(); addEventListener('resize', measure); open(0) })
onBeforeUnmount(() => removeEventListener('resize', measure))
</script>

<template>
  <dialog ref="box" class="tour" aria-labelledby="tour-t" aria-describedby="tour-d" @cancel="cancel" @keydown="key">
    <div class="ring" :class="{ none: !hole }" :style="hole ? { top: hole.top + 'px', left: hole.left + 'px', width: hole.width + 'px', height: hole.height + 'px' } : {}" aria-hidden="true"></div>
    <section ref="card" class="card" :class="{ ready }" :style="{ top: top + 'px' }">
      <div class="bar1"><span>{{ i + 1 }} de {{ steps.length }}</span><button v-if="i < steps.length - 1" @click="end">Pular tutorial</button></div>
      <h2 id="tour-t" ref="title" tabindex="-1">{{ step.t }}</h2>
      <p id="tour-d">{{ text }}</p>
      <div class="go2"><button v-if="i" class="b" @click="prev">Voltar</button><button class="b k" @click="next">{{ i === steps.length - 1 ? 'Concluir' : i ? 'Avançar' : 'Começar' }}</button></div>
    </section>
  </dialog>
</template>

<style scoped>
dialog.tour, dialog.tour[open] { position: fixed; inset: 0; display: block; box-sizing: border-box; width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px); border-radius: 0; background: none; box-shadow: none; overflow: hidden; translate: none; transition: none; }
dialog.tour:not([open]) { display: none; }
dialog.tour::backdrop { background: none; }
.ring { position: absolute; border-radius: 16px; box-shadow: 0 0 0 2px #fff, 0 0 0 200vmax #0a1211c7; transition: top .22s, left .22s, width .22s, height .22s; pointer-events: none; }
.ring.none { top: 50%; left: 50%; width: 0; height: 0; box-shadow: 0 0 0 200vmax #0a1211c7; }
.card { position: absolute; left: 50%; translate: -50% 0; box-sizing: border-box; width: min(420px, calc(100vw - 24px)); padding: 10px 18px 18px; border-radius: 18px; background: var(--bg); color: var(--ink); opacity: 0; transition: top .22s, opacity .15s; }
.card.ready { opacity: 1; }
.bar1 { display: flex; align-items: center; justify-content: space-between; min-height: 44px; color: var(--soft); font-size: 14px; font-weight: 700; }
.bar1 button { min-height: 44px; margin-right: -8px; padding: 0 8px; border: 0; background: none; color: var(--en); font-size: 15px; font-weight: 700; }
.card h2 { font-size: 21px; line-height: 1.25; outline: none; }
.card p { margin-top: 6px; font-size: 16px; line-height: 1.45; }
.go2 { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px; margin-top: 16px; }
@media (max-height: 500px) { .card { width: min(620px, calc(100vw - 24px)); padding: 2px 18px 12px; } .go2 { margin-top: 10px; } }
@media (prefers-reduced-motion: reduce) { .ring, .card { transition: none; } }
</style>
