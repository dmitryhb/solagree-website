import type { CoBrandedPageType } from '../co-branded-page-variant'
import type { ConsultBestTimeOfDay, ConsultPreferredContactMethod } from '../contracts/public-form-values.ts'

export {
  CONSULT_PREFERRED_CONTACT_METHOD_VALUES as CONSULT_PREFERRED_CONTACT_METHODS,
  CONSULT_BEST_TIME_OF_DAY_VALUES as CONSULT_BEST_TIMES_OF_DAY
} from '../contracts/public-form-values.ts'
export type { ConsultBestTimeOfDay, ConsultPreferredContactMethod } from '../contracts/public-form-values.ts'

export const CONSULT_TYPES = ['initial', 'attorney'] as const

export type ConsultType = (typeof CONSULT_TYPES)[number]

/**
 * Public quiz answer snapshot sent with a consult request for portal-side intake context.
 */
export interface ConsultRequestQuizAnswer {
  questionId: string
  question: string
  value: string | string[]
  answerLabels: string[]
}

/**
 * Normalized request body submitted to the Solagree portal consult request endpoint.
 */
export interface ConsultRequestSubmissionPayload {
  firstName?: string | null
  lastName?: string | null
  spouseFirstName?: string | null
  spouseLastName?: string | null
  fullName?: string | null
  email: string
  phone?: string | null
  smsOptIn?: boolean | null
  state?: string | null
  preferredContactMethod?: ConsultPreferredContactMethod | null
  bestTimeOfDay?: ConsultBestTimeOfDay | null
  consultType: ConsultType
  coBrandedPageType?: CoBrandedPageType | null
  referralCode?: string | null
  sourceUrl?: string | null
  quizAnswers?: ConsultRequestQuizAnswer[] | null
}

export interface ConsultRequestApiResponse {
  ok: true
  requestId: string
}

export interface ConsultRequestApiErrorResponse {
  error: true
  message: string
}
