<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { CoBrandedPageType } from '#shared/co-branded-page-variant'
import BaseModalDialog from '~/components/ui/BaseModalDialog.vue'
import CoBrandedConsultForm from './CoBrandedConsultForm.vue'
import CoBrandedConsultSuccess from './CoBrandedConsultSuccess.vue'
import { usePortalFormSubmissionOptions } from '~/composables/usePortalFormSubmissionOptions'
import {
  getConsultRequestSubmissionErrorMessage,
  submitCoBrandedConsultRequest
} from '~/services/consult-request-api'
import type { CoBrandedConsultRequestFormState } from '~/types/consult-request'

const props = defineProps<{
  open: boolean
  companyName: string
  partnerSlug: string
  pageType: CoBrandedPageType
}>()

const emit = defineEmits<{
  close: []
}>()

const portalSubmissionOptions = usePortalFormSubmissionOptions()
const sourceUrl = useSourceUrl()
const { trackEvent } = useGoogleAnalytics()

const formView = useTemplateRef<InstanceType<typeof CoBrandedConsultForm>>('formView')
const successView = useTemplateRef<InstanceType<typeof CoBrandedConsultSuccess>>('successView')
const submitted = ref(false)

const createInitialForm = (): CoBrandedConsultRequestFormState => ({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  smsOptIn: false,
  preferredContactMethod: '',
  spouseFirstName: '',
  spouseLastName: ''
})

const form = ref(createInitialForm())
const isAttorneyVariant = computed(() => props.pageType === 'standard')

const {
  submitting,
  submissionResult,
  resetSubmissionResult,
  handleSubmit
} = useApplicationSubmission<CoBrandedConsultRequestFormState, Awaited<ReturnType<typeof submitCoBrandedConsultRequest>>>({
  validate: () => formView.value?.validate() ?? false,
  getFormState: () => form.value,
  submit: (formState) => submitCoBrandedConsultRequest(formState, {
    ...portalSubmissionOptions,
    pageType: props.pageType,
    referralCode: props.partnerSlug,
    sourceUrl
  }),
  onSuccess: async () => {
    trackEvent('consultation_requested', {
      request_purpose: props.pageType === 'standard' ? 'attorney_firm_request' : 'cdfa_destination_unconfirmed',
      co_branded_page_type: props.pageType,
      referral_code: props.partnerSlug,
      source: 'co_branded_consult_modal'
    })

    submitted.value = true
    await nextTick()
    successView.value?.focusHeading()
  },
  errorTitle: '',
  getErrorMessage: getConsultRequestSubmissionErrorMessage
})

const resetForm = (): void => {
  Object.assign(form.value, createInitialForm())
  resetSubmissionResult()
  submitted.value = false
}

const handleClose = (): void => {
  if (submitting.value) {
    return
  }

  emit('close')
}

watch(
  () => form.value.phone.trim(),
  (phone) => {
    if (!phone) {
      form.value.smsOptIn = false
      form.value.preferredContactMethod = ''
    }
  }
)

watch(() => props.open, (open) => {
  if (!open) resetForm()
})
</script>

<template>
  <BaseModalDialog
    :open="open"
    root-class="co-branded-consult-modal"
    backdrop-class="co-branded-consult-modal__backdrop"
    panel-class="co-branded-consult-modal__panel"
    close-class="co-branded-consult-modal__close"
    close-label="Close consultation form"
    labelled-by="co-branded-consult-modal-title"
    :described-by="isAttorneyVariant ? 'co-branded-conflict-explanation' : undefined"
    initial-focus-selector="#co-branded-first-name"
    :busy="submitting"
    @close="handleClose"
  >
    <CoBrandedConsultSuccess
      v-if="submitted"
      ref="successView"
      :company-name="companyName"
      :is-attorney-variant="isAttorneyVariant"
      @close="handleClose"
    />
    <CoBrandedConsultForm
      v-else
      ref="formView"
      v-model="form"
      :company-name="companyName"
      :is-attorney-variant="isAttorneyVariant"
      :submitting="submitting"
      :submission-result="submissionResult"
      @submit="handleSubmit"
    />
  </BaseModalDialog>
</template>
