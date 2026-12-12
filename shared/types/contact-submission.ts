import type { WebinarContactSubmissionType } from '../contracts/public-form-values.ts'

export type { WebinarContactSubmissionType } from '../contracts/public-form-values.ts'

/**
 * Normalized request body submitted to the Solagree portal contact submissions endpoint.
 */
export interface ContactSubmissionPayload {
  name: string
  email: string
  message: string
  phone?: string | null
  smsOptIn?: boolean | null
  sourceUrl?: string | null
}

/**
 * Normalized request body submitted from public webinar registration forms.
 */
export interface WebinarRegistrationSubmissionPayload {
  submissionType: WebinarContactSubmissionType
  businessEmail: string
  firstName: string
  lastName: string
  companyName?: string | null
  state: string
  sourceUrl?: string | null
}

export interface ContactSubmissionApiResponse {
  ok: true
  submissionId: string
}

export interface ContactSubmissionApiErrorResponse {
  error: true
  message: string
}
