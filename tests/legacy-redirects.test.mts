import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { findLegacyRedirectTarget } from '../app/utils/legacy-redirects.ts'

const nginxConfig = readFileSync(resolve(process.cwd(), 'config/nginx/legacy-redirects.conf'), 'utf8')

const exactParityCases = [
  ['/about', '/about-us'],
  ['/accessibility', '/legal/accessibility'],
  ['/author', '/faq'],
  ['/be-a-part-of-the-future-with-us-for-lawyers-mediators-and-cdfa-professionals', '/attorneys'],
  ['/category', '/faq'],
  ['/comments/feed', '/faq'],
  ['/disclaimer', '/legal/terms-of-service'],
  ['/feed', '/faq'],
  ['/frequently-asked-questions', '/faq'],
  ['/privacy-policy', '/legal/privacy-policy'],
  ['/tag', '/faq'],
  ['/terms-of-service', '/legal/terms-of-service'],
  ['/the-solagree-method-vs-traditional-divorce', '/#how-it-works'],
  ['/the-solagree-process', '/#how-it-works'],
  ['/webinars-and-events', '/webinar'],
  ['/wilmington-divorce-family-law-office', '/contact/'],
  ['/wilmington-divorce-mediation', '/contact/']
] as const

test('keeps client and HTTP redirects aligned for exact legacy paths', () => {
  for (const [legacyPath, destination] of exactParityCases) {
    assert.equal(findLegacyRedirectTarget(legacyPath), destination, legacyPath)
    assert.equal(findLegacyRedirectTarget(`${legacyPath}/`), destination, `${legacyPath}/`)
    assert.match(nginxConfig, new RegExp(`location = ${legacyPath.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')} \\{ return 301 "${destination.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}"; \\}`))
    assert.match(nginxConfig, new RegExp(`location = ${legacyPath.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}/ \\{ return 301 "${destination.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}"; \\}`))
  }
})

test('leaves canonical contact paths to static directory handling', () => {
  assert.equal(findLegacyRedirectTarget('/contact'), undefined)
  assert.equal(findLegacyRedirectTarget('/contact/'), undefined)
  assert.doesNotMatch(nginxConfig, /location = \/contact\/? \{/)
})

test('rejects HTTP redirect targets that normalize to their own source', () => {
  const normalize = (path: string) => path.split(/[?#]/, 1)[0]?.replace(/\/+$/, '') || '/'
  const redirects = nginxConfig.matchAll(/location = (\S+) \{ return 301 "([^"]+)"; \}/g)
  for (const [, source, target] of redirects) {
    assert.notEqual(normalize(source!), normalize(target!), `${source} -> ${target}`)
    const destination = target!.split(/[?#]/, 1)[0] || '/'
    assert.equal(findLegacyRedirectTarget(destination), undefined, destination)
    assert.equal(findLegacyRedirectTarget(`${destination.replace(/\/+$/, '')}/`), undefined, destination)
  }
})

test('redirects category, author, and tag slugs in both layers', () => {
  for (const [prefix, slug] of [['/category/', 'guides'], ['/author/', 'jane-doe'], ['/tag/', 'divorce']]) {
    assert.equal(findLegacyRedirectTarget(`${prefix}${slug}`), '/faq')
    assert.equal(findLegacyRedirectTarget(`${prefix}${slug}/`), '/faq')
    assert.match(nginxConfig, new RegExp(`location \\^~ ${prefix.replace('/', '\\/')} \\{ return 301 "\\/faq"; \\}`))
  }
})

test('retains the server-only sitemap redirect', () => {
  assert.equal(findLegacyRedirectTarget('/site-map'), undefined)
  assert.equal(findLegacyRedirectTarget('/site-map/'), undefined)
  assert.match(nginxConfig, /location = \/site-map \{ return 301 "\/sitemap\.xml"; \}/)
  assert.match(nginxConfig, /location = \/site-map\/ \{ return 301 "\/sitemap\.xml"; \}/)
})

test('keeps normalized consult aliases in nginx and escapes the suffix before forwarding the raw query', () => {
  assert.equal(findLegacyRedirectTarget('/c/intake-slug'), undefined)
  assert.equal(findLegacyRedirectTarget('/c/intake-slug/thank-you'), undefined)
  assert.match(nginxConfig, /location ~ \^\/c\/\(\.\*\)\$ \{/)
  assert.match(nginxConfig, /if \(\$request_uri ~ "\^\[\^\?\]\*\(\\\?\.\*\)\$"\) \{\s+set \$legacy_consult_query \$1;/)
  assert.match(nginxConfig, /rewrite \^\/c\/\(\.\*\)\$ \$uri\?\$1\?;\s+set \$legacy_consult_suffix \$args;\s+set \$args \$legacy_consult_args;\s+return 301 "\/meet\/\$legacy_consult_suffix\$legacy_consult_query";/)
})

test('does not create redirect loops for canonical destinations', () => {
  for (const destination of new Set(exactParityCases.map(([, destination]) => destination))) {
    const path = destination.split('#', 1)[0] || '/'
    assert.equal(findLegacyRedirectTarget(path), undefined, path)
  }
})
