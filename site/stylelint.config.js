export default {
  extends: ['stylelint-config-recommended-vue'],
  plugins: ['stylelint-declaration-strict-value'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla'],
    'scale-unlimited/declaration-strict-value': [['/color$/', 'fill', 'stroke'], { ignoreValues: ['currentColor', 'transparent', 'inherit', 'none', '/^color-mix\\(/'] }],
    'at-rule-no-unknown': [true, { ignoreAtRules: ['custom-media'] }],
    'media-query-no-invalid': null,
    'no-descending-specificity': null,
  },
  overrides: [{ files: ['src/styles/tokens.css'], rules: { 'color-no-hex': null, 'function-disallowed-list': null, 'scale-unlimited/declaration-strict-value': null } }],
}
