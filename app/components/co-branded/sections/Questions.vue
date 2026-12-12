<script setup lang="ts">
import type { CoBrandedPagePublicConfig } from '#shared/types/co-branded-page'
import CoBrandedConsultLink from '~/components/co-branded/CoBrandedConsultLink.vue'
import CoBrandedFaqAccordion from '~/components/co-branded/CoBrandedFaqAccordion.vue'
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
    class="co-branded-page__questions"
    aria-labelledby="co-branded-questions-title"
  >
    <div class="co-branded-page__questions-copy">
      <h2 id="co-branded-questions-title">
        {{ content.questions.title }}
      </h2>
      <div class="co-branded-page__questions-intro">
        <p
          v-for="paragraph in content.questions.intro"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </div>
      <CoBrandedConsultLink
        :href="config.ctaUrl"
        :label="content.ctaLabel"
        @activate="$emit('activate')"
      />
    </div>

    <CoBrandedFaqAccordion :items="content.questions.items" />
  </section>
</template>
