export type LegalSlug = 'terms-of-service' | 'privacy-policy' | 'accessibility'

export interface LegalNavItem {
  label: string
  slug: LegalSlug
  to: string
}
