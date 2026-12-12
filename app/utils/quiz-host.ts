import { defaultQuizHostRuntimeConfig } from '~/data/quiz-host-defaults'
import type {
  QuizCtaActionId,
  QuizHostConfigInput,
  QuizHostRuntimeConfig,
  QuizResultViewModel
} from '~/types/quiz'
import {
  resolveHostConfig,
  resolveHostResultView
} from '~/utils/host-integration'
import type { HostConfigAdapter } from '~/types/host-integration'

const quizHostConfigAdapter: HostConfigAdapter<
  QuizHostRuntimeConfig['mode'],
  QuizHostRuntimeConfig['display'],
  QuizCtaActionId
> = {
  defaults: defaultQuizHostRuntimeConfig
}

/**
 * Merges runtime quiz host config with optional per-embed overrides.
 */
export const resolveQuizHostConfig = (
  runtimeConfig?: QuizHostConfigInput,
  overrides?: QuizHostConfigInput
): QuizHostRuntimeConfig => {
  return resolveHostConfig(quizHostConfigAdapter, runtimeConfig, overrides)
}

/**
 * Applies host-specific CTA overrides to a quiz result view model.
 */
export const resolveQuizResultViewForHost = (
  result: QuizResultViewModel,
  hostConfig: QuizHostRuntimeConfig
): QuizResultViewModel => {
  return resolveHostResultView(result, hostConfig.ctas)
}
