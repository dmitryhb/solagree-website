# Optional nginx policy for the static website

Host operators install these snippets through a separately reviewed hosting
change. The artifact publisher continues to use its existing loopback
validation. Before enabling the snippets, compare the effective server blocks
(`nginx -T` on the authorized host), inherited headers and TLS setup for staging
and production. Confirm HTTPS readiness for the covered host and its subdomains
before enabling `Strict-Transport-Security` with `includeSubDomains`.

## Server integration

- Install `solagree-header-maps.conf` in `http` scope and include it once.
- In each reviewed website HTTPS server, keep `legacy-redirects.conf` and
  `co-branded-noindex.conf`. Include `solagree-static-routing.conf` in place
  of the current `location /` fallback, and reconcile any existing 404 handler
  with `/404/index.html`. Keep the site's `index index.html`, TLS, ACME and
  authentication rules.
- Include `solagree-security-headers.conf` in the same HTTPS server. Nginx 1.27
  locations with their own `add_header` use a separate header list. Repeat the
  security include in those locations and preserve applicable robots and host
  headers there. In particular, keep the existing immutable asset caching in
  `/_nuxt/`. The HTML cache header is selected using the response Content-Type,
  including HTML served through internal redirects.
- Include `solagree-staging-noindex.conf` only on staging, alongside BasicAuth.
  Repeat it in staging locations with their own headers. The header protects
  the initial response and staging HTML independently has the robots meta tag.
- Reconcile existing CSP and `X-Frame-Options` before enabling the policy.
  External framing must remain available for partner embeds at `/go/:slug/embed`
  and `/cdfa/go/:slug/embed`, the existing `/co-branded/:slug/embed` alias and
  the documented `/quiz/embed` host integration. These exceptions also cover
  the directory and generated `index.html` forms. Other routes use
  `frame-ancestors 'self'`.

Unmatched ordinary paths serve the generated error page with HTTP 404. The
existing dynamic locations for `/go/`, `/cdfa/go/`, `/meet/` and `/webinars/`
continue to serve the SPA shell with an initial noindex header for their dynamic
paths. Both legacy `/co-branded/:slug` forms still reach the SPA so the redirect
to `/go/` retains browser query parameters and fragments. The exact `/webinars`
catalogue still serves its static page and stays indexable on production.

## Verification

Run the isolated fixture with a locally cached `nginx:1.27-alpine` image.

```bash
node --experimental-strip-types --test tests/static-host-policy-nginx.test.mts
```

Before a separately authorized reload, back up the applicable config and run
`nginx -t`. On staging, verify HTML and asset cache policies, BasicAuth, robots
headers, the custom 404, both consult aliases, the partner embeds and the public
quiz embed. Prepare a broader `Content-Security-Policy-Report-Only` policy after
inventorying the live origins for Portal, Cal.com, Vimeo, GA and Tag Manager.
Review reports while exercising those integrations on staging before expanding
enforcement.
