<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CoBrandedPagePublicConfig } from '#shared/types/co-branded-page'
import CoBrandedConsultModal from '~/components/co-branded/CoBrandedConsultModal.vue'
import Footer from '~/components/co-branded/sections/Footer.vue'
import Guide from '~/components/co-branded/sections/Guide.vue'
import Hero from '~/components/co-branded/sections/Hero.vue'
import HowItWorks from '~/components/co-branded/sections/HowItWorks.vue'
import NextSteps from '~/components/co-branded/sections/NextSteps.vue'
import Pricing from '~/components/co-branded/sections/Pricing.vue'
import Questions from '~/components/co-branded/sections/Questions.vue'
import WhatIs from '~/components/co-branded/sections/WhatIs.vue'
import FeatureStrip from '~/components/FeatureStrip.vue'
import { resolveCoBrandedPageContent } from '~/templates/co-branded-page'
import type { CoBrandedPageRenderMode } from '~/types/co-branded-page'

const props = defineProps<{
  config: CoBrandedPagePublicConfig
  mode: CoBrandedPageRenderMode
  openConsultOnLoad?: boolean
}>()

const isConsultModalOpen = ref(props.openConsultOnLoad ?? false)
watch(() => props.openConsultOnLoad, (open) => {
  if (open) isConsultModalOpen.value = true
})
const content = computed(() => resolveCoBrandedPageContent(props.config.pageType))
const isEmbed = computed(() => props.mode === 'embed')

const pageClasses = computed(() => ({
  'co-branded-page--cdfa': props.config.pageType === 'cdfa',
  'co-branded-page--embed': isEmbed.value,
  'co-branded-page--standard': !isEmbed.value
}))

const openConsultModal = (): void => {
  isConsultModalOpen.value = true
}

const closeConsultModal = (): void => {
  isConsultModalOpen.value = false
}
</script>

<template>
  <article
    class="co-branded-page"
    :class="pageClasses"
  >
    <header class="co-branded-page__brand-row">
      <img
        v-if="!isEmbed && config.logoUrl"
        class="co-branded-page__partner-logo"
        :src="config.logoUrl"
        :alt="config.companyName"
      >
      <img
        class="co-branded-page__solagree-logo"
        src="/solagree-logo.svg"
        alt="Solagree"
      >
    </header>

    <Hero
      :content="content"
      :config="config"
      @activate="openConsultModal"
    />

    <FeatureStrip :items="content.benefits" />

    <WhatIs
      :content="content"
      :config="config"
      @activate="openConsultModal"
    />

    <HowItWorks :content="content" />

    <Guide
      :content="content"
      :config="config"
      @activate="openConsultModal"
    />

    <Pricing :content="content" />

    <Questions
      :content="content"
      :config="config"
      @activate="openConsultModal"
    />

    <NextSteps
      :content="content"
      :config="config"
      @activate="openConsultModal"
    />

    <Footer
      :config="config"
      :is-embed="isEmbed"
    />
  </article>

  <CoBrandedConsultModal
    :open="isConsultModalOpen"
    :company-name="config.companyName"
    :partner-slug="config.slug"
    :page-type="config.pageType"
    @close="closeConsultModal"
  />
</template>
