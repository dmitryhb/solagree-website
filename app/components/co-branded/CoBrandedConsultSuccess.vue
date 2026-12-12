<script setup lang="ts">
import { useTemplateRef } from 'vue'

defineProps<{
  companyName: string
  isAttorneyVariant: boolean
}>()

const emit = defineEmits<{ close: [] }>()
const successHeading = useTemplateRef<HTMLElement>('successHeading')

const focusHeading = () => successHeading.value?.focus()
defineExpose({ focusHeading })
</script>

<template>
  <div
    class="co-branded-consult-modal__state"
    role="status"
    aria-live="polite"
  >
    <p class="co-branded-consult-modal__eyebrow">
      Request sent
    </p>
    <h2
      id="co-branded-consult-modal-title"
      ref="successHeading"
      tabindex="-1"
    >
      Thank you. We received your request.
    </h2>
    <p>
      {{ isAttorneyVariant ? `Your consultation request for ${companyName} has been recorded.` : 'Your request has been recorded.' }}
    </p>
    <button
      class="co-branded-consult-modal__submit"
      type="button"
      @click="emit('close')"
    >
      Close
    </button>
  </div>
</template>
