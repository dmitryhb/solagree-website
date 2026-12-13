import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig, defineProject } from 'vitest/config'

const resolve = {
  alias: {
    '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
    '~': fileURLToPath(new URL('./app', import.meta.url))
  }
}
const testDefaults = {
  environment: 'jsdom',
  setupFiles: ['./tests/vitest.setup.ts']
}

const unit = defineProject({
  plugins: [vue()],
  resolve,
  test: {
    ...testDefaults,
    name: 'unit',
    include: ['./tests/**/*.test.ts']
  }
})

// Run the Nuxt client-only branches, including the two suites also covered by unit.
const clientFlags = defineProject({
  plugins: [vue(), {
    name: 'analytics-client-compile-flags',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('/node_modules/')) return
      return { code: code.replace(/import\.meta\.client\b/g, 'true').replace(/import\.meta\.server\b/g, 'false'), map: null }
    }
  }],
  resolve,
  define: { 'import.meta.client': 'true', 'import.meta.server': 'false' },
  test: {
    ...testDefaults,
    name: 'client-flags',
    include: [
      './tests/analytics-lifecycle.client.spec.ts',
      './tests/daily-analytics-attempt.test.ts',
      './tests/quiz-host-event-sequence.client.test.ts',
      './tests/initial-consult-quiz.client.spec.ts'
    ]
  }
})

export default defineConfig({
  test: { projects: [unit, clientFlags] }
})
