import { flushPromises, mount } from '@vue/test-utils'
import { computed, onMounted, reactive, watch } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import type { ProfessionalTermsAvailability } from '#shared/types/professional-terms'
import ApplicationSelectField from '~/components/application/ApplicationSelectField.vue'
import ApplicationTextField from '~/components/application/ApplicationTextField.vue'
import AttorneyApplicationBarStatesFieldset from '~/components/attorney/AttorneyApplicationBarStatesFieldset.vue'
import AttorneyApplicationForm from '~/components/attorney/AttorneyApplicationForm.vue'
import AttorneyApplicationLicenseFieldset from '~/components/attorney/AttorneyApplicationLicenseFieldset.vue'
import CdfaApplicationForm from '~/components/cdfa/CdfaApplicationForm.vue'
import CdfaApplicationSpecializationsFieldset from '~/components/cdfa/CdfaApplicationSpecializationsFieldset.vue'
import FormSmsOptInField from '~/components/form/SmsOptInField.vue'
import FormResultMessage from '~/components/FormResultMessage.vue'
import SiteFormSubmit from '~/components/SiteFormSubmit.vue'
import { useApplicationSubmission } from '~/composables/useApplicationSubmission'
import { useAttorneyApplicationForm } from '~/composables/useAttorneyApplicationForm'
import { useCdfaApplicationForm } from '~/composables/useCdfaApplicationForm'

const components = {
  ApplicationSelectField,
  ApplicationTextField,
  AttorneyApplicationBarStatesFieldset,
  AttorneyApplicationLicenseFieldset,
  CdfaApplicationSpecializationsFieldset,
  FormResultMessage,
  FormSmsOptInField,
  SiteFormSubmit
}

const publishedTerms: ProfessionalTermsAvailability = {
  available: true,
  current: {
    documentId: 'solagree-partner-terms',
    version: 'approved-v1',
    url: 'https://portal.solagree.test/terms/v1'
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it.each([
  ['attorney', AttorneyApplicationForm],
  ['CDFA', CdfaApplicationForm]
] as const)('preserves %s form HTML before and after terms load', async (_name, component) => {
  vi.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2026)
  const fetchTerms = vi.fn(async () => publishedTerms)

  for (const [name, value] of Object.entries({
    computed,
    onMounted,
    reactive,
    watch,
    useApplicationSubmission,
    useAttorneyApplicationForm,
    useCdfaApplicationForm,
    useGoogleAnalytics: () => ({ trackEvent: vi.fn() }),
    useRuntimeConfig: () => ({ public: { portalApiBaseUrl: 'https://portal.solagree.test' } }),
    $fetch: fetchTerms
  })) vi.stubGlobal(name, value)

  const wrapper = mount(component, {
    global: {
      components,
      stubs: {
        NuxtLink: {
          props: ['to'],
          template: '<a :href="to"><slot /></a>'
        }
      }
    }
  })
  const html = () => wrapper.element.outerHTML.replace(/<!--[\s\S]*?-->/g, '')

  try {
    expect(html()).toMatchSnapshot('terms pending')
    await flushPromises()
    expect(fetchTerms).toHaveBeenCalledOnce()
    expect(html()).toMatchSnapshot('terms published')
  } finally {
    wrapper.unmount()
  }
})
