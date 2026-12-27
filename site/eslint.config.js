import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', '.vite-ssg-temp', '.wrangler', 'node_modules', 'test-results', 'playwright-report', '.lighthouseci'] },
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  { files: ['src/pages/*.vue'], rules: { 'vue/multi-word-component-names': 'off' } },
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },
)
