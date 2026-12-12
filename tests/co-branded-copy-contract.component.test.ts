import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import CoBrandedPageRenderer from '../app/components/co-branded/CoBrandedPageRenderer.vue'
import SiteButton from '../app/components/SiteButton.vue'
import fixture from '../shared/contracts/cases/co-branded-copy.json'
import type { CoBrandedPagePublicConfig } from '../shared/types/co-branded-page'

const nestedCopy = '.pricing-card, details'

const readText = (root: Element, omitNestedCopy = false): string[] => {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const copy: string[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (omitNestedCopy && node.parentElement?.closest(nestedCopy)) continue
    // Collapse HTML indentation while preserving punctuation and nonbreaking spaces.
    const text = node.textContent?.replace(/[ \t\r\n\f]+/g, ' ').replace(/^ | $/g, '')
    if (text) copy.push(text)
  }
  return copy
}

const readSections = (page: Element) => Array.from(page.children, (section) => {
  const name = section.getAttribute('aria-labelledby')
    ?? section.getAttribute('aria-label')
    ?? section.tagName.toLowerCase()

  const plans = Array.from(section.querySelectorAll('.pricing-card'), plan => readText(plan))
  const faqs = Array.from(section.querySelectorAll('details'), faq => readText(faq))
  return {
    section: name,
    copy: readText(section, true),
    ...(plans.length ? { plans } : {}),
    ...(faqs.length ? { faqs } : {})
  }
})

const templateIds = {
  standard: 'solagree-basic-v1',
  cdfa: 'cdfa-basic-v1'
} as const

const { currentYear, ...partner } = fixture.input

for (const pageType of ['standard', 'cdfa'] as const) {
  for (const mode of ['page', 'embed'] as const) {
    it(`matches the ${pageType} ${mode} copy contract by section`, () => {
      vi.setSystemTime(new Date(`${currentYear}-06-15T12:00:00Z`))
      const config: CoBrandedPagePublicConfig = {
        ...partner,
        pageType,
        templateId: templateIds[pageType]
      }

      try {
        const wrapper = mount(CoBrandedPageRenderer, {
          props: { config, mode },
          global: {
            components: { SiteButton },
            stubs: { CoBrandedConsultModal: true }
          }
        })
        try {
          const actual = readSections(wrapper.get('article.co-branded-page').element)
          const expected = fixture.variants[pageType].filter(section => mode === 'page' || section.section !== 'footer')

          expect(actual.map(section => section.section)).toEqual(expected.map(section => section.section))
          expected.forEach((section, index) => {
            expect(actual[index], section.section).toEqual(section)
          })
        } finally {
          wrapper.unmount()
        }
      } finally {
        vi.useRealTimers()
      }
    })
  }
}
