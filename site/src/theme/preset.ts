import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

export const jensenPreset = definePreset(Aura, {
  semantic: {
    primary: Object.fromEntries(
      ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map((step) => [step, 'var(--blue)']),
    ),
    colorScheme: {
      light: {
        primary: { color: 'var(--blue)', contrastColor: 'var(--panel)', hoverColor: 'var(--ink)', activeColor: 'var(--ink)' },
      },
    },
    focusRing: { width: '2px', style: 'solid', color: 'var(--blue-on-dark)', offset: '3px' },
    formField: { borderRadius: 'var(--radius-button)' },
    content: { borderRadius: 'var(--radius-pane)' },
  },
})
