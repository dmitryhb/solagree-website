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
}, {
  files: ['app/{data,types,utils}/**/*'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [{
        regex: /^(?:(?:~~|@@)\/app\/|(?:~|@)\/|(?:\.\.?\/)+(?:app\/)?|\/app\/)(?:composables|services)(?:\/|$)/.source,
        message: 'Data, types, and utilities must not depend on composables or services.'
      }]
    }]
  }
})
