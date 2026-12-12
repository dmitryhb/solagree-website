import { legalPages } from '~/data/legal-page-content'
import type { LegalSlug } from '~/types/legal'

/**
 * Type guard for validating route params against configured legal page slugs.
 */
export const isLegalSlug = (slug: string): slug is LegalSlug => slug in legalPages
