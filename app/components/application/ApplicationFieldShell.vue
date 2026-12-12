<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  id: string
  label: string
  describedBy?: string
  hint?: string
  hintId?: string
  labelVisuallyHidden?: boolean
  optionalLabel?: string
  required?: boolean
  showRequiredIndicator?: boolean
}>()

const resolvedDescribedBy = computed(() => {
  return [
    props.describedBy,
    props.hint && props.hintId ? props.hintId : undefined
  ].filter(Boolean).join(' ') || undefined
})
</script>

<template>
  <div class="form-field">
    <label
      class="form-field__label"
      :class="{ 'sr-only': labelVisuallyHidden }"
      :for="id"
    >
      <slot name="label">{{ label }}</slot><small
        v-if="optionalLabel"
        class="form-field__optional"
      >{{ ' ' + optionalLabel }}</small><span
        v-if="required && showRequiredIndicator && !labelVisuallyHidden"
        class="form-field__required"
        aria-hidden="true"
      >*</span>
    </label>
    <p
      v-if="hint && hintId"
      :id="hintId"
      class="form-field__hint"
    >
      <slot name="hint">{{ hint }}</slot>
    </p>
    <slot :described-by="resolvedDescribedBy" />
    <slot name="error" />
  </div>
</template>
