<script setup lang="ts">
import { ref, type ComponentPublicInstance } from 'vue'
import NetworkChooserDialog from '~/components/NetworkChooserDialog.vue'
import { footerNavigationColumns } from '~/data/footer-navigation'
import { solagreeSocialLinks } from '~/data/social-links'

const currentYear = new Date().getFullYear()
const portalLoginHref = usePortalLoginHref()
const isNetworkChooserOpen = ref(false)
const networkChooserTrigger = ref<HTMLButtonElement | null>(null)

const setNetworkChooserTrigger = (element: Element | ComponentPublicInstance | null) => {
  networkChooserTrigger.value = element instanceof HTMLButtonElement ? element : null
}
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__top">
        <div class="site-footer__brand">
          <NuxtLink
            to="/"
            class="site-footer__logo-link"
            aria-label="Solagree home"
          >
            <span
              class="site-footer__logo"
              aria-hidden="true"
            />
          </NuxtLink>

          <p class="site-footer__tagline">
            A next-generation divorce platform designed to reduce conflict and cost through binding mediation and arbitration.
          </p>

          <SiteButton
            class="site-footer__cta"
            to="/quiz"
            variant="primary"
            size="sm"
          >
            Is Solagree right for you?
          </SiteButton>
        </div>

        <nav
          class="site-footer__nav"
          aria-label="Footer navigation"
        >
          <div
            v-for="column in footerNavigationColumns"
            :key="column.title"
            class="site-footer__column"
          >
            <p class="site-footer__column-title">{{ ` ${column.title} ` }}</p>
            <ul class="site-footer__links">
              <li v-for="link in column.links" :key="link.label">
                <NuxtLink v-if="'to' in link" :to="link.to">{{ link.label }}</NuxtLink>
                <a v-else-if="link.action === 'login'" :href="portalLoginHref">{{ link.label }}</a>
                <button
                  v-else
                  :ref="setNetworkChooserTrigger"
                  class="site-footer__link-button"
                  type="button"
                  aria-haspopup="dialog"
                  :aria-expanded="isNetworkChooserOpen"
                  @click="isNetworkChooserOpen = true"
                >
                  {{ link.label }}
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </div>

      <div class="site-footer__bottom">
        <div class="site-footer__legal-group">
          <ul
            class="site-footer__social-links"
            aria-label="Social links"
          >
            <li
              v-for="link in solagreeSocialLinks"
              :key="link.label"
            >
              <a
                class="site-footer__social-link"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="link.ariaLabel"
              >
                <span
                  class="site-footer__social-icon"
                  :class="`site-footer__social-icon--${link.icon}`"
                  aria-hidden="true"
                />
              </a>
            </li>
          </ul>

          <ul class="site-footer__legal-links">
            <li>
              <NuxtLink to="/legal/terms-of-service">
                Terms of Service
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/legal/privacy-policy">
                Privacy Policy
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/legal/accessibility">
                Accessibility
              </NuxtLink>
            </li>
          </ul>

          <p class="site-footer__copyright">
            © {{ currentYear }} Solagree, LLC. All Rights Reserved.
          </p>
        </div>

        <p class="site-footer__disclaimer">
          Solagree® is not a law firm and does not provide legal advice. We connect clients with independent professionals.
        </p>
      </div>
    </div>

    <NetworkChooserDialog
      :open="isNetworkChooserOpen"
      :restore-focus-target="networkChooserTrigger"
      @close="isNetworkChooserOpen = false"
    />
  </footer>
</template>
