<script setup lang="ts">
import type { ProfessionalTermsAvailability } from '#shared/types/professional-terms'
import FormCheckboxField from '~/components/form/FormCheckboxField.vue'
import FormSmsOptInField from '~/components/form/SmsOptInField.vue'
import ApplicationTextField from './ApplicationTextField.vue'

withDefaults(defineProps<{
  idPrefix: string
  phonePattern: string
  phoneTitle: string
  phonePlaceholder: string
  autocompleteName?: string
  autocompleteCompany?: string
  autocompleteEmail?: string
  autocompletePhone: string
  autocompleteAddress?: string
  terms: ProfessionalTermsAvailability
}>(), {
  autocompleteName: 'name',
  autocompleteCompany: 'organization',
  autocompleteEmail: 'email',
  autocompleteAddress: 'street-address'
})

const name = defineModel<string>('name', { required: true })
const company = defineModel<string>('company', { required: true })
const email = defineModel<string>('email', { required: true })
const phone = defineModel<string>('phone', { required: true })
const address = defineModel<string>('address', { required: true })
const smsOptIn = defineModel<boolean>('smsOptIn', { required: true })
const termsAccepted = defineModel<boolean>('termsAccepted', { required: true })
</script>

<template>
  <ApplicationTextField
    :id="`${idPrefix}-name`"
    v-model="name"
    label="Name"
    name="name"
    :autocomplete="autocompleteName"
    required
  />

  <ApplicationTextField
    :id="`${idPrefix}-company`"
    v-model="company"
    label="Company"
    name="company"
    :autocomplete="autocompleteCompany"
    required
  />

  <ApplicationTextField
    :id="`${idPrefix}-email`"
    v-model="email"
    label="Email"
    name="email"
    type="email"
    :autocomplete="autocompleteEmail"
    placeholder="hello@example.com..."
    required
  />

  <ApplicationTextField
    :id="`${idPrefix}-phone`"
    v-model="phone"
    label="Phone Number"
    name="phone"
    type="tel"
    :autocomplete="autocompletePhone"
    inputmode="tel"
    :pattern="phonePattern"
    :title="phoneTitle"
    :placeholder="phonePlaceholder"
    required
  />

  <ApplicationTextField
    :id="`${idPrefix}-address`"
    v-model="address"
    label="Address"
    name="address"
    :autocomplete="autocompleteAddress"
    multiline
    required
  />

  <slot />

  <FormSmsOptInField
    :id="`${idPrefix}-sms-opt-in`"
    v-model="smsOptIn"
  />

  <FormCheckboxField
    v-model="termsAccepted"
    name="termsAccepted"
    :disabled="!terms?.available"
    required
  >
    I have read and agree to the
    <a
      v-if="terms?.current"
      :href="terms.current.url"
      target="_blank"
      rel="noopener noreferrer"
    >
      Partner Terms (version {{ terms.current.version }})
    </a><span v-else>Partner Terms</span>.
  </FormCheckboxField>

  <p v-if="!terms?.available" class="form-field__hint" role="status">
    Applications are temporarily unavailable until the approved terms are published.
  </p>
</template>
