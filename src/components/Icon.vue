<script setup>
import { icon } from '../lib/icons.js'
defineProps({ name: String })
</script>
<template><span class="icw" v-html="icon(name)"></span></template>
