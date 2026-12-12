export const US_PHONE_PATTERN = String.raw`\(?\d{3}\)?[.\s\-]?\d{3}[.\s\-]?\d{4}`
export const US_PHONE_PATTERN_WITH_COUNTRY_CODE = String.raw`(?:\+?1[.\s\-]?)?` + US_PHONE_PATTERN
export const US_PHONE_TITLE = 'Use a 10-digit US phone number, e.g. 415-555-1234.'
