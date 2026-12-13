import { expect, test } from '@playwright/test'

const events = [
  { id: 'public-live', title: 'Planning your next chapter', description: 'Join Anne for a practical conversation about the Solagree process.', host: 'Anne', startsAt: '2026-11-01T18:00:00Z', timeZone: 'America/New_York', format: 'live', audience: 'public', state: 'upcoming' },
  { id: 'public-recorded', title: 'A guide to structured divorce', description: 'Explore the choices available to you and your family.', host: 'Amanda', startsAt: null, timeZone: null, format: 'on_demand', audience: 'public', state: 'on_demand' },
  { id: 'public-recorded-two', title: 'A second guide', description: 'A separate recording.', host: 'Amanda', startsAt: null, timeZone: null, format: 'on_demand', audience: 'public', state: 'on_demand' },
  { id: 'public-past', title: 'Working together', description: 'Our recent session.', host: 'Anne', startsAt: '2026-01-01T18:00:00Z', timeZone: 'America/New_York', format: 'live', audience: 'public', state: 'recording_coming_soon' }
]

test('both public webinar addresses retain their query and attorney registration page', async ({ page }) => {
  await page.route(/\/api\/public\/webinars$/, route => route.fulfill({ json: { webinars: [] } }))
  for (const [source, linkName, path] of [
    ['/attorneys', 'Watch the Partner Briefing', '/webinar/'],
    ['/webinars', 'Register to watch: Add flat-fee cases without adding staff', '/webinar']
  ]) {
    await page.goto(source)
    const briefing = page.getByRole('link', { name: linkName, exact: true }).first()
    await expect(briefing).toHaveAttribute('href', path)
    await briefing.click()
    await expect(page.getByRole('button', { name: 'Watch Now' })).toBeVisible()

    const response = await page.goto(`${path}?source=hir-753`)
    expect(response?.status()).toBe(200)
    await expect(page).toHaveURL(url => url.pathname === path && url.search === '?source=hir-753')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/webinar$/)
    await expect(page.getByRole('button', { name: 'Watch Now' })).toBeVisible()
  }
})

test('catalogue recovers from failure and safely handles an empty response', async ({ page }) => {
  let available = false
  await page.route(/\/api\/public\/webinars$/, async route => {
    await route.fulfill(available
      ? { json: { webinars: [] }, headers: { 'access-control-allow-origin': '*' } }
      : { status: 503, json: { message: 'Unavailable' }, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto('/webinars')
  await expect(page.getByRole('alert')).toContainText('Webinars are temporarily unavailable')
  available = true
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('.briefings__card')).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Register to watch: Add flat-fee cases without adding staff' })).toHaveAttribute('href', '/webinar')
  await expect(page.getByRole('link', { name: 'Register to watch: Lead the financial intake' })).toHaveAttribute('href', '/webinar/cdfa')
  await expect(page.locator('.briefings').getByRole('link', { name: 'Contact us', exact: true })).toHaveAttribute('href', '/contact')
})

test('catalogue states, mobile layout, branded gate and legacy routes', async ({ page, context }) => {
  await context.route(/\/api\/public\/webinars(?:\/|$)/, async route => {
    const path = new URL(route.request().url()).pathname
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' } })
      return
    }
    if (path.endsWith('/access')) {
      expect(route.request().postDataJSON()).toMatchObject({ businessEmail: 'avery@example.com', firstName: 'Avery', lastName: 'Quinn' })
      await route.fulfill({ json: { ok: true, accessPath: '/api/public/webinars/public-recorded/recording?token=fixture', expiresAt: '2026-11-01T18:15:00Z' }, headers: { 'access-control-allow-origin': '*' } })
      return
    }
    if (path.endsWith('/recording')) {
      await route.fulfill({ contentType: 'text/html', body: '<h1>Fixture recording</h1>' })
      return
    }
    const id = path.split('/').at(-1)
    await route.fulfill({ json: id === 'webinars' ? { webinars: events } : { webinar: events.find(e => e.id === id) }, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/webinars')
  await expect(page.locator('.webinar-catalog__card')).toHaveCount(4)
  await expect(page.locator('.briefings__card')).toHaveCount(3)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
  await expect(page.getByRole('link', { name: 'Register on Zoom' })).toHaveAttribute('href', /\/public-live\/register$/)
  await expect(page.getByText('Recording coming soon')).toBeVisible()
  await page.screenshot({ path: '/tmp/hir255-catalog-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: '/tmp/hir255-catalog-mobile.png', fullPage: true })
  await page.getByRole('link', { name: 'Watch webinar', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'A guide to structured divorce', level: 1 })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.screenshot({ path: '/tmp/hir255-detail-mobile.png', fullPage: true })
  await page.getByLabel('Business email').fill('avery@example.com')
  await page.getByLabel('First name', { exact: true }).fill('Avery')
  await page.getByLabel('Last name', { exact: true }).fill('Quinn')
  await page.getByLabel('State', { exact: true }).selectOption({ label: 'New York' })
  await page.getByRole('button', { name: 'Watch Now' }).click()
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/public-recorded\/recording\?token=fixture$/)
  await expect(page.getByRole('button', { name: 'open the recording in a new tab' })).toBeVisible()
  await expect(page.locator('a[href*="token="]')).toHaveCount(0)
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'open the recording in a new tab' }).click()
  const popup = await popupPromise
  await expect(popup).toHaveURL(/\/public-recorded\/recording\?token=fixture$/)
  expect(await popup.evaluate(() => window.opener)).toBeNull()
  await popup.close()
  for (const path of ['/webinar', '/webinar/cdfa']) {
    await page.goto(path)
    await expect(page.getByRole('button', { name: 'Watch Now' })).toBeVisible()
  }
})

test('emailed fragments resolve once, remove themselves, and recover safely', async ({ page }) => {
  await page.route(/\/api\/public\/webinars(?:\/|$)/, async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/access')) {
      expect(route.request().postDataJSON()).toMatchObject({ businessEmail: 'avery@example.com' })
      await route.fulfill({ json: { ok: true, accessPath: '/api/public/webinars/public-recorded/recording?token=renewed', expiresAt: '2026-11-01T18:15:00Z' }, headers: { 'access-control-allow-origin': '*' } })
      return
    }
    if (path.endsWith('/access/resolve')) {
      const token = route.request().postDataJSON()?.token
      if (token === 'expired' || token === 'malformed') {
        await route.fulfill({
          status: token === 'expired' ? 410 : 404,
          json: { message: token === 'expired' ? 'Expired' : 'Invalid' },
          headers: { 'access-control-allow-origin': '*' }
        })
        return
      }
      await route.fulfill({ json: { ok: true, accessPath: '/api/public/webinars/public-recorded/recording?token=fixture', expiresAt: '2026-11-01T18:15:00Z' }, headers: { 'access-control-allow-origin': '*' } })
      return
    }
    if (path.endsWith('/recording')) {
      await route.fulfill({ contentType: 'text/html', body: '<h1>Fixture recording</h1>' })
      return
    }
    const id = path.split('/').at(-1)
    await route.fulfill({
      json: id === 'webinars'
        ? { webinars: events }
        : { webinar: events.find(event => event.id === id) },
      headers: { 'access-control-allow-origin': '*' }
    })
  })

  await page.goto('/webinars/public-recorded#access_token=fixture')
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/public-recorded\/recording\?token=fixture$/)
  await expect(page).toHaveURL(/\/webinars\/public-recorded$/)
  await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer')
  await expect(page.locator('iframe')).toHaveAttribute('referrerpolicy', 'no-referrer')
  await expect(page.locator('a[href*="token="]')).toHaveCount(0)
  await expect(page.evaluate(() => [
    ...Object.values(localStorage),
    ...Object.values(sessionStorage)
  ].join('|'))).resolves.not.toContain('fixture')

  // Opening another email link while already here is a hash-only navigation.
  await page.goto('/webinars/public-recorded#access_token=expired')
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.getByText('This access link has expired. Submit the form below to request another viewing link.')).toBeVisible()
  await expect(page).toHaveURL(/\/webinars\/public-recorded$/)
  await page.goto('/webinars/public-recorded#access_token=fixture')
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/public-recorded\/recording\?token=fixture$/)
  await expect(page).toHaveURL(/\/webinars\/public-recorded$/)

  await page.getByRole('link', { name: 'All webinars & events' }).click()
  await page.getByRole('link', { name: 'A second guide' }).click()
  await expect(page.locator('iframe')).toHaveCount(0)

  await page.goto('/webinars/public-recorded#access_token=expired')
  await expect(page.getByText('This access link has expired. Submit the form below to request another viewing link.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Watch Now' })).toBeVisible()
  await expect(page).toHaveURL(/\/webinars\/public-recorded$/)

  await page.getByLabel('Business email').fill('avery@example.com')
  await page.getByLabel('First name', { exact: true }).fill('Avery')
  await page.getByLabel('Last name', { exact: true }).fill('Quinn')
  await page.getByLabel('State', { exact: true }).selectOption({ label: 'New York' })
  await page.getByRole('button', { name: 'Watch Now' }).click()
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/public-recorded\/recording\?token=renewed$/)

  await page.getByRole('link', { name: 'All webinars & events' }).click()
  await page.evaluate(() => window.history.replaceState(null, '', '/webinars/public-recorded#access_token=malformed'))
  await page.reload()
  await expect(page.getByText('We could not verify this access link. Submit the form below to request a new one.')).toBeVisible()
  await expect(page).toHaveURL(/\/webinars\/public-recorded$/)

  await page.getByRole('link', { name: 'All webinars & events' }).click()
  await page.getByRole('link', { name: 'A second guide' }).click()
  await expect(page.getByText(/We could not verify this access link/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Watch Now' })).toBeVisible()
})

test('a private event never exposes a lead gate or recording through an emailed token', async ({ page }) => {
  await page.route(/\/api\/public\/webinars\//, async route => {
    await route.fulfill({ status: 404, json: { message: 'Webinar unavailable' }, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto('/webinars/partner-only#access_token=private-fixture')
  await expect(page.getByRole('heading', { name: 'Webinar unavailable' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Watch Now' })).toHaveCount(0)
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page).toHaveURL(/\/webinars\/partner-only$/)
})
