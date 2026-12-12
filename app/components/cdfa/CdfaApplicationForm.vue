<script setup lang="ts">
import { watchEffect } from 'vue'
import ApplicationCommonFields from '~/components/application/ApplicationCommonFields.vue'
import { useProfessionalTerms } from '~/composables/useProfessionalTerms'
import {
  cdfaCertificationStatusOptions,
  cdfaClientExperienceOptions,
  cdfaClientSourceOptions,
  cdfaConsultationInterestOptions
} from '~/data/cdfa-application'
import { US_PHONE_PATTERN, US_PHONE_TITLE } from '~/utils/phone-pattern'

const { terms, refresh: refreshTerms } = useProfessionalTerms()
const {
  formEl,
  form,
  hasSpecializationError,
  submitting,
  submissionResult,
  handleSubmit
} = useCdfaApplicationForm({ refreshTerms })
watchEffect(() => {
  form.termsVersion = terms.value?.current?.version ?? ''
  form.termsUrl = terms.value?.current?.url ?? ''
  form.termsAccepted = false
})
</script>

<template>
  <section
    class="application-form"
    aria-labelledby="cdfa-application-title"
  >
    <h1
      id="cdfa-application-title"
      class="application-form__title"
    >
      CDFA® Network
    </h1>

    <form
      ref="formEl"
      class="application-form__form"
      novalidate
      :aria-busy="submitting"
      @submit.prevent="handleSubmit"
    >
      <ApplicationCommonFields
        v-model:name="form.name"
        v-model:company="form.company"
        v-model:email="form.email"
        v-model:phone="form.phone"
        v-model:address="form.address"
        v-model:sms-opt-in="form.smsOptIn"
        v-model:terms-accepted="form.termsAccepted"
        id-prefix="cdfa"
        :phone-pattern="US_PHONE_PATTERN"
        :phone-title="US_PHONE_TITLE"
        phone-placeholder="415-555-1234..."
        autocomplete-phone="tel-national"
        :terms="terms"
      >
        <ApplicationSelectField
          id="cdfa-certification-status"
          v-model="form.certificationStatus"
          label="Are you a Certified Divorce Financial Analyst (CDFA®)?"
          name="certificationStatus"
          :options="cdfaCertificationStatusOptions"
          required
        />

        <ApplicationTextField
          id="cdfa-certification-number"
          v-model="form.certificationNumber"
          label="CDFA® Certification Number"
          name="certificationNumber"
        />

        <ApplicationSelectField
          id="cdfa-client-experience"
          v-model="form.clientExperience"
          label="How many years have you been working with divorcing clients?"
          name="clientExperience"
          :options="cdfaClientExperienceOptions"
          required
        />

        <ApplicationTextField
          id="cdfa-service-area"
          v-model="form.serviceArea"
          label="What geographic area do you primarily serve?"
          name="serviceArea"
          placeholder="e.g., &quot;San Francisco Bay Area&quot; or &quot;Remote/National&quot;"
          described-by="cdfa-service-area-hint"
          required
        />
        <p
          id="cdfa-service-area-hint"
          class="form-field__hint"
        >
          CDFAs can work remotely nationwide, but we match based on client preference
        </p>

        <CdfaApplicationSpecializationsFieldset
          v-model="form.specializations"
          :has-error="hasSpecializationError"
        />

        <ApplicationTextField
          id="cdfa-adr-networks"
          v-model="form.adrNetworks"
          label="Have you participated in other ADR family law networks or organizations?"
          name="adrNetworks"
          placeholder="If so, please list them here..."
          multiline
        />

        <ApplicationSelectField
          id="cdfa-client-source"
          v-model="form.clientSource"
          label="Do you currently have divorcing clients you'd like to bring into the Solagree process?"
          name="clientSource"
          :options="cdfaClientSourceOptions"
          required
        />

        <ApplicationSelectField
          id="cdfa-consultation-interest"
          v-model="form.consultationInterest"
          label="Are you interested in taking 30-45 min fee ($50) pre-enrollment consultation calls as a CDFA® advisor?"
          name="consultationInterest"
          :options="cdfaConsultationInterestOptions"
          required
        />
      </ApplicationCommonFields>

      <SiteFormSubmit
        label="SEND"
        :submitting="submitting"
        :disabled="!terms?.available"
      />

      <FormResultMessage
        v-if="submissionResult"
        kind="error"
        :title="submissionResult.title"
        :message="submissionResult.message"
      />
    </form>
  </section>
</template>
