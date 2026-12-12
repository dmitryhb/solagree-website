const formSubmissionServer = {
  port: 3116,
  // Build once and serve the compiled fixture without a Nuxt/Vite watcher.
  command: 'npm exec vite -- build --config tests/form-submission-vite.config.ts && npm exec vite -- preview --config tests/form-submission-vite.config.ts --host 127.0.0.1 --port 3116 --strictPort',
  timeout: 30_000,
  workers: 1
}
const formSubmissionSpec = 'form-submission-lifecycle.e2e.spec.ts'

export const e2eSuites = {
  'app-shell': {
    spec: 'app-shell.e2e.spec.ts',
    port: 3198,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3198',
    readyPath: '/',
    outputDir: '/tmp/solagree-app-shell-playwright-results',
    channel: 'chrome'
  },
  'case-qualifier': {
    spec: 'case-qualifier.e2e.spec.ts',
    port: 3106,
    command: 'npm exec nuxt -- dev --host 127.0.0.1 --port 3106',
    readyPath: '/quiz',
    outputDir: '/tmp/solagree-case-qualifier-playwright-results',
    channel: 'chrome'
  },
  'co-branded-page-layout': {
    spec: 'co-branded-page-layout.e2e.spec.ts',
    port: 3158,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3158',
    env: 'NUXT_PUBLIC_PORTAL_API_BASE_URL=http://portal.fixture',
    readyPath: '/',
    outputDir: '/tmp/hir-613-co-branded-layout-results',
    testTimeout: 120_000,
    channel: 'chrome',
    deviceScaleFactor: 2
  },
  'deployment-analytics': {
    spec: 'deployment-analytics.e2e.spec.ts',
    port: 3199,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3199',
    env: 'NUXT_PUBLIC_DEPLOYMENT_ENVIRONMENT=staging NUXT_PUBLIC_GA_MEASUREMENT_ID=',
    readyPath: '/',
    outputDir: '/tmp/solagree-deployment-analytics-results',
    channel: 'chrome'
  },
  'form-submission': {
    ...formSubmissionServer,
    spec: formSubmissionSpec,
    channel: 'chrome'
  },
  'google-analytics': {
    spec: 'google-analytics.e2e.spec.ts',
    port: 3197,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3197',
    env: 'NUXT_PUBLIC_GA_MEASUREMENT_ID=G-HIR607LOCAL',
    readyPath: '/',
    outputDir: '/tmp/solagree-google-analytics-playwright-results',
    reuseExistingServer: true,
    channel: 'chrome'
  },
  'initial-consult-booking': {
    spec: 'initial-consult-booking.e2e.spec.ts',
    port: 3104,
    command: 'npm exec vite -- --config tests/e2e-vite.config.ts --host 127.0.0.1 --port 3104',
    timeout: 30_000,
    channel: 'chrome'
  },
  'phone-validation': {
    spec: 'phone-validation.e2e.spec.ts',
    port: 3116,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3116',
    env: 'NUXT_PUBLIC_PORTAL_API_BASE_URL=http://127.0.0.1:3116',
    timeout: 30_000,
    channel: 'chrome'
  },
  'portal-transport': {
    ...formSubmissionServer,
    spec: [formSubmissionSpec, 'portal-api-transport.e2e.spec.ts']
  },
  resources: {
    spec: 'resources-layout.e2e.spec.ts',
    port: 3105,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3105',
    timeout: 30_000,
    channel: 'chrome'
  },
  webinars: {
    spec: 'webinar-catalog.e2e.spec.ts',
    port: 3025,
    command: 'npm exec nuxt dev -- --host 127.0.0.1 --port 3025',
    readyPath: '/',
    outputDir: '/tmp/solagree-webinars-playwright-results',
    reuseExistingServer: true,
    channel: 'chrome'
  }
}
