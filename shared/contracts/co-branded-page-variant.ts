/** Supported co-branded page variants. */
export const PARTNER_CO_BRANDED_PAGE_TYPES = ['standard', 'cdfa'] as const

/** Co-branded page variant stored independently per partner account. */
export type PartnerCoBrandedPageType = (typeof PARTNER_CO_BRANDED_PAGE_TYPES)[number]

/** Narrows public input to a supported co-branded page discriminator. */
export const isPartnerCoBrandedPageType = (value: unknown): value is PartnerCoBrandedPageType => {
  return typeof value === 'string'
    && PARTNER_CO_BRANDED_PAGE_TYPES.includes(value as PartnerCoBrandedPageType)
}

/** Supported co-branded page template identifiers. */
export const PARTNER_CO_BRANDED_PAGE_TEMPLATE_IDS = ['solagree-basic-v1', 'cdfa-basic-v1'] as const

/** Co-branded page template identifier accepted by the portal editor and render contract. */
export type PartnerCoBrandedPageTemplateId = (typeof PARTNER_CO_BRANDED_PAGE_TEMPLATE_IDS)[number]

/** Default template assigned to each independently stored co-branded page variant. */
export const PARTNER_CO_BRANDED_PAGE_TEMPLATE_ID_BY_TYPE = {
  standard: 'solagree-basic-v1',
  cdfa: 'cdfa-basic-v1'
} as const satisfies Record<PartnerCoBrandedPageType, PartnerCoBrandedPageTemplateId>

/** Valid template choices for each co-branded page variant. */
export const PARTNER_CO_BRANDED_PAGE_TEMPLATE_IDS_BY_TYPE = {
  standard: ['solagree-basic-v1'],
  cdfa: ['cdfa-basic-v1']
} as const satisfies Record<PartnerCoBrandedPageType, readonly PartnerCoBrandedPageTemplateId[]>

/**
 * Returns the template compatible with the supplied page type. This makes a
 * preview resilient to an unsaved, stale, or malformed template value.
 */
export const resolvePartnerCoBrandedPageTemplateId = (
  _templateId: unknown,
  pageType: PartnerCoBrandedPageType
): PartnerCoBrandedPageTemplateId => {
  return PARTNER_CO_BRANDED_PAGE_TEMPLATE_ID_BY_TYPE[pageType]
}
