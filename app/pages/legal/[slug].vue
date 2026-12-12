<script setup lang="ts">
import LegalPage from '~/components/legal/LegalPage.vue'
import { legalPages } from '~/data/legal-page-content'
import { isLegalSlug } from '~/utils/legal'

const route = useRoute()
const slug = String(route.params.slug)

if (!isLegalSlug(slug)) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Legal page not found'
  })
}

const page = legalPages[slug]

useSolagreeSeo({
  title: page.metaTitle,
  description: page.metaDescription,
  path: `/legal/${page.slug}`
})
</script>

<template>
  <LegalPage :page="page" />
</template>
