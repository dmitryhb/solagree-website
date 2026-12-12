<script setup lang="ts">
import { useLegacyConsultRedirect } from '~/composables/useLegacyConsultRedirect'

definePageMeta({
  appShell: 'bare'
})

await useLegacyConsultRedirect()
</script>

<template>
  <span hidden>Redirecting...</span>
</template>
