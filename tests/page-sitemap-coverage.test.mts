import assert from 'node:assert/strict'
import { globSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const pagesDir = fileURLToPath(new URL('../app/pages/', import.meta.url))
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
  '/review/quiz-embed': 'Internal preview'
}

const getStaticPagePaths = (): Set<string> => {
  const paths = new Set<string>()
  for (const file of globSync('**/*.{vue,js,mjs,cjs,jsx,ts,mts,cts,tsx}', { cwd: pagesDir })) {
    const segments = file.replace(/(?:\.(?:client|server))?\.[^.]+$/, '').split(/[\\/]/)
      .filter(segment => !/^\(.+\)$/.test(segment))
    if (segments.some(segment => segment.includes('['))) continue
    if (segments.at(-1) === 'index') segments.pop()
    paths.add(`/${segments.join('/')}`)
  }
  return paths
}

test('every static file-based page is included in the sitemap or explicitly excluded', () => {
  const staticPaths = getStaticPagePaths()
  const indexedPaths = new Set(sitemapRoutes.map(({ path }) => path))
  const excludedPaths = Object.keys(sitemapExclusions)
  const unclassifiedPaths = [...staticPaths].filter(path => !indexedPaths.has(path) && !Object.hasOwn(sitemapExclusions, path))

  assert.deepEqual(unclassifiedPaths.sort(), [], 'Static pages missing from the sitemap and exclusions')
  assert.deepEqual(excludedPaths.filter(path => !staticPaths.has(path)), [], 'Stale sitemap exclusions')
  assert.deepEqual(excludedPaths.filter(path => indexedPaths.has(path)), [], 'Sitemap exclusions that are indexed')
})
