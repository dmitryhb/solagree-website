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
    class="co-branded-page__hero"
    aria-labelledby="co-branded-hero-title"
  >
    <div class="co-branded-page__hero-content">
      <p class="co-branded-page__hero-eyebrow">
        {{ content.hero.eyebrow }}
      </p>
      <h1 id="co-branded-hero-title">
        <span
          v-for="line in content.hero.titleLines"
          :key="line"
        >{{ line }}</span>
      </h1>
      <p class="co-branded-page__hero-copy">
        {{ content.hero.description }}
      </p>
      <CoBrandedConsultLink
        class="co-branded-page__hero-cta"
        :href="config.ctaUrl"
        :label="content.ctaLabel"
        arrow
        @activate="$emit('activate')"
      />
    </div>

    <img
      class="co-branded-page__hero-image"
      src="/images/co-branded-hero.webp"
      alt="A professional woman with dark hair, a pink turtleneck, and a grey blazer sitting at a white desk with a keyboard, speaking and gesturing warmly during a video consultation."
    >
  </section>
</template>
