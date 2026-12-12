import type {
  CdfaCertificationStatusValue,
  CdfaClientExperienceValue,
  CdfaClientSourceValue,
  CdfaConsultationInterestValue,
  CdfaSpecializationValue
} from '../contracts/public-form-values.ts'

export {
  CDFA_CERTIFICATION_STATUS_VALUES,
  CDFA_CLIENT_EXPERIENCE_VALUES,
  CDFA_CLIENT_SOURCE_VALUES,
  CDFA_CONSULTATION_INTEREST_VALUES,
  CDFA_SPECIALIZATION_VALUES
} from '../contracts/public-form-values.ts'
export type {
  CdfaCertificationStatusValue,
  CdfaClientExperienceValue,
  CdfaClientSourceValue,
  CdfaConsultationInterestValue,
  CdfaSpecializationValue
} from '../contracts/public-form-values.ts'

/**
 * Normalized request body submitted to the Solagree portal CDFA application endpoint.
 */
export interface CdfaApplicationSubmissionPayload {
  name: string
  company: string
  email: string
  phone: string
  smsOptIn?: boolean | null
  address: string
  certificationStatus: CdfaCertificationStatusValue
  certificationNumber: string
  clientExperience: CdfaClientExperienceValue
  serviceArea: string
  specializations: CdfaSpecializationValue[]
  adrNetworks: string
  clientSource: CdfaClientSourceValue
  consultationInterest: CdfaConsultationInterestValue
  termsAccepted: boolean
  termsVersion: string
  termsUrl: string
}

export interface CdfaApplicationApiResponse {
  applicationId: string
  status: 'pending'
}

export interface CdfaApplicationApiErrorResponse {
  error: true
  message: string
}
