import type { StateOption } from '~/types/us-state'
import { US_STATE_OPTIONS } from '../../shared/contracts/us-states.ts'

export const stateOptions = US_STATE_OPTIONS.map(({ code, name }) => ({ label: name, value: code })) satisfies readonly StateOption[]
