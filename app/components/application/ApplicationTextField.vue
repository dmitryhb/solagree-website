<script setup lang="ts">
import { computed } from 'vue'
import ApplicationFieldShell from './ApplicationFieldShell.vue'

const model = defineModel<string>({ required: true })

const props = withDefaults(defineProps<{
  id: string
  label: string
  name: string
  autocomplete?: string
  describedBy?: string
  disabled?: boolean
  hint?: string
  hintId?: string
  inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  labelVisuallyHidden?: boolean
  max?: number | string
  maxlength?: number | string
  min?: number | string
  multiline?: boolean
  optionalLabel?: string
  pattern?: string
  placeholder?: string
  readonly?: boolean
  required?: boolean
  rows?: number | string
  showRequiredIndicator?: boolean
  title?: string
  type?: string
  variant?: 'default' | 'contact' | 'webinar' | 'co-branded'
}>(), {
  autocomplete: undefined,
  describedBy: undefined,
  disabled: false,
  hint: undefined,
  hintId: undefined,
  inputmode: undefined,
  labelVisuallyHidden: false,
  max: undefined,
  maxlength: undefined,
  min: undefined,
  multiline: false,
  optionalLabel: undefined,
  pattern: undefined,
  placeholder: undefined,
  readonly: false,
  required: false,
  rows: 3,
  showRequiredIndicator: true,
  title: undefined,
  type: 'text',
  variant: 'default'
})

const resolvedPlaceholder = computed(() => {
  return props.placeholder ?? (props.variant === 'default' ? 'Type here...' : undefined)
})
</script>

<template>
  <ApplicationFieldShell
    :class="[
      `form-field--${variant}`,
      { 'form-field--multiline': multiline }
    ]"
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
      <textarea
        v-if="multiline"
        :id="id"
        v-model="model"
        class="form-field__control"
        :name="name"
        :rows="rows"
        :autocomplete="autocomplete"
        :aria-describedby="resolvedDescribedBy"
        :disabled="disabled"
        :inputmode="inputmode"
        :maxlength="maxlength"
        :placeholder="resolvedPlaceholder"
        :readonly="readonly"
        :required="required"
      />
      <input
        v-else
        :id="id"
        v-model="model"
        class="form-field__control"
        :name="name"
        :type="type"
        :autocomplete="autocomplete"
        :disabled="disabled"
        :inputmode="inputmode"
        :min="min"
        :max="max"
        :maxlength="maxlength"
        :pattern="pattern"
        :placeholder="resolvedPlaceholder"
        :readonly="readonly"
        :required="required"
        :title="title"
        :aria-describedby="resolvedDescribedBy"
      >
    </template>
  </ApplicationFieldShell>
</template>
