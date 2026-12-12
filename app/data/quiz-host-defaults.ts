import type { QuizCtaActionId, QuizHostRuntimeConfig } from '~/types/quiz'

const defaultQuizCtaTargets = {
  'solagree-consult': {
    href: '/book-a-solagree-consult'
  }
} as const satisfies Record<QuizCtaActionId, { href: string }>

export const defaultQuizHostRuntimeConfig = {
  hostId: 'solagree-quiz',
  mode: 'standalone',
  display: {
    showShellHeader: true,
    showExplainer: true
  },
  analytics: {
    enabled: true,
    namespace: 'solagree.quiz'
  },
  bridge: {
    postMessage: false
  },
  ctas: defaultQuizCtaTargets
} as const satisfies QuizHostRuntimeConfig
