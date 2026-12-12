<script setup lang="ts">
import type { SelectOption } from '~/types/form-options'
import ApplicationFieldShell from './ApplicationFieldShell.vue'

const model = defineModel<string>({ required: true })

type FormSelectOption = SelectOption & { disabled?: boolean }

withDefaults(defineProps<{
  id: string
  label: string
  name: string
  options: readonly FormSelectOption[]
  autocomplete?: string
  describedBy?: string
  disabled?: boolean
  hint?: string
  hintId?: string
  labelVisuallyHidden?: boolean
  optionalLabel?: string
  placeholder?: string
  placeholderDisabled?: boolean
  required?: boolean
  showRequiredIndicator?: boolean
  variant?: 'default' | 'webinar' | 'co-branded'
}>(), {
  autocomplete: undefined,
  describedBy: undefined,
  disabled: false,
  hint: undefined,
  hintId: undefined,
  labelVisuallyHidden: false,
  optionalLabel: undefined,
  placeholder: 'Select...',
  placeholderDisabled: true,
  required: false,
  showRequiredIndicator: true,
  variant: 'default'
})
</script>

<template>
  <ApplicationFieldShell
    class="form-field--select"
    :class="`form-field--${variant}`"
    :id="id"
    :label="label"
    :described-by="describedBy"
    :hint="hint"
    :hint-id="hintId"
    :label-visually-hidden="labelVisuallyHidden"
    :optional-label="optionalLabel"
    :required="required"
    :show-required-indicator="showRequiredIndicator"
  >
    <template #default="{ describedBy: resolvedDescribedBy }">
      <select
        :id="id"
        v-model="model"
        class="form-field__control"
        :name="name"
        :autocomplete="autocomplete"
        :aria-describedby="resolvedDescribedBy"
        :disabled="disabled"
        :required="required"
      >
        <option
          value=""
          :disabled="placeholderDisabled"
        >
          {{ placeholder }}
        </option>
        <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
        >
          {{ option.label }}
        </option>
      </select>
      <span
        v-if="variant === 'webinar'"
        class="form-field__chevron"
        aria-hidden="true"
      />
    </template>
  </ApplicationFieldShell>
</template>
