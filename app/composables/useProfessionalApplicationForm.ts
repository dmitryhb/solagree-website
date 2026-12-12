import { useApplicationSubmission } from '~/composables/useApplicationSubmission'
import { usePortalFormSubmissionOptions } from '~/composables/usePortalFormSubmissionOptions'
import { focusPageDestination } from '~/utils/focus-destination'
import { refreshTermsAfterVersionConflict } from '~/utils/professional-terms'

interface ProfessionalApplicationFormOptions<TForm> {
  validate: () => boolean | Promise<boolean>
  getFormState: () => TForm
  submit: (form: TForm, options: ReturnType<typeof usePortalFormSubmissionOptions>) => Promise<unknown>
  getErrorMessage: (error: unknown) => string
  analytics: {
    partner_type: 'attorney' | 'cdfa'
    source: string
  }
  successRoute: string
  refreshTerms?: () => Promise<void>
  resetTermsAcceptance: () => void
}

export const useProfessionalApplicationForm = <TForm>(
  options: ProfessionalApplicationFormOptions<TForm>
) => {
  const portalSubmissionOptions = usePortalFormSubmissionOptions()
  const { trackEvent } = useGoogleAnalytics()

  return useApplicationSubmission<TForm, unknown>({
    validate: options.validate,
    getFormState: options.getFormState,
    submit: async (formState) => {
      try {
        return await options.submit(formState, { ...portalSubmissionOptions })
      } catch (error) {
        await refreshTermsAfterVersionConflict(error, options.refreshTerms, options.resetTermsAcceptance)
        throw error
      }
    },
    onSuccess: async () => {
      trackEvent('partner_application_submitted', { ...options.analytics })
      await navigateTo(options.successRoute)
      await focusPageDestination()
    },
    getErrorMessage: options.getErrorMessage
  })
}
