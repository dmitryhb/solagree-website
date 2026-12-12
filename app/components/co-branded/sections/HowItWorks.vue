<script setup lang="ts">
import type { CoBrandedPageContent } from '~/types/co-branded-page'

defineProps<{
  content: CoBrandedPageContent
}>()
</script>

<template>
  <section
    class="co-branded-page__how-it-works"
    aria-labelledby="co-branded-how-it-works-title"
  >
    <h2 id="co-branded-how-it-works-title">
      {{ content.howItWorks.title }}
    </h2>

    <div class="co-branded-page__how-steps">
      <article
        v-for="step in content.howItWorks.steps"
        :key="step.key"
        class="co-branded-page__how-step"
        :class="`co-branded-page__how-step--${step.key}`"
      >
        <img
          class="co-branded-page__how-step-icon"
          :src="step.iconSrc"
          alt=""
          aria-hidden="true"
        >
        <span class="co-branded-page__how-step-number">{{ step.number }}</span>
        <h3>{{ step.title }}</h3>
        <p>{{ step.description }}</p>
      </article>
    </div>
  </section>
</template>
