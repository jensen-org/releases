import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const square = { padding: 0, resizeOptions: { fit: 'contain' as const, background: 'black' } }

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { sizes: [512], ...square },
    apple: { sizes: [180], ...square },
  },
  images: ['icons/jensen-app-icon.png'],
})
