<script setup lang="ts">
import PricingCard from '~/components/PricingCard.vue'
import { pricingPlans } from '~/data/pricing-plans'
import type { CoBrandedPageContent } from '~/types/co-branded-page'

defineProps<{
  content: CoBrandedPageContent
}>()
</script>

<template>
  <section
    class="co-branded-page__pricing"
    aria-labelledby="co-branded-pricing-title"
  >
    <h2 id="co-branded-pricing-title">
      {{ content.pricing.title }}
    </h2>

    <div class="pricing-section__grid co-branded-page__pricing-grid">
      <PricingCard
        v-for="plan in pricingPlans"
        :key="plan.name"
        :plan="plan"
      />
    </div>

    <p class="co-branded-page__pricing-note">
      {{ content.pricing.note }}
    </p>
  </section>
</template>
