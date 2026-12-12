<script setup lang="ts">
import type { CoBrandedPagePublicConfig } from '#shared/types/co-branded-page'

defineProps<{
  config: CoBrandedPagePublicConfig
  isEmbed: boolean
}>()

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer
    v-if="!isEmbed"
    class="co-branded-page__footer"
  >
    <div class="co-branded-page__footer-inner">
      <div class="co-branded-page__footer-contact">
        <strong v-if="config.attorneyName">{{ config.attorneyName }}</strong>
        <span>{{ config.firmName || config.companyName }}</span>
        <div class="co-branded-page__footer-contact-lines">
          <span v-if="config.phoneNumber">Phone: {{ config.phoneNumber }}</span>
          <span v-if="config.emailAddress">Email: {{ config.emailAddress }}</span>
        </div>
      </div>

      <div class="co-branded-page__footer-solagree">
        <span
          class="co-branded-page__footer-logo"
          aria-label="Solagree"
        />
        <a
          href="https://solagree.com"
          target="_blank"
          rel="noopener noreferrer"
        >Learn more: solagree.com</a>
      </div>
    </div>

    <div class="co-branded-page__footer-bottom">
      <nav
        class="co-branded-page__footer-legal"
        aria-label="Legal links"
      >
        <a href="/legal/terms-of-service">Terms of Service</a>
        <a href="/legal/privacy-policy">Privacy Policy</a>
        <a href="/legal/accessibility">Accessibility</a>
      </nav>
      <p>© {{ currentYear }} Solagree, LLC. All Rights Reserved.</p>
      <p>Solagree® is not a law firm and does not provide legal advice. We connect clients with independent professionals.</p>
    </div>
  </footer>
</template>
