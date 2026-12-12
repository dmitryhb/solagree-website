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
    class="co-branded-page__what-is"
    aria-labelledby="co-branded-what-is-title"
  >
    <div class="co-branded-page__what-is-heading">
      <h2 id="co-branded-what-is-title">
        {{ content.whatIs.title }}
      </h2>
      <p>{{ content.whatIs.description }}</p>
    </div>

    <div class="co-branded-page__what-is-grid">
      <img
        class="co-branded-page__what-is-image"
        src="/images/co-branded-who-its-for.webp"
        alt="A smiling father with a graying beard sits on a white couch alongside his two sons, all laughing together while looking at a smartphone held by the younger boy."
      >

      <div class="co-branded-page__what-is-card">
        <h3>{{ content.whatIs.audienceTitle }}</h3>
        <ul>
          <li
            v-for="audience in content.whatIs.audience"
            :key="audience"
          >
            {{ audience }}
          </li>
        </ul>
        <CoBrandedConsultLink
          :href="config.ctaUrl"
          :label="content.ctaLabel"
          @activate="$emit('activate')"
        />
      </div>
    </div>
  </section>
</template>
