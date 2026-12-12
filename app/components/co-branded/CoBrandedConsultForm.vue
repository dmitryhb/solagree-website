<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import ApplicationSelectField from '~/components/application/ApplicationSelectField.vue'
import ApplicationTextField from '~/components/application/ApplicationTextField.vue'
import type { CoBrandedConsultRequestFormState } from '~/types/consult-request'
import type { ApplicationResult } from '~/types/form-options'
import { validateNativeForm } from '~/utils/native-form-validation'
import { US_PHONE_PATTERN, US_PHONE_TITLE } from '~/utils/phone-pattern'

defineProps<{
  companyName: string
  isAttorneyVariant: boolean
  submitting: boolean
  submissionResult: ApplicationResult | null
}>()

const form = defineModel<CoBrandedConsultRequestFormState>({ required: true })
const emit = defineEmits<{ submit: [] }>()
const hasPhone = computed(() => Boolean(form.value.phone.trim()))
const formElement = useTemplateRef<HTMLFormElement>('formElement')

const validate = () => validateNativeForm(formElement.value)
defineExpose({ validate })
</script>

<template>
  <form
    ref="formElement"
    class="co-branded-consult-modal__form"
    :aria-busy="submitting"
    @submit.prevent="emit('submit')"
  >
    <div class="co-branded-consult-modal__header">
      <p class="co-branded-consult-modal__eyebrow">
        {{ companyName }}
      </p>
      <h2 id="co-branded-consult-modal-title">
        {{ isAttorneyVariant ? `Request a Consultation with ${companyName}` : 'Request a Consultation' }}
      </h2>
    </div>

    <div class="co-branded-consult-modal__fields">
      <ApplicationTextField
        id="co-branded-first-name"
        v-model="form.firstName"
        label="First name"
        name="firstName"
        autocomplete="given-name"
        maxlength="60"
        :show-required-indicator="false"
        variant="co-branded"
        required
      />

      <ApplicationTextField
        id="co-branded-last-name"
        v-model="form.lastName"
        label="Last name"
        name="lastName"
        autocomplete="family-name"
        maxlength="60"
        :show-required-indicator="false"
        variant="co-branded"
        required
      />

      <ApplicationTextField
        id="co-branded-email"
        v-model="form.email"
        label="Email"
        name="email"
        type="email"
        autocomplete="email"
        maxlength="254"
        :show-required-indicator="false"
        variant="co-branded"
        required
      />

      <ApplicationTextField
        id="co-branded-phone"
        v-model="form.phone"
        label="Phone"
        optional-label="(optional)"
        name="phone"
        type="tel"
        autocomplete="tel-national"
        inputmode="tel"
        :pattern="US_PHONE_PATTERN"
        :title="US_PHONE_TITLE"
        maxlength="40"
        variant="co-branded"
      />

      <FormSmsOptInField
        id="co-branded-sms-opt-in"
        v-model="form.smsOptIn"
        :disabled="!hasPhone"
        label="I agree to receive text messages from Solagree about my consult request."
      />

      <ApplicationSelectField
        v-if="hasPhone"
        id="co-branded-preferred-contact"
        v-model="form.preferredContactMethod"
        label="Preferred contact method"
        optional-label="(optional)"
        name="preferredContactMethod"
        :options="[
          { value: 'email', label: 'Email' },
          { value: 'phone', label: 'Phone' }
        ]"
        placeholder="No preference"
        :placeholder-disabled="false"
        variant="co-branded"
      />

      <template v-if="isAttorneyVariant">
        <p
          id="co-branded-conflict-explanation"
          class="co-branded-consult-modal__conflict-copy"
        >
          Before scheduling, we check for a conflict of interest. We will not contact your spouse — we only use this information internally to check our records.
        </p>

        <ApplicationTextField
          id="co-branded-spouse-first-name"
          v-model="form.spouseFirstName"
          label="Spouse first name"
          name="spouseFirstName"
          autocomplete="section-spouse given-name"
          maxlength="60"
          :show-required-indicator="false"
          variant="co-branded"
          required
        />

        <ApplicationTextField
          id="co-branded-spouse-last-name"
          v-model="form.spouseLastName"
          label="Spouse last name"
          name="spouseLastName"
          autocomplete="section-spouse family-name"
          maxlength="60"
          :show-required-indicator="false"
          variant="co-branded"
          required
        />
      </template>
    </div>

    <FormResultMessage
      v-if="submissionResult"
      class="co-branded-consult-modal__error"
      kind="error"
      :message="submissionResult.message"
    />

    <SiteFormSubmit
      class="co-branded-consult-modal__submit"
      label="Submit request"
      submitting-label="Submitting..."
      :icon="false"
      :submitting="submitting"
    />
  </form>
</template>
