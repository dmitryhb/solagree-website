import { cdfaApplicationInitialState } from '~/data/cdfa-application'
import {
  getCdfaApplicationSubmissionErrorMessage,
  submitCdfaApplication
} from '~/services/cdfa-application-api'
import { useProfessionalApplicationForm } from '~/composables/useProfessionalApplicationForm'
import { validateNativeForm } from '~/utils/native-form-validation'
import type { CdfaApplicationFormState } from '~/types/cdfa-application'
import type { ApplicationResult } from '~/types/form-options'

export interface UseCdfaApplicationFormReturn {
  formEl: Ref<HTMLFormElement | null>
  form: CdfaApplicationFormState
  hasAttemptedSubmit: Ref<boolean>
  hasSpecializationError: ComputedRef<boolean>
  submitting: Ref<boolean>
  submissionResult: Ref<ApplicationResult | null>
  handleSubmit: () => Promise<void>
}

export const useCdfaApplicationForm = (
  options: { refreshTerms?: () => Promise<void> } = {}
): UseCdfaApplicationFormReturn => {
  const formEl = ref<HTMLFormElement | null>(null)
  const hasAttemptedSubmit = ref(false)

  const form = reactive<CdfaApplicationFormState>({
    ...cdfaApplicationInitialState,
    specializations: [...cdfaApplicationInitialState.specializations]
  })

  const hasSpecializationError = computed(() =>
    hasAttemptedSubmit.value && form.specializations.length === 0
  )

  const focusFirstSpecialization = async () => {
    await nextTick()
    const firstSpecializationInput = formEl.value?.querySelector<HTMLInputElement>(
      'input[name="specializations"]'
    )

    firstSpecializationInput?.focus()
  }

  const submission = useProfessionalApplicationForm({
    validate: async () => {
      hasAttemptedSubmit.value = true

      const hasCustomErrors = hasSpecializationError.value

      if (!validateNativeForm(formEl.value) || hasCustomErrors) {
        if (hasCustomErrors) {
          await focusFirstSpecialization()
        }

        return false
      }

      return true
    },
    getFormState: () => form,
    submit: submitCdfaApplication,
    analytics: {
      partner_type: 'cdfa',
      source: 'cdfa_application_form'
    },
    successRoute: '/cdfa-application/sent',
    refreshTerms: options.refreshTerms,
    resetTermsAcceptance: () => { form.termsAccepted = false },
    getErrorMessage: getCdfaApplicationSubmissionErrorMessage
  })

  return {
    formEl,
    form,
    hasAttemptedSubmit,
    hasSpecializationError,
    submitting: submission.submitting,
    submissionResult: submission.submissionResult,
    handleSubmit: submission.handleSubmit
  }
}
