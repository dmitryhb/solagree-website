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

const forms = [
  ['attorney', AttorneyApplicationForm],
  ['CDFA', CdfaApplicationForm]
] as const

const mountForm = (
  component: typeof AttorneyApplicationForm | typeof CdfaApplicationForm,
  fetcher: ReturnType<typeof vi.fn>
) => {
  vi.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2026)
  const trackEvent = vi.fn()
  const navigateTo = vi.fn(async () => {})

  for (const [name, value] of Object.entries({
    computed,
    onMounted,
    reactive,
    watch,
    useApplicationSubmission,
    useAttorneyApplicationForm,
    useCdfaApplicationForm,
    useGoogleAnalytics: () => ({ trackEvent }),
    navigateTo,
    useRuntimeConfig: () => ({ public: { portalApiBaseUrl: 'https://portal.solagree.test' } }),
    $fetch: fetcher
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
  return { wrapper, trackEvent, navigateTo }
}

it.each(forms)('preserves %s form HTML before and after terms load', async (_name, component) => {
  const fetchTerms = vi.fn(async () => publishedTerms)
  const { wrapper } = mountForm(component, fetchTerms)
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

it.each(forms)('preserves %s payload, terms conflict handling and success analytics', async (name, component) => {
  const partnerType = name.toLowerCase()
  const phone = partnerType === 'attorney' ? '1-415-555-1234' : '415-555-1234'
  const updatedTerms = {
    ...publishedTerms,
    current: { ...publishedTerms.current, version: 'approved-v2', url: 'https://portal.solagree.test/terms/v2' }
  }
  const fetcher = vi.fn()
    .mockResolvedValueOnce(publishedTerms)
    .mockRejectedValueOnce({ statusCode: 409 })
    .mockResolvedValueOnce(updatedTerms)
    .mockResolvedValueOnce({ ok: true, applicationId: 'app-123', status: 'pending' })
  const { wrapper, trackEvent, navigateTo } = mountForm(component, fetcher)
  const form = wrapper.get('form')
  const terms = form.get<HTMLInputElement>('[name="termsAccepted"]')
  const commonFields = {
    name: 'Jordan Lee',
    company: 'Lee Advisory',
    email: 'jordan@example.test',
    phone,
    address: '500 Market St'
  }

  try {
    await flushPromises()
    for (const [name, value] of Object.entries(commonFields)) {
      await form.get(`[name="${name}"]`).setValue(value)
    }
    await form.get('input[name="smsOptIn"]').setValue(true)
    if (partnerType === 'attorney') {
      await form.get('input[name="barStates"][value="CA"]').setValue(true)
      await form.get('input[name="licenseNumber-0"]').setValue(' CA-123 ')
      await form.get('input[name="initialLicensureYear"]').setValue('2010')
      await form.get('select[name="goodStanding"]').setValue('yes')
      await form.get('select[name="disciplinaryFinding"]').setValue('no')
      await form.get('select[name="mediationExperience"]').setValue('none')
      await form.get('select[name="neutralInterest"]').setValue('no')
    } else {
      await form.get('select[name="certificationStatus"]').setValue('active_cdfa')
      await form.get('select[name="clientExperience"]').setValue('3_to_5_years')
      await form.get('[name="serviceArea"]').setValue('Remote')
      await form.get('input[name="specializations"][value="asset_debt_inventory"]').setValue(true)
      await form.get('select[name="clientSource"]').setValue('referrals')
    }
    await form.get('select[name="consultationInterest"]').setValue('yes')
    await terms.setValue(true)
    await form.trigger('submit')
    await flushPromises()

    const expectSubmission = (call: number, version: string, url: string) => {
      expect(fetcher).toHaveBeenNthCalledWith(
        call,
        `https://portal.solagree.test/api/${partnerType}-applications`,
        expect.objectContaining({
          method: 'POST',
          body: expect.objectContaining({
            ...commonFields,
            smsOptIn: true,
            termsAccepted: true,
            termsVersion: version,
            termsUrl: url,
            ...(partnerType === 'attorney' ? { licenseNumbers: ['CA-123'] } : { specializations: ['asset_debt_inventory'] })
          })
        })
      )
    }

    expectSubmission(2, publishedTerms.current.version, publishedTerms.current.url)
    expect(terms.element.checked).toBe(false)
    expect(wrapper.get('a[href="https://portal.solagree.test/terms/v2"]').text()).toBe('Partner Terms (version approved-v2)')
    expect(trackEvent).not.toHaveBeenCalled()
    expect(navigateTo).not.toHaveBeenCalled()

    await terms.setValue(true)
    await form.trigger('submit')
    await flushPromises()

    expectSubmission(4, updatedTerms.current.version, updatedTerms.current.url)
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('partner_application_submitted', {
      partner_type: partnerType,
      source: `${partnerType}_application_form`
    })
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith(`/${partnerType}-application/sent`)
  } finally {
    wrapper.unmount()
  }
})
