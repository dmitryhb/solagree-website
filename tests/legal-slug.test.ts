import { describe, expect, it } from 'vitest'
import { isLegalSlug, legalPages } from '../app/data/legal-pages'

describe('legal route slugs', () => {
  it('accepts each configured page and rejects an unknown slug', () => {
    for (const slug of Object.keys(legalPages)) {
      expect(isLegalSlug(slug)).toBe(true)
    }
    expect(isLegalSlug('unknown-legal-page')).toBe(false)
  })
})
