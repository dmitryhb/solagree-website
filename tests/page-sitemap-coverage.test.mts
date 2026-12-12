import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'
import { build, loadNuxt } from 'nuxt'
import type { NuxtPage } from 'nuxt/schema'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const jiti = createJiti(import.meta.url, {
  alias: { '#shared': fileURLToPath(new URL('../shared/', import.meta.url)) }
})
const { sitemapRoutes } = await jiti.import<typeof import('../app/data/sitemap-routes.ts')>('../app/data/sitemap-routes.ts')

const sitemapExclusions = {
  '/404': 'Not-found page',
  '/attorney-application/sent': 'Application confirmation',
  '/book-a-solagree-consult': 'Consult booking flow',
  '/book-a-solagree-consult/thank-you': 'Consult booking confirmation',
  '/book-an-attorney-consult': 'Consult booking flow',
  '/book-an-attorney-consult/thank-you': 'Consult booking confirmation',
  '/cdfa-application/sent': 'Application confirmation',
  '/legal': 'Redirect to the privacy policy',
  '/partner-tools/case-qualifier-7h3m9k': 'Unlisted partner tool',
  '/quiz/embed': 'Embed host',
  '/review/foundation': 'Internal preview',
  '/review/quiz': 'Internal preview',
  '/review/quiz-embed': 'Internal preview',
  '/webinar/cdfa/view': 'Unlisted legacy webinar view',
  '/webinar/view': 'Unlisted legacy webinar view'
}

const collectStaticPaths = (pages: readonly NuxtPage[], parent = ''): string[] => pages.flatMap((page) => {
  const fullPath = page.path.startsWith('/') ? page.path : `${parent}/${page.path}`
  const path = fullPath.replace(/\/$/, '') || '/'
  const hasPageFile = page.file || page.components
  const current = hasPageFile && !path.includes(':') ? [path] : []
  return [...current, ...collectStaticPaths(page.children ?? [], path === '/' ? '' : path)]
})

const getStaticPagePaths = async (): Promise<Set<string>> => {
  const buildDir = await mkdtemp(join(tmpdir(), 'sitemap-coverage-'))
  try {
    const nuxt = await loadNuxt({
      cwd: rootDir,
      overrides: { buildDir, _prepare: true, dev: false, devtools: { enabled: false }, telemetry: false }
    })
    try {
      // Prepare resolves file-based routes and definePageMeta without bundling or prerendering.
      await build(nuxt)
      const pages = nuxt.apps.default?.pages
      assert.ok(pages?.length, 'Nuxt did not resolve any pages')
      return new Set(collectStaticPaths(pages))
    } finally {
      await nuxt.close()
    }
  } finally {
    await rm(buildDir, { recursive: true, force: true })
  }
}

test('every static file-based page is included in the sitemap or explicitly excluded', async () => {
  const staticPaths = await getStaticPagePaths()
  const indexedPaths = new Set(sitemapRoutes.map(({ path }) => path))
  const excludedPaths = Object.keys(sitemapExclusions)
  const unclassifiedPaths = [...staticPaths].filter(path => !indexedPaths.has(path) && !Object.hasOwn(sitemapExclusions, path))

  assert.deepEqual(unclassifiedPaths.sort(), [], 'Static pages missing from the sitemap and exclusions')
  assert.deepEqual(excludedPaths.filter(path => !staticPaths.has(path)), [], 'Stale sitemap exclusions')
  assert.deepEqual(excludedPaths.filter(path => indexedPaths.has(path)), [], 'Sitemap exclusions that are indexed')
})
