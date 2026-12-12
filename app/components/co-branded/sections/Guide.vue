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
    class="co-branded-page__attorney-guide"
    aria-labelledby="co-branded-attorney-guide-title"
  >
    <img
      class="co-branded-page__attorney-guide-image"
      src="/images/co-branded-attorney-guides.webp"
      alt="An East Asian professional woman wearing glasses and a grey blazer sits at a conference table, holding a white document in one hand while using a pen to navigate her open silver laptop."
    >

    <div class="co-branded-page__attorney-guide-content">
      <h2 id="co-branded-attorney-guide-title">
        {{ content.guide.title }}
      </h2>
      <p class="co-branded-page__attorney-guide-lede">
        {{ content.guide.lede }}
      </p>

      <ul class="co-branded-page__attorney-guide-list">
        <li
          v-for="item in content.guide.items"
          :key="item.title"
        >
          <strong>{{ item.title }}</strong> - {{ item.description }}
        </li>
      </ul>

      <CoBrandedConsultLink
        :href="config.ctaUrl"
        :label="content.ctaLabel"
        arrow
        @activate="$emit('activate')"
      />
    </div>
  </section>
</template>
