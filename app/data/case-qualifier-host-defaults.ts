import type { CaseQualifierCtaActionId, CaseQualifierHostRuntimeConfig } from '~/types/case-qualifier'

const defaultCaseQualifierCtaTargets = {
  'solagree-consult': {
    href: '/book-a-solagree-consult'
  }
} as const satisfies Record<CaseQualifierCtaActionId, { href: string }>

export const defaultCaseQualifierHostRuntimeConfig = {
  hostId: 'solagree-case-qualifier',
  mode: 'standalone',
  display: {
    showShellHeader: true,
    showInstructions: true,
    headingLevel: 1
  },
  analytics: {
    enabled: true,
    namespace: 'solagree.case_qualifier'
  },
  bridge: {
    postMessage: false
  },
  ctas: defaultCaseQualifierCtaTargets
} as const satisfies CaseQualifierHostRuntimeConfig
