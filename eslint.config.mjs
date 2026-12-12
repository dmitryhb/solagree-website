import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  ignores: [
    '.nuxt/**',
    '.output/**',
    'dist/**',
    'node_modules/**'
  ],
  rules: {
    '@typescript-eslint/no-dynamic-delete': 'off',
    'no-control-regex': 'off',
    'vue/attributes-order': 'off',
    'vue/no-v-html': 'error',
    'vue/require-default-prop': 'off'
  }
})
