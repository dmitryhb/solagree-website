import { expect, test } from 'vitest'
import { attorneyMediationOptions, attorneyYesNoOptions } from '../app/data/attorney-application'
import {
  cdfaCertificationStatusOptions,
  cdfaClientExperienceOptions,
  cdfaClientSourceOptions,
  cdfaConsultationInterestOptions,
  cdfaSpecializationOptions
} from '../app/data/cdfa-application'
import { consultBestTimeOfDayOptions, consultPreferredContactMethodOptions } from '../app/data/consult-request'
import { attorneyWebinarRegistrationContent, cdfaWebinarRegistrationContent } from '../app/data/webinar-registration'
import { ATTORNEY_MEDIATION_EXPERIENCE_VALUES, ATTORNEY_YES_NO_ANSWERS } from '../shared/types/attorney-application'
import {
  CDFA_CERTIFICATION_STATUS_VALUES,
  CDFA_CLIENT_EXPERIENCE_VALUES,
  CDFA_CLIENT_SOURCE_VALUES,
  CDFA_CONSULTATION_INTEREST_VALUES,
  CDFA_SPECIALIZATION_VALUES
} from '../shared/types/cdfa-application'
import { CONSULT_BEST_TIMES_OF_DAY, CONSULT_PREFERRED_CONTACT_METHODS } from '../shared/types/consult-request'

test('attorney application options match the published values in order', () => {
  expect(attorneyYesNoOptions.map(option => option.value)).toEqual(ATTORNEY_YES_NO_ANSWERS)
  expect(attorneyMediationOptions.map(option => option.value)).toEqual(ATTORNEY_MEDIATION_EXPERIENCE_VALUES)
})

test('CDFA application options match the published values in order', () => {
  expect(cdfaCertificationStatusOptions.map(option => option.value)).toEqual(CDFA_CERTIFICATION_STATUS_VALUES)
  expect(cdfaClientExperienceOptions.map(option => option.value)).toEqual(CDFA_CLIENT_EXPERIENCE_VALUES)
  expect(cdfaClientSourceOptions.map(option => option.value)).toEqual(CDFA_CLIENT_SOURCE_VALUES)
  expect(cdfaConsultationInterestOptions.map(option => option.value)).toEqual(CDFA_CONSULTATION_INTEREST_VALUES)
  expect(cdfaSpecializationOptions.map(option => option.value)).toEqual(CDFA_SPECIALIZATION_VALUES)
})

test('consult request options match the published values in order', () => {
  expect(consultPreferredContactMethodOptions.map(option => option.value)).toEqual(CONSULT_PREFERRED_CONTACT_METHODS)
  expect(consultBestTimeOfDayOptions.map(option => option.value)).toEqual(CONSULT_BEST_TIMES_OF_DAY)
})

test('each webinar page uses its audience-specific submission type', () => {
  expect(attorneyWebinarRegistrationContent.submissionType).toBe('attorney_webinar')
  expect(cdfaWebinarRegistrationContent.submissionType).toBe('cdfa_webinar')
})
