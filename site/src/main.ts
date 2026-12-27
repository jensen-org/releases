import '@fontsource/geist/latin-400.css'
import '@fontsource/geist/latin-500.css'
import '@fontsource/geist/latin-600.css'
import '@fontsource/geist-mono/latin-400.css'
import '@fontsource/geist-mono/latin-500.css'
import '@fontsource/geist-mono/latin-600.css'
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/fira-code/latin-400.css'
import '@fontsource/fira-code/latin-500.css'
import '@fontsource/fira-code/latin-600.css'
import './styles/base.css'
import PrimeVue from 'primevue/config'
import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import { routes } from './routes'
import { jensenPreset } from './theme/preset'

export const createApp = ViteSSG(App, { routes, scrollBehavior: (to) => (to.hash ? { el: to.hash, top: 60 } : { top: 0 }) }, ({ app }) => {
  app.use(PrimeVue, { theme: { preset: jensenPreset, options: { darkModeSelector: false, cssLayer: false } } })
})
