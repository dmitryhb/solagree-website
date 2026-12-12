import { defaultCaseQualifierHostRuntimeConfig } from '~/data/case-qualifier-host-defaults'
import type {
  CaseQualifierCtaActionId,
  CaseQualifierHostConfigInput,
  CaseQualifierHostRuntimeConfig,
  CaseQualifierResultViewModel
} from '~/types/case-qualifier'
import {
  resolveHostConfig,
  resolveHostResultView
} from '~/utils/host-integration'
import type { HostConfigAdapter } from '~/types/host-integration'

const caseQualifierHostConfigAdapter: HostConfigAdapter<
  CaseQualifierHostRuntimeConfig['mode'],
  CaseQualifierHostRuntimeConfig['display'],
  CaseQualifierCtaActionId
> = {
  defaults: defaultCaseQualifierHostRuntimeConfig
}

/**
 * Merges runtime qualifier host config with optional host overrides.
 */
export const resolveCaseQualifierHostConfig = (
  runtimeConfig?: CaseQualifierHostConfigInput,
  overrides?: CaseQualifierHostConfigInput
): CaseQualifierHostRuntimeConfig => {
  return resolveHostConfig(caseQualifierHostConfigAdapter, runtimeConfig, overrides)
}

/**
 * Applies host-specific CTA overrides to a qualifier result view model.
 */
export const resolveCaseQualifierResultViewForHost = (
  result: CaseQualifierResultViewModel,
  hostConfig: CaseQualifierHostRuntimeConfig
): CaseQualifierResultViewModel => {
  return resolveHostResultView(result, hostConfig.ctas)
}
