import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, cpSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { extractTextContent, normalizeText } from '../scripts/baseline/static-output.mjs'

const webinar = 'webinar/index.html'
const legal = 'legal/partner-terms/2026-10-06/index.html'
const html = '<!doctype html><html><head><title>Webinar</title></head><body>Register</body></html>'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'solagree-prerendered-html-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync(new URL('../package.json', import.meta.url), join(root, 'package.json'))
  cpSync(new URL('../scripts', import.meta.url), join(root, 'scripts'), { recursive: true })
  cpSync(new URL('../config/deployment-analytics.mjs', import.meta.url), join(root, 'config/deployment-analytics.mjs'))

  const output = join(root, '.output/public')
  function write(file, content) {
    const path = join(output, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  write(webinar, html)
  write(legal, readFileSync(new URL(`../public/${legal}`, import.meta.url)))

  return {
    output,
    write,
    postgenerate() {
      const log = join(root, 'postgenerate.log')
      const fd = openSync(log, 'w')
      try {
        const { error, status } = spawnSync('npm', ['run', 'postgenerate'], {
          cwd: root,
          env: { ...process.env, NUXT_PUBLIC_DEPLOYMENT_ENVIRONMENT: 'dev' },
          stdio: ['ignore', fd, fd]
        })
        assert.ifError(error)
        return { status, log: readFileSync(log, 'utf8') }
      } finally {
        closeSync(fd)
      }
    }
  }
}

test('only the slash-form webinar URL is ignored by prerendering', async () => {
  globalThis.defineNuxtConfig = config => config
  const { default: config } = await import('../nuxt.config.ts')
  const patterns = config.nitro.prerender.ignore ?? []
  const ignored = path => patterns.some((pattern) => {
    if (typeof pattern === 'string') return path.startsWith(pattern)
    if (pattern instanceof RegExp) return pattern.test(path)
    return pattern(path) === true
  })

  assert.equal(ignored('/webinar/'), true)
  for (const path of ['/webinar', '/webinar/cdfa', '/webinar/cdfa/view', '/webinar/view', '/webinar/_payload.json', '/webinar/?source=test', '/webinars', '/sitemap.xml']) {
    assert.equal(ignored(path), false, path)
  }
})

test('postgenerate accepts clean HTML and the copied legal page with its final newline', (t) => {
  const { postgenerate } = fixture(t)
  const result = postgenerate()
  assert.equal(result.status, 0, result.log)
  assert.match(result.log, /Release manifest omitted/)
})

test('postgenerate rejects the traced raw suffix that both baseline extractors drop', (t) => {
  const { output, postgenerate, write } = fixture(t)
  const corrupted = `${html}/html>`
  assert.equal(normalizeText(corrupted), normalizeText(html))
  assert.equal(extractTextContent(corrupted), extractTextContent(html))
  write(webinar, corrupted)

  const result = postgenerate()
  assert.equal(result.status, 1, result.log)
  assert.match(result.log, /webinar\/index\.html.*non-whitespace bytes after <\/html>/)
  assert.doesNotMatch(result.log, /Release manifest (?:omitted|failed)/)
  assert.equal(readFileSync(join(output, webinar), 'utf8'), corrupted)
})

test('postgenerate also rejects non-whitespace bytes on other HTML files', (t) => {
  const { postgenerate, write } = fixture(t)
  write('another/index.html', Buffer.concat([Buffer.from(html), Buffer.from([0xa0])]))
  const result = postgenerate()
  assert.equal(result.status, 1, result.log)
  assert.match(result.log, /another\/index\.html.*non-whitespace bytes after <\/html>/)
})

test('postgenerate requires the shared webinar HTML file', (t) => {
  const { output, postgenerate } = fixture(t)
  rmSync(join(output, webinar))
  const result = postgenerate()
  assert.equal(result.status, 1, result.log)
  assert.match(result.log, /webinar\/index\.html.*missing/)
})
