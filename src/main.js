import { createApp } from 'vue'
import '@fontsource/zen-kaku-gothic-new/latin-500.css'
import '@fontsource/zen-kaku-gothic-new/latin-700.css'
import '@fontsource/zen-kaku-gothic-new/latin-900.css'
import './planner.css'
import './mobile.css'
import './rows.css'
import App from './App.vue'
if (__DEMO__) (await import('./demo.js')).seed()
createApp(App).mount('#app')
if (__DEMO__) (await import('./demo.js')).tour()
