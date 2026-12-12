<script setup lang="ts">
import BaseModalDialog from '~/components/ui/BaseModalDialog.vue'

defineProps<{
  open: boolean
  restoreFocusTarget: HTMLElement | null
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <BaseModalDialog
    :open="open"
    root-class="network-chooser"
    backdrop-class="network-chooser__backdrop"
    backdrop-label="Close network chooser"
    panel-class="network-chooser__dialog"
    close-class="network-chooser__close"
    close-label="Close network chooser"
    labelled-by="network-chooser-title"
    dialog-on-panel
    transition-name="site-footer-network-chooser"
    :restore-focus-target="restoreFocusTarget"
    @close="emit('close')"
  >
    <p class="network-chooser__eyebrow">
      Join the Network
    </p>
    <h2
      id="network-chooser-title"
      class="network-chooser__title"
    >
      Choose your application
    </h2>
    <p class="network-chooser__intro">
      Select the professional track that matches your practice.
    </p>

    <div class="network-chooser__actions">
      <NuxtLink
        class="network-chooser__option"
        to="/attorney-application"
        @click="emit('close')"
      >
        <span class="network-chooser__option-title">Attorney Application</span>
        <span class="network-chooser__option-copy">For attorneys and legal professionals.</span>
      </NuxtLink>

      <NuxtLink
        class="network-chooser__option network-chooser__option--accent"
        to="/cdfa-application"
        @click="emit('close')"
      >
        <span class="network-chooser__option-title">CDFA Application</span>
        <span class="network-chooser__option-copy">For CDFAs and financial advisors.</span>
      </NuxtLink>
    </div>
  </BaseModalDialog>
</template>
