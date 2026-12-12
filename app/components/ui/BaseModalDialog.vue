<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useModalDialog } from '~/composables/useModalDialog'

const props = defineProps<{
  open: boolean
  rootClass: string
  backdropClass: string
  panelClass: string
  closeClass: string
  closeLabel: string
  labelledBy: string
  describedBy?: string
  // The chooser's backdrop is a button outside the accessible dialog.
  dialogOnPanel?: boolean
  backdropLabel?: string
  transitionName?: string
  initialFocusSelector?: string
  restoreFocusTarget?: HTMLElement | null
  busy?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const panel = ref<HTMLElement | null>(null)
const dialogAttributes = computed(() => ({
  role: 'dialog',
  'aria-modal': true,
  'aria-labelledby': props.labelledBy,
  'aria-describedby': props.describedBy
}))

const requestClose = () => {
  if (!props.busy) emit('close')
}

const modalDialog = useModalDialog({
  getContainer: () => panel.value,
  getInitialFocusTarget: () => props.initialFocusSelector
    ? panel.value?.querySelector<HTMLElement>(props.initialFocusSelector) ?? null
    : null,
  getRestoreFocusTarget: () => props.restoreFocusTarget ?? null,
  onRequestClose: requestClose
})

onMounted(() => {
  if (props.open) void modalDialog.activate()
})

watch(() => props.open, (open) => {
  if (open) void modalDialog.activate()
  else void modalDialog.deactivate()
})
</script>

<template>
  <Teleport to="body">
    <Transition :name="transitionName" :css="Boolean(transitionName)">
      <div
        v-if="open"
        :class="rootClass"
        :role="dialogOnPanel ? 'presentation' : undefined"
        v-bind="dialogOnPanel ? {} : dialogAttributes"
        @keydown="modalDialog.handleKeydown"
      >
        <component
          :is="backdropLabel ? 'button' : 'div'"
          :class="backdropClass"
          :type="backdropLabel ? 'button' : undefined"
          :aria-label="backdropLabel"
          :aria-hidden="backdropLabel ? undefined : 'true'"
          @click="requestClose"
        />

        <section
          ref="panel"
          :class="panelClass"
          v-bind="dialogOnPanel ? dialogAttributes : {}"
          :tabindex="dialogOnPanel ? -1 : undefined"
        >
          <button
            :class="closeClass"
            type="button"
            :aria-label="closeLabel"
            :disabled="busy"
            @click="requestClose"
          >
            <span aria-hidden="true" />
          </button>
          <slot />
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
