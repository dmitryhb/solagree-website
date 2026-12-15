import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { artifactFiles } from '../scripts/lib/release-artifact.mjs'
import { releaseFixture } from './fixtures/release-deploy.mjs'

function fixtureFor(t) {
  const fixture = releaseFixture('production')
  t.after(() => fixture.cleanup())
  return fixture
}

test('production confirmation is required before building or contacting the destination', (t) => {
  const fixture = fixtureFor(t)
  const override = { DEPLOY_CONFIRM_PRODUCTION: '' }
  for (const options of [[], ['--inspect'], ['--skip-build', '--dry-run'], [`--rollback=${'a'.repeat(64)}`]]) {
    const result = fixture.deploy('production', options, override)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /DEPLOY_CONFIRM_PRODUCTION/)
    assert.doesNotMatch(result.stdout, /Generating static output/)
    assert.equal(result.log, '')
  }
  const direct = spawnSync(process.execPath, ['scripts/release-upload.mjs', '--inspect'], {
    cwd: fixture.directory, env: { ...fixture.env, ...override }, encoding: 'utf8'
  })
  assert.equal(direct.status, 1)
  assert.match(direct.stderr, /DEPLOY_CONFIRM_PRODUCTION/)
  assert.equal(existsSync(fixture.store), false)
  const confirmed = fixture.deploy('production', ['--inspect', '--i-confirm-production-deploy'], override)
  assert.equal(confirmed.status, 0, confirmed.stderr)
  assert.match(confirmed.log, /ssh/)
})

test('empty production GA requires explicit disablement before SSH', (t) => {
  const fixture = fixtureFor(t)
  const refused = fixture.deploy('production', undefined, { ANALYTICS_DISABLED: '', NUXT_PUBLIC_GA_MEASUREMENT_ID: ' ' })
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /ANALYTICS_DISABLED=true/)
  assert.equal(refused.log, '')
  const allowed = fixture.deploy('production', undefined, { ANALYTICS_DISABLED: 'true' })
  assert.equal(allowed.status, 0, allowed.stderr)
})

function separateArtifact(fixture, booking = {}) {
  const config = {
    meetingMethodMode: 'separate',
    unpublishedConsultants: 'jessica',
    firstAvailableEventPath: 'initial-consults/first',
    tajEventPath: 'initial-consults/taj',
    stacieEventPath: 'initial-consults/stacie',
    firstAvailablePhoneEventPath: 'initial-consults/first-phone',
    tajPhoneEventPath: 'initial-consults/taj-phone',
    staciePhoneEventPath: 'initial-consults/stacie-phone',
    ...booking
  }
  for (const file of ['200.html', 'index.html', 'webinars/index.html']) {
    const path = join(fixture.output, file)
    writeFileSync(path, readFileSync(path, 'utf8').replace(/"initialConsultBooking":\{[^}]*\}/, `initialConsultBooking:${JSON.stringify(config).replaceAll(/"([A-Za-z]+)":/g, '$1:')}`))
  }
  fixture.manifest.files = artifactFiles(fixture.output)
  fixture.saveManifest()
}

for (const [description, phonePath] of [
  ['missing phone path', undefined],
  ['malformed phone path', 'https://cal.com/initial-consults/taj-phone'],
  ['duplicate phone path', 'INITIAL-CONSULTS/STACIE']
]) {
  for (const options of [[], ['--dry-run']]) {
    test(`production legacy ${options.length ? 'rollback dry run' : 'rollback'} refuses a ${description} even with approval`, (t) => {
      const fixture = fixtureFor(t)
      separateArtifact(fixture, { tajPhoneEventPath: phonePath })
      const release = fixture.seedTarget({}, { legacyRuntime: true })
      const previous = readlinkSync(fixture.target)
      const result = fixture.deploy('production', [`--rollback=${release}`, ...options], { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
      assert.equal(result.status, 1, result.stderr)
      assert.match(result.stderr, /Initial Consult.*event paths/)
      assert.equal(readlinkSync(fixture.target), previous)
      assert.doesNotMatch(result.log, /rsync/)
    })
  }
}

test('production legacy separate rollback previews and activates valid stored phone paths with explicit approval', (t) => {
  const fixture = fixtureFor(t)
  separateArtifact(fixture)
  const release = fixture.seedTarget({}, { legacyRuntime: true })
  const options = [`--rollback=${release}`]
  const previous = readlinkSync(fixture.target)
  const unapproved = fixture.deploy('production', [...options, '--dry-run'], { STAGING_NATIVE_ACTIVATION_APPROVED: 'true' })
  assert.equal(unapproved.status, 1, unapproved.stderr)
  assert.match(unapproved.stderr, /PRODUCTION_NATIVE_ACTIVATION_APPROVED=true/)
  const dryRun = fixture.deploy('production', [...options, '--dry-run'], { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
  assert.equal(dryRun.status, 0, dryRun.stderr)
  assert.equal(readlinkSync(fixture.target), previous)
  const approved = fixture.deploy('production', options, { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
  assert.equal(approved.status, 0, approved.stderr)
  assert.notEqual(readlinkSync(fixture.target), previous)
  assert.match(readFileSync(join(fixture.target, '200.html'), 'utf8'), /tajPhoneEventPath:"initial-consults\/taj-phone"/)
  assert.doesNotMatch(approved.log, /rsync/)
})

test('production legacy rollback checks booking paths on generated pages beyond the fallback', (t) => {
  const fixture = fixtureFor(t)
  separateArtifact(fixture)
  const catalogue = join(fixture.output, 'webinars/index.html')
  writeFileSync(catalogue, readFileSync(catalogue, 'utf8').replace('initial-consults/taj-phone', 'not-an-event-path'))
  fixture.manifest.files = artifactFiles(fixture.output)
  fixture.saveManifest()
  const release = fixture.seedTarget({}, { legacyRuntime: true })
  const previous = readlinkSync(fixture.target)
  const result = fixture.deploy('production', [`--rollback=${release}`, '--dry-run'], { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /webinars\/index\.html.*Initial Consult event paths/)
  assert.equal(readlinkSync(fixture.target), previous)
})

test('production separate mode requires production approval, including on rollback', (t) => {
  const fixture = fixtureFor(t)
  separateArtifact(fixture)
  const stagingApproval = { PRODUCTION_NATIVE_ACTIVATION_APPROVED: '', STAGING_NATIVE_ACTIVATION_APPROVED: 'true' }
  const refused = fixture.deploy('production', undefined, stagingApproval)
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /PRODUCTION_NATIVE_ACTIVATION_APPROVED/)
  assert.equal(refused.log, '')

  const approved = fixture.deploy('production', ['--skip-build'], { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
  assert.equal(approved.status, 0, approved.stderr)
  const active = JSON.parse(fixture.host({ mode: 'inspect' }).stdout)
  const refusedRollback = fixture.deploy('production', [`--rollback=${active.id}`], {
    ...stagingApproval, RELEASE_EXPECTED_TARGET_SHA256: active.sha256
  })
  assert.equal(refusedRollback.status, 1)
  assert.match(refusedRollback.stderr, /PRODUCTION_NATIVE_ACTIVATION_APPROVED/)
  assert.equal(JSON.parse(fixture.host({ mode: 'inspect' }).stdout).id, active.id)
})

test('approved production separate mode rejects malformed and duplicate published event paths', (t) => {
  for (const path of ['', 'https://cal.com/initial-consults/taj-phone', 'INITIAL-CONSULTS/STACIE']) {
    const fixture = fixtureFor(t)
    separateArtifact(fixture, { tajPhoneEventPath: path })
    const result = fixture.deploy('production', undefined, { PRODUCTION_NATIVE_ACTIVATION_APPROVED: 'true' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Initial Consult.*event paths/)
    assert.equal(result.log, '')
  }
})

test('production promotion and rollback keep Terms and host files while making the release manifest private', (t) => {
  const fixture = fixtureFor(t)
  const terms = 'legal/partner-terms/2026-10-06/index.html'
  const previous = fixture.seedTarget({ [terms]: 'approved Terms', '.htaccess': 'host config', '.well-known/token': 'challenge' }, { legacyRuntime: true })
  const result = fixture.deploy('production', ['--skip-build'])
  assert.equal(result.status, 0, result.stderr)
  const active = JSON.parse(fixture.host({ mode: 'inspect' }).stdout)
  const assertPreserved = () => {
    assert.equal(existsSync(join(fixture.target, 'release-manifest.json')), false)
    assert.deepEqual(JSON.parse(readFileSync(join(readlinkSync(fixture.target), '../bundle/artifact/release-manifest.json'))), fixture.manifest)
    assert.equal(readFileSync(join(fixture.target, terms), 'utf8'), 'approved Terms')
    assert.equal(readFileSync(join(fixture.target, '.htaccess'), 'utf8'), 'host config')
    assert.equal(readFileSync(join(fixture.target, '.well-known/token'), 'utf8'), 'challenge')
  }
  assertPreserved()
  const checked = fixture.deploy('production', [`--rollback=${previous}`, '--dry-run'])
  assert.equal(checked.status, 0, checked.stderr)
  assert.equal(JSON.parse(fixture.host({ mode: 'inspect' }).stdout).id, active.id)
  const restored = fixture.deploy('production', [`--rollback=${previous}`], { RELEASE_EXPECTED_TARGET_SHA256: active.sha256 })
  assert.equal(restored.status, 0, restored.stderr)
  assertPreserved()
})

test('unusable isolated nginx configuration leaves the previous public tree and host files intact', (t) => {
  const fixture = fixtureFor(t)
  const previous = fixture.seedTarget({ '.htaccess': 'host config' })
  fixture.executable('nginx', '#!/bin/sh\n[ "$5" = "-t" ] && exit 1\nexit 0\n')
  const result = fixture.deploy('production', ['--skip-build'])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /nginx.*-t.*non-zero/)
  assert.equal(JSON.parse(fixture.host({ mode: 'inspect' }).stdout).id, previous)
  assert.equal(readFileSync(join(fixture.target, '.htaccess'), 'utf8'), 'host config')
})

test('requires known SSH host keys for both transports and passes the reviewed CA to production probes', (t) => {
  const fixture = fixtureFor(t)
  const ca = join(fixture.directory, 'target-production-ca.pem')
  writeFileSync(ca, 'Fixture CA reference')
  const result = fixture.deploy('production', ['--skip-build'], {
    PRODUCTION_TLS_CA_CERT: ca, TEST_PRODUCTION_CA: ca
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.log, /^ssh .* -o StrictHostKeyChecking=yes /m)
  assert.match(result.log, /^rsync .* -e ssh .* -o StrictHostKeyChecking=yes /m)
  assert.match(result.log, /^tls \/go\//m)
  assert.match(result.log, /^tls \/about\/$/m)
})

test('retained curl probes ignore host defaults during production preflight and rollback', (t) => {
  const fixture = fixtureFor(t)
  // Older sealed runtimes invoke curl without -q. Exercise its real config
  // discovery on a local file, without making an HTTP request.
  const legacyRoutes = `
    import { execFileSync } from 'node:child_process'
    import { appendFileSync } from 'node:fs'
    export const checkRoutes = ({ httpContext, env }) => {
      const output = execFileSync('curl', ['-sS', 'file:///dev/null'], {
        env: { ...env, PATH: env.TEST_SYSTEM_PATH }, encoding: 'utf8'
      })
      if (output) throw new Error('inherited host curl configuration')
      appendFileSync(env.TEST_DEPLOY_LOG, 'legacy ' + httpContext + '\\n')
    }
  `
  const release = fixture.seedTarget({}, { legacyRuntime: true, legacyRoutes })
  const overrides = { CURL_HOME: join(fixture.directory, 'bin'), TEST_SYSTEM_PATH: process.env.PATH }
  writeFileSync(join(fixture.directory, 'bin/.curlrc'), 'write-out = "host defaults"\n')
  const begin = fixture.deploy('production', ['--skip-build'], overrides)
  assert.equal(begin.status, 0, begin.stderr)
  assert.match(begin.log, /^legacy public-production$/m)
  const active = JSON.parse(fixture.host({ mode: 'inspect' }).stdout)
  const rollback = fixture.deploy('production', [`--rollback=${release}`], {
    ...overrides, RELEASE_EXPECTED_TARGET_SHA256: active.sha256
  })
  assert.equal(rollback.status, 0, rollback.stderr)
  assert.equal(rollback.log.match(/^legacy public-production$/gm)?.length, 2)
  assert.match(rollback.log, /^legacy isolated-candidate$/m)
})
