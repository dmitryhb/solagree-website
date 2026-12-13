# Solagree Website

Public Solagree marketing website built with Nuxt.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://solagree.local:3003`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Project Docs

- [API patterns](docs/api-patterns.md)
- [Code style](docs/code-style.md)
- [Solagree quiz host contract](docs/solagree-quiz-host-contract.md)

## Code Quality

Run ESLint before handing work to review:

```bash
npm run lint
```

For a focused pass on locally changed Vue and TypeScript files, pass file paths
directly to ESLint:

```bash
npx eslint app/components/ExampleComponent.vue app/utils/example.ts
```

## Testing

Install the npm dependencies before running tests:

```bash
npm ci
```

Before opening a pull request, run the local `verify` gate. It runs lint,
type checking, and the local unit, component, and `node:test` suites.

```bash
npm run verify
```

The aggregate command runs `npm run test:vitest` for Vue, Nuxt, and component
tests, then `npm run test:node` for TypeScript `node:test` suites. It does not
start a browser or call external providers. Individual `test:*` scripts remain
available for focused checks.

Browser acceptance uses Playwright and is kept separate because it requires a
local browser installation and starts a local web server:

```bash
npm run test:e2e:all
npm run test:e2e:initial-consult-booking
npm run test:e2e:case-qualifier
npm run test:e2e:resources
```

Run the aggregate command for full browser acceptance. It runs the suites in
sequence so suites sharing port 3116 can each start their own server. Use the
individual `test:e2e:<suite>` scripts for focused runs. Most suites require
Google Chrome. `test:e2e:portal-transport` uses Playwright's bundled Chromium.

These commands use the repository's npm-installed `vite` and `nuxt` binaries.
They are local browser checks; provider-backed acceptance needs the required
provider configuration and must be run deliberately outside `npm test`.

## Refactor baselines

Behavior-preserving refactors (epic HIR-705) prove "nothing changed" with two snapshots.
Results go to `baseline-output/`, which is git-ignored and never committed.

Static output: normalizes every `.output/public/**/*.html`, `_payload.json` and `sitemap.xml`
(drops HTML comments, content hashes in `/_nuxt/*` names, the Nuxt build id, prerender timestamps,
the stray tail after `</html>` and whitespace) and hashes each page twice: normalized markup and visible
text. It also hashes the `_nuxt/*.css` rules (sorted selector list and full rule text). Two builds of the
same commit give an identical file.

```bash
# before the task, on the base commit
npm run generate
npm run baseline:static -- --out baseline-output/static-before.json

# after the task
npm run generate
npm run baseline:static -- --compare baseline-output/static-before.json
```

`--compare` prints one line per changed, added or removed page (`[pages]` markup, `[textContent]` visible text,
`[payloads]` Nuxt payloads, `[css]` rule counts and hashes) and exits 1 on any difference. Without
`--compare` the script writes `baseline-output/static-output.json`; its `overallHash` is the single value to quote.
Use `--dir <path>` to read a copy of the output instead of `.output/public`.

Test inventory: `vitest list --json` for the `unit` and `client-flags` projects, every `node --test` file with its tests, and
`playwright test --list` for all Playwright configs. `node --test` cannot list without running, so those files are
executed once (about 1.5 minutes in total). The inventory uses the original Vitest config names as keys to keep
existing baselines comparable.

```bash
npm run baseline:tests -- --out baseline-output/tests-before.json
npm run baseline:tests -- --compare baseline-output/tests-before.json
```

A refactor must report no `REMOVED` or `STATUS` lines; `ADDED` lines are fine when the task adds tests.

## Portal API integration

The attorney application and Solagree consult forms submit to the Solagree Portal API.

Attorney and CDFA forms also read the portal's current approved Terms of Service from `GET /api/public/professional-terms` in the browser. Until the portal publishes an approved document URL and version, both application forms show that submissions are unavailable. The website submits the displayed version and URL with the checkbox so a changed document requires review again. Configure the website origin in the portal's public attorney/CDFA origin allowlists. The website is static, so this lookup depends on the live portal endpoint after deployment.

If the portal reports that terms changed while a form was open, the form refreshes the terms link/version and clears the checkbox so the applicant must review the new version before retrying.
The header login link points to the Solagree Portal web app.

```bash
NUXT_PUBLIC_PORTAL_URL=http://solagree-portal.local:3004
NUXT_PUBLIC_PORTAL_API_BASE_URL=http://solagree-portal.local:3004
```

Configure `NUXT_PUBLIC_PORTAL_URL` as the Portal application origin used for
browser navigation.

Configure `NUXT_PUBLIC_PORTAL_API_BASE_URL` as the Portal application origin, not the
individual API route. The website app appends the API path itself.

Correct local configuration:

```bash
NUXT_PUBLIC_PORTAL_URL=http://solagree-portal.local:3004
NUXT_PUBLIC_PORTAL_API_BASE_URL=http://solagree-portal.local:3004
```

Incorrect configuration:

```bash
NUXT_PUBLIC_PORTAL_API_BASE_URL=http://solagree-portal.local:3004/api
NUXT_PUBLIC_PORTAL_API_BASE_URL=http://solagree-portal.local:3004/api/attorney-applications
```

With the correct value, the attorney application form submits to:

```text
${NUXT_PUBLIC_PORTAL_API_BASE_URL}/api/attorney-applications
```

The consult request form submits to:

```text
${NUXT_PUBLIC_PORTAL_API_BASE_URL}/api/consult-requests
```

## Initial Consult booking

`/book-a-solagree-consult` uses Cal.com for Initial Consult availability, booking questions, and payment. Configure every published event as a Cal.com path (not a full URL) before deploying; the page deliberately stays unavailable if any published event path is missing or malformed.

```bash
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_FIRST_AVAILABLE_EVENT_PATH=initial-consults/initial-consult
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_TAJ_EVENT_PATH=initial-consults/initial-consult-taj
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_STACIE_EVENT_PATH=initial-consults/initial-consult-stacie
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_JESSICA_EVENT_PATH=initial-consults/initial-consult-jessica
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_UNPUBLISHED_CONSULTANTS=jessica
```

These paths are relative to Solagree's Cal.com organization origin, `https://solagree.cal.com`.

Meeting-method routing stays `mixed` by default. The prepared separate mode uses the existing
paths for Zoom and corresponding Phone paths; it requires an explicit Phone/Zoom choice before
mounting a calendar. Enable only as part of an authorized, coordinated provider/website release:

```bash
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_MEETING_METHOD_MODE=separate
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_FIRST_AVAILABLE_PHONE_EVENT_PATH=initial-consults/initial-consult-phone
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_TAJ_PHONE_EVENT_PATH=initial-consults/initial-consult-taj-phone
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_STACIE_PHONE_EVENT_PATH=initial-consults/initial-consult-stacie-phone
NUXT_PUBLIC_CALCOM_INITIAL_CONSULT_JESSICA_PHONE_EVENT_PATH=
```

Jessica is excluded before path validation. Separate mode requires all published Phone and Zoom
paths to be valid and distinct; incomplete/invalid configuration leaves booking unavailable.
The new Phone events are Hidden with a closed past date range during preparation; the old paths
still offer both methods until the authorized release. Do not enable separate mode against this
unreleased service state. See [method-routing preparation and release steps](docs/initial-consult-method-routing-2026-10-05.md).

### Visitor quiz answers

`NUXT_PUBLIC_INITIAL_CONSULT_QUIZ_ENABLED` defaults to `false`. A live completed visitor quiz can
send its visible answers directly to the Portal before opening the existing booking page. The
booking URL keeps its existing referral parameters. The Cal iframe receives only the opaque
`metadata[initial_consult_quiz_ref]` alongside the existing marketing context. The separate
confirmation credential stays in browser memory and goes only to the Portal with the original
booking UID. Direct booking, restored results, the partner case qualifier and an unavailable quiz
intake all use the ordinary booking flow. Expiry clears the confirmation credential without
restarting the current calendar.

The local embed SDK supplies the `bookingSuccessfulV2` event envelope used by the synthetic tests.
Keep capture off until a separately approved controlled check verifies the exact attached-frame
event and original UID after success for both paid booking methods, and confirms that the
authenticated Cal booking read preserves the opaque reference.


See `docs/initial-consult-booking.md` for event IDs, the verified non-secret Cal.com configuration, and the remaining production acceptance work.

The embed forwards only a compact allowlist of marketing identifiers: `ref`, `source`, and `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, and `utm_content`. Do not use the URL to pass contact details or other booking answers; Cal.com collects those in its own flow.

For local development:

- Add `127.0.0.1 solagree.local solagree-portal.local` to `/etc/hosts`.
- Run the website on `http://solagree.local:3003`.
- Run the portal on `http://solagree-portal.local:3004`.
- Set `NUXT_PUBLIC_SITE_URL=http://solagree.local:3003` in the website `.env`.
- Set `NUXT_PUBLIC_PORTAL_URL=http://solagree-portal.local:3004` in the website `.env`.
- Set `NUXT_PUBLIC_PORTAL_API_BASE_URL=http://solagree-portal.local:3004` in the website `.env`.
- Ensure the portal allows the website origin for public form API requests, for example `http://solagree.local:3003,http://localhost:3003,http://127.0.0.1:3003`.

For production, set `NUXT_PUBLIC_PORTAL_URL` to the public Portal web origin and `NUXT_PUBLIC_PORTAL_API_BASE_URL` to the public Portal origin that serves the Nitro API routes. If the website calls the Portal from a different origin, the Portal must include the website origin in the public form allowlist configuration.

For staging deployment, `npm run deploy:staging` defaults to:

```bash
NUXT_PUBLIC_SITE_URL=https://solagree.qamachine.com
NUXT_PUBLIC_PORTAL_URL=https://solagree-portal.qamachine.com/
NUXT_PUBLIC_PORTAL_API_BASE_URL=https://solagree-portal.qamachine.com/
```

These values are exported before `nuxt generate` so the generated static website sends attorney application and consult requests to:

```text
https://solagree-portal.qamachine.com/api/attorney-applications
https://solagree-portal.qamachine.com/api/consult-requests
```

If staging is protected with HTTP Basic authentication, pass both credentials to
the deployment process. They are used only for staging probes and are never
printed:

```bash
STAGING_BASIC_AUTH_USER='…' STAGING_BASIC_AUTH_PASSWORD='…' npm run deploy:staging
```

Leave both variables unset for a public staging site. The script rejects a
partially configured pair before it builds or uploads. Before upload, it also
detects a protected host and fails if credentials are absent or rejected. After
upload every dynamic probe and `/webinars` must return HTTP 200. Dynamic probes
must also return `X-Robots-Tag: noindex, nofollow`; `/webinars` must not.

For staging nginx, use the canonical
[`config/nginx/co-branded-noindex.conf`](config/nginx/co-branded-noindex.conf)
in the website server block before the SPA fallback. Do not copy the locations
into deployment runbooks.

## Admin intake pages

Direct-share intake form pages are served under:

```text
/meet/:slug
/meet/:slug/thank-you
```

Legacy `/c/:slug` URLs redirect to `/meet/:slug`.

The website verifies the slug against the Portal public API before rendering:

```text
${NUXT_PUBLIC_PORTAL_API_BASE_URL}/api/public/admin-intakes/:slug
```

Unknown slugs render the site's standard 404 page — no form is shown and no
PII is exposed. These pages carry a `noindex` meta tag and are not linked from
the website navigation, footer, or sitemap.

The complete `config/nginx/co-branded-noindex.conf` snippet also sends
`X-Robots-Tag: noindex, nofollow` on the first HTTP response for every `/meet/*`
path, including thank-you pages, unknown slugs, and any matching static files.
The named SPA fallback preserves this header before client hydration. See the
[route indexing policy](docs/route-indexing-policy.md) for the sitemap and HTTP
contract and its local nginx checks.

## Co-branded partner pages

Published co-branded partner pages are served by the website under:

```text
/go/:slug
/go/:slug/embed
/cdfa/go/:slug
/cdfa/go/:slug/embed
```

The website fetches page data from the Portal public API:

```text
${NUXT_PUBLIC_PORTAL_API_BASE_URL}/api/public/co-branded-pages/:slug
${NUXT_PUBLIC_PORTAL_API_BASE_URL}/api/public/cdfa-co-branded-pages/:slug
```

Because the staging website deploys as static Nuxt output, nginx must route
dynamic paths to Nuxt's generated fallback file. The staging website server block
must include:

```nginx
location / {
    try_files $uri $uri/ /200.html;
}
```

`npm run deploy:staging` checks this after upload by requesting dynamic routes
and requiring HTTP 200 with noindex. Use `--skip-route-check` only when
the server fallback is being changed separately.

### Co-branded routes are non-indexable

Co-branded page configuration only loads on the client behind the static
`/200.html` fallback, and the initial HTML shell is shared by every unmatched
URL, so a client-side `noindex` meta tag alone is not crawler-visible on the
initial response. Until the site has a server/prerender source of valid slugs,
every `/go/*` and `/cdfa/go/*` URL is treated as non-indexable:

- nginx sends `X-Robots-Tag: noindex, nofollow` on the initial HTTP response for
  `/go/*` and `/cdfa/go/*` (production installs `config/nginx/co-branded-noindex.conf`
  automatically; staging must include the complete canonical snippet directly
  in its server block, including its server-scoped header configuration —
  copying only the location blocks is insufficient).
- The rendered app applies `noindex, nofollow` meta after hydration as a
  second layer, including the embed routes.
- `robots.txt` deliberately has no `Disallow` rules for these paths: crawlers
  must fetch these URLs to see the noindex signal, and robots.txt is not a
  substitute for noindex.

Under static hosting, a missing slug **cannot** return a true HTTP 404 — it
returns HTTP 200 with the noindex header above and renders the site's 404 page
after the Portal confirms the slug is missing (a noindexed soft-404). Portal or
configuration failures render the site error page with their own status code
instead of a 404. See
[production deployment](docs/production-deployment.md#dynamic-urls-cannot-return-a-true-http-404)
for the full limitation notes.

The staging Portal `.env` must allow the website origin for public form submissions:

```bash
PUBLIC_ATTORNEY_APPLICATION_ALLOWED_ORIGINS=https://solagree.qamachine.com,https://www.solagree.com,https://solagree.com
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

The approved October 6, 2026 Partner Terms snapshot and publication/rollback rules are documented in [Partner Terms](docs/partner-terms.md). Its versioned directory must survive later deployments.
