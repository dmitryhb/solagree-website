import type {
  AttorneyApplicationYesNo as AttorneyYesNoAnswer,
  AttorneyMediationExperience as AttorneyMediationExperienceValue
} from '../contracts/public-form-values.ts'

export {
  ATTORNEY_APPLICATION_YES_NO_VALUES as ATTORNEY_YES_NO_ANSWERS,
  ATTORNEY_MEDIATION_EXPERIENCE_VALUES
} from '../contracts/public-form-values.ts'
export type {
  AttorneyApplicationYesNo as AttorneyYesNoAnswer,
  AttorneyMediationExperience as AttorneyMediationExperienceValue
} from '../contracts/public-form-values.ts'

/**
 * Normalized request body submitted to the Solagree portal attorney application endpoint.
 */
export interface AttorneyApplicationSubmissionPayload {
  name: string
  company: string
  email: string
  phone: string
  smsOptIn?: boolean | null
  address: string
  barStates: string[]
  licenseNumbers: string[]
  initialLicensureYear: string
  goodStanding: AttorneyYesNoAnswer
  disciplinaryFinding: AttorneyYesNoAnswer
  disciplinaryExplanation: string
  mediationExperience: AttorneyMediationExperienceValue
  neutralInterest: AttorneyYesNoAnswer
  adrNetworks: string
  consultationInterest: AttorneyYesNoAnswer
  termsAccepted: boolean
  termsVersion: string
  termsUrl: string
}

export interface AttorneyApplicationApiResponse {
  applicationId: string
  status: 'pending'
}

export interface AttorneyApplicationApiErrorResponse {
  error: true
  message: string
}
