import assert from 'node:assert/strict'
import test from 'node:test'

import consultVectors from '../shared/contracts/cases/co-branded-consult.json' with { type: 'json' }
import templateVectors from '../shared/contracts/cases/co-branded-template.json' with { type: 'json' }
import phoneVectors from '../shared/contracts/cases/phones.json' with { type: 'json' }
import {
  createCoBrandedConsultRequestPayload,
  type CoBrandedConsultRequestFormValues
} from '../shared/co-branded-consult-request.ts'
import { resolveCoBrandedPageTemplateId } from '../shared/co-branded-page-variant.ts'
import { US_PHONE_PATTERN, US_PHONE_PATTERN_WITH_COUNTRY_CODE } from '../app/utils/phone-pattern.ts'

for (const { name, pageType, referralCode, sourceUrl, formValues, expectedPayload, expectedClientError } of consultVectors.cases) {
  test(`builds co-branded payload: ${name}`, () => {
    assert.ok(pageType === 'standard' || pageType === 'cdfa')
    const values = formValues as CoBrandedConsultRequestFormValues
    const options = { pageType, referralCode, sourceUrl } as const

    if (expectedClientError !== undefined) {
      assert.equal(expectedPayload, undefined)
      assert.throws(() => createCoBrandedConsultRequestPayload(values, options), {
        message: expectedClientError
      })
    } else {
      assert.deepEqual(createCoBrandedConsultRequestPayload(values, options), expectedPayload)
    }
  })
}

for (const { name, templateId, pageType, expectedTemplateId } of templateVectors) {
  test(`resolves Website template: ${name}`, () => {
    assert.ok(pageType === 'standard' || pageType === 'cdfa')
    assert.equal(resolveCoBrandedPageTemplateId(templateId, pageType), expectedTemplateId)
  })
}

const phonePatterns = [
  ['domestic', US_PHONE_PATTERN],
  ['withCountryCode', US_PHONE_PATTERN_WITH_COUNTRY_CODE]
] as const

for (const [variant, pattern] of phonePatterns) {
  // HTML pattern matches the complete value with Unicode sets.
  const expression = new RegExp(`^(?:${pattern})$`, 'v')

  for (const vector of phoneVectors) {
    test(`matches Website phone pattern (${variant}): ${vector.name}`, () => {
      assert.equal(expression.test(vector.input), vector[variant].websiteMatches)
    })
  }
}
