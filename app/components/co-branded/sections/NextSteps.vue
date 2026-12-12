<script setup lang="ts">
import type { CoBrandedPagePublicConfig } from '#shared/types/co-branded-page'
import CoBrandedConsultLink from '~/components/co-branded/CoBrandedConsultLink.vue'
import type { CoBrandedPageContent } from '~/types/co-branded-page'

defineProps<{
  content: CoBrandedPageContent
  config: CoBrandedPagePublicConfig
}>()

defineEmits<{
  activate: []
}>()
</script>

<template>
  <section
    class="co-branded-page__next-steps"
    aria-labelledby="co-branded-next-steps-title"
  >
    <div class="co-branded-page__section-heading">
      <h2 id="co-branded-next-steps-title">
        {{ content.nextSteps.title }}
      </h2>
      <p>{{ content.nextSteps.intro }}</p>
    </div>

    <div class="co-branded-page__next-steps-grid">
      <div class="co-branded-page__next-steps-card">
        <h3>{{ content.nextSteps.cardTitle }}</h3>
        <p>{{ content.nextSteps.cardDescription }}</p>
        <CoBrandedConsultLink
          :href="config.ctaUrl"
          :label="content.ctaLabel"
          @activate="$emit('activate')"
        />
      </div>

      <img
        class="co-branded-page__next-steps-image"
        src="/images/co-branded-next-steps.webp"
        alt="A close-up view of a blonde woman wearing a crisp white button-down shirt, holding a black smartphone to her ear while listening intently during a call."
      >
    </div>
  </section>
</template>
