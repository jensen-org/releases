import { createApp } from 'vue'
import App from './App.vue'
import { startConsent } from './lib/consent'
import './style.css'

createApp(App).mount('#app')
startConsent(document)
