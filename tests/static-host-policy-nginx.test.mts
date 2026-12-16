import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const image = 'nginx:1.27-alpine'
const hasLocalImage = spawnSync('docker', ['image', 'inspect', image], { stdio: 'ignore' }).status === 0
const nginxConfig = String.raw`error_log /dev/stderr notice;
events {}
http {
  include /policy/solagree-header-maps.conf;
  include /etc/nginx/mime.types;
  server {
    listen 8080 default_server;
    root /fixture/site;
    include /policy/legacy-redirects.conf;
    include /policy/co-branded-noindex.conf;
    include /policy/solagree-static-routing.conf;
    include /policy/solagree-security-headers.conf;
    location ^~ /_nuxt/ {
      include /policy/solagree-security-headers.conf;
      add_header Cache-Control "public, max-age=31536000, immutable";
      try_files $uri =404;
    }
  }
  server {
    listen 8081;
    root /fixture/site;
    include /policy/co-branded-noindex.conf;
    include /policy/solagree-static-routing.conf;
    include /policy/solagree-security-headers.conf;
    include /policy/solagree-staging-noindex.conf;
  }
}
`

test('nginx applies the optional response policy without breaking dynamic routes or embeds', {
  skip: !hasLocalImage && 'The nginx Docker image must already be available locally'
}, async () => {
  const runtimeDir = mkdtempSync(join(tmpdir(), 'solagree-static-host-'))
  const name = `solagree-static-host-${process.pid}`
  const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
  let started = false

  try {
    chmodSync(runtimeDir, 0o755)
    writeFileSync(join(runtimeDir, 'nginx.conf'), nginxConfig)
    for (const [file, body] of [
      ['index.html', 'Home'],
      ['200.html', 'SPA fallback'],
      ['404.html', 'Generic Nuxt fallback'],
      ['404/index.html', 'Solagree not-found page'],
      ['webinars/index.html', 'Webinar catalogue'],
      ['quiz/embed/index.html', 'Quiz embed'],
      ['_nuxt/app.js', '/* asset fixture */']
    ]) {
      const path = join(runtimeDir, 'site', file)
      const directory = dirname(path)
      mkdirSync(directory, { recursive: true })
      for (let parent = directory; parent !== runtimeDir; parent = dirname(parent)) {
        chmodSync(parent, 0o755)
      }
      writeFileSync(path, body, { mode: 0o644 })
      chmodSync(path, 0o644)
    }

    const policyDir = fileURLToPath(new URL('../config/nginx/', import.meta.url))
    const settings = ['--pull=never', '--rm',
      '-v', `${runtimeDir}:/fixture:ro`, '-v', `${policyDir}:/policy:ro`,
      '-v', `${join(runtimeDir, 'nginx.conf')}:/etc/nginx/nginx.conf:ro`]
    docker('run', ...settings, '--network', 'none', image, 'nginx', '-t')
    docker('run', ...settings, '-d', '--name', name, '-p', '127.0.0.1::8080', '-p', '127.0.0.1::8081', image)
    started = true

    const port = docker('port', name, '8080/tcp').match(/:(\d+)$/)?.[1]
    assert.ok(port, 'the temporary nginx must publish a loopback port')
    const baseUrl = `http://127.0.0.1:${port}`
    const stagingPort = docker('port', name, '8081/tcp').match(/:(\d+)$/)?.[1]
    assert.ok(stagingPort, 'the staging fixture must publish a loopback port')
    const stagingUrl = `http://127.0.0.1:${stagingPort}`
    const request = (path: string, origin = baseUrl) => fetch(`${origin}${path}`, { redirect: 'manual' })
    const deadline = Date.now() + 5_000
    while (true) {
      try {
        const response = await request('/')
        await response.arrayBuffer()
        break
      } catch (error) {
        if (!(error instanceof TypeError) || Date.now() >= deadline) throw error
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    }

    for (const [path, status, body, noindex, framed] of [
      ['/', 200, 'Home', false, false],
      ['/webinars', 200, 'Webinar catalogue', false, false],
      ['/webinars/event', 200, 'SPA fallback', true, false],
      ['/go/sample/', 200, 'SPA fallback', true, false],
      ['/go/sample/embed', 200, 'SPA fallback', true, true],
      ['/%67o/sample/%65mbed/?ref=one', 200, 'SPA fallback', true, true],
      ['/cdfa/go/sample/embed/?ref=one', 200, 'SPA fallback', true, true],
      ['/meet/sample/thank-you?ref=one', 200, 'SPA fallback', true, false],
      ['/co-branded/sample?ref=one', 200, 'SPA fallback', false, false],
      ['/co-branded/sample/embed?ref=one', 200, 'SPA fallback', false, true],
      ['/quiz/embed/?ref=one', 200, 'Quiz embed', false, true],
      ['/quiz/embed/index.html?ref=one', 200, 'Quiz embed', false, true],
      ['/quiz/embedded', 404, 'Solagree not-found page', false, false],
      ['/random-junk', 404, 'Solagree not-found page', false, false],
      ['/co-branded/sample/unrecognized', 404, 'Solagree not-found page', false, false]
    ] as const) {
      const response = await request(path)
      assert.equal(response.status, status, path)
      assert.equal(await response.text(), body, path)
      assert.equal(response.headers.get('x-robots-tag'), noindex ? 'noindex, nofollow' : null, path)
      assert.equal(response.headers.get('content-security-policy'), framed ? null : "frame-ancestors 'self'", path)
      assert.equal(response.headers.get('x-frame-options'), null, path)
      assert.equal(response.headers.get('cache-control'), 'no-cache', path)
      assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains', path)
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path)
      assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path)
      assert.equal(response.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()', path)
    }

    const trailingSlash = await request('/webinars/?source=legacy')
    assert.equal(trailingSlash.status, 301)
    assert.equal(new URL(trailingSlash.headers.get('location') ?? '', baseUrl).pathname, '/webinars')
    assert.equal(trailingSlash.headers.get('x-content-type-options'), 'nosniff')
    await trailingSlash.arrayBuffer()

    const alias = await request('/c/sample/thank-you?ref=one%26two&ref=three&empty=')
    assert.equal(alias.status, 301)
    assert.equal(new URL(alias.headers.get('location') ?? '', baseUrl).search, '?ref=one%26two&ref=three&empty=')
    assert.equal(new URL(alias.headers.get('location') ?? '', baseUrl).pathname, '/meet/sample/thank-you')
    await alias.arrayBuffer()

    const immutableAsset = await request('/_nuxt/app.js')
    assert.equal(immutableAsset.status, 200)
    assert.equal(immutableAsset.headers.get('cache-control'), 'public, max-age=31536000, immutable')
    assert.equal(immutableAsset.headers.get('x-content-type-options'), 'nosniff')
    await immutableAsset.arrayBuffer()

    for (const path of ['/', '/webinars', '/random-junk']) {
      const staging = await request(path, stagingUrl)
      assert.equal(staging.headers.get('x-robots-tag'), 'noindex, nofollow', path)
      await staging.arrayBuffer()
    }

    rmSync(join(runtimeDir, 'site', '200.html'))
    const missingFallback = await request('/meet/sample/thank-you')
    assert.equal(missingFallback.status, 404)
    assert.equal(missingFallback.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.equal(missingFallback.headers.get('cache-control'), 'no-cache')
    await missingFallback.arrayBuffer()
  } finally {
    if (started) spawnSync('docker', ['stop', name], { stdio: 'ignore' })
    rmSync(runtimeDir, { recursive: true, force: true })
  }
})
