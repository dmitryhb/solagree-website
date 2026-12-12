import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, copyFileSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('the sitemap verifier accepts webinar registration and the catalogue but rejects both legacy views', (t) => {
  const fixture = mkdtempSync(join(tmpdir(), 'sitemap-verification-'))
  t.after(() => rmSync(fixture, { recursive: true, force: true }))
  const output = join(fixture, '.output/public')
  const verifier = join(fixture, 'scripts/verify-sitemap.mjs')
  mkdirSync(output, { recursive: true })
  mkdirSync(join(fixture, 'scripts'))
  copyFileSync(new URL('../scripts/verify-sitemap.mjs', import.meta.url), verifier)
  const siteUrl = 'https://example.test'
  const publicWebinarPaths = ['/webinar', '/webinar/cdfa', '/webinars']
  const runVerifier = (paths) => {
    writeFileSync(join(output, 'sitemap.xml'), [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...paths.map(path => `  <url><loc>${siteUrl}${path}</loc></url>`),
      '</urlset>'
    ].join('\n'))
    const stderrPath = join(fixture, 'stderr.log')
    const stderr = openSync(stderrPath, 'w')
    try {
      const { error, status } = spawnSync(process.execPath, [verifier], {
        stdio: ['ignore', 'ignore', stderr],
        env: { NUXT_PUBLIC_SITE_URL: siteUrl }
      })
      assert.ifError(error)
      return { status, stderr: readFileSync(stderrPath, 'utf8') }
    } finally {
      closeSync(stderr)
    }
  }

  const valid = runVerifier(publicWebinarPaths)
  assert.equal(valid.status, 0, valid.stderr)
  for (const legacyPath of ['/webinar/view', '/webinar/cdfa/view/']) {
    const invalid = runVerifier([...publicWebinarPaths, legacyPath])
    assert.equal(invalid.status, 1, `the verifier must reject ${legacyPath}`)
    assert.ok(invalid.stderr.includes(`forbidden legacy webinar view ${legacyPath}`), invalid.stderr)
  }
})
