/** Public yes/no values accepted by attorney application fields. */
export const ATTORNEY_APPLICATION_YES_NO_VALUES = ['yes', 'no'] as const
export type AttorneyApplicationYesNo = (typeof ATTORNEY_APPLICATION_YES_NO_VALUES)[number]

/** Public mediation experience choices accepted by attorney applications. */
export const ATTORNEY_MEDIATION_EXPERIENCE_VALUES = ['none', 'certification', 'practice', 'both'] as const
export type AttorneyMediationExperience = (typeof ATTORNEY_MEDIATION_EXPERIENCE_VALUES)[number]

/** Public certification status choices accepted by the CDFA application form. */
export const CDFA_CERTIFICATION_STATUS_VALUES = [
  'active_cdfa',
  'divorce_financial_advisor',
  'pursuing_certification'
] as const
export type CdfaCertificationStatusValue = (typeof CDFA_CERTIFICATION_STATUS_VALUES)[number]

/** Public divorce client experience choices accepted by the CDFA application form. */
export const CDFA_CLIENT_EXPERIENCE_VALUES = [
  'less_than_1_year',
  '1_to_3_years',
  '3_to_5_years',
  '5_to_10_years',
  '10_plus_years'
] as const
export type CdfaClientExperienceValue = (typeof CDFA_CLIENT_EXPERIENCE_VALUES)[number]

/** Public specialization choices accepted by the CDFA application form. */
export const CDFA_SPECIALIZATION_VALUES = [
  'asset_debt_inventory',
  'retirement_qdros',
  'tax_planning',
  'spousal_support',
  'housing_decisions',
  'post_divorce_planning',
  'business_valuation',
  'equity_compensation'
] as const
export type CdfaSpecializationValue = (typeof CDFA_SPECIALIZATION_VALUES)[number]

/** Public client source choices accepted by the CDFA application form. */
export const CDFA_CLIENT_SOURCE_VALUES = ['existing_clients', 'referrals', 'clients_and_referrals'] as const
export type CdfaClientSourceValue = (typeof CDFA_CLIENT_SOURCE_VALUES)[number]

/** Public consultation interest choices accepted by the CDFA application form. */
export const CDFA_CONSULTATION_INTEREST_VALUES = ['yes', 'no', 'maybe'] as const
export type CdfaConsultationInterestValue = (typeof CDFA_CONSULTATION_INTEREST_VALUES)[number]

/** Public contact method choices accepted by the consult request form. */
export const CONSULT_PREFERRED_CONTACT_METHOD_VALUES = ['email', 'phone', 'text'] as const
export type ConsultPreferredContactMethod = (typeof CONSULT_PREFERRED_CONTACT_METHOD_VALUES)[number]

/** Public best-time-of-day choices accepted by the consult request form. */
export const CONSULT_BEST_TIME_OF_DAY_VALUES = ['morning', 'afternoon', 'evening', 'anytime'] as const
export type ConsultBestTimeOfDay = (typeof CONSULT_BEST_TIME_OF_DAY_VALUES)[number]

/** Contact submission types for public webinar registration forms. */
export const WEBINAR_CONTACT_SUBMISSION_TYPE_VALUES = ['attorney_webinar', 'cdfa_webinar'] as const
export type WebinarContactSubmissionType = (typeof WEBINAR_CONTACT_SUBMISSION_TYPE_VALUES)[number]
