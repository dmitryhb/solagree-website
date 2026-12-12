import { expect, test, type Locator, type Page, type Request } from '@playwright/test'
import { isRecord } from '../app/utils/guards'

interface PhoneFieldExpectation {
  selector: string
  accessibleName: string
  required: boolean
  validFormats: string[]
}

const hasRouteCaptureBody = (request: Request, referralCode: string | null): boolean => {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers()['content-type'] ?? '')) return false

  try {
    const body: unknown = JSON.parse(request.postData() ?? '')
    const entrySurface = referralCode === null ? 'website' : 'co_branded'
    if (!isRecord(body) || Object.keys(body).length !== 3 ||
      body.referralCode !== referralCode || body.entrySurface !== entrySurface) return false

    const { context } = body
    return context === null || (
      isRecord(context) && Object.keys(context).length === 2 &&
      typeof context.journeyId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(context.journeyId) &&
      typeof context.proof === 'string' && /^[a-f0-9]{64}$/.test(context.proof)
    )
  } catch {
    return false
  }
}

const observeFormRequests = (page: Page, baseURL: string | undefined) => {
  const unexpectedRequests: string[] = []
  const routeCaptureURL = new URL('/api/marketing-origin/capture', baseURL).href
  let navigation: { referralCode: string | null } | null = null

  page.on('request', (request) => {
    const method = request.method()
    const url = request.url()
    // The attribution plugin captures the route during hydration, before form interaction.
    if (navigation && method === 'POST' && url === routeCaptureURL &&
      request.resourceType() === 'fetch' && hasRouteCaptureBody(request, navigation.referralCode)) return

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      unexpectedRequests.push(`${method} ${url}`)
    }
  })

  return {
    unexpectedRequests,
    async navigate(path: string, referralCode: string | null = null) {
      navigation = { referralCode }
      try {
        await page.goto(path)
        await waitForHydration(page)
      } finally {
        navigation = null
      }
    }
  }
}

const patternConsoleErrors = (page: Page) => {
  const errors: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' && /pattern|regular expression/i.test(message.text())) {
      errors.push(message.text())
    }
  })

  return errors
}

const waitForHydration = async (page: Page) => {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  }))
}

const expectNativePhoneValidation = async (
  input: Locator,
  expectation: PhoneFieldExpectation,
  label: string
) => {
  await expect(input).toBeVisible()
  await expect(input).toHaveAccessibleName(expectation.accessibleName)
  await expect(input).toHaveAttribute('type', 'tel')
  await expect(input).toHaveAttribute('inputmode', 'tel')

  for (const phoneNumber of expectation.validFormats) {
    await input.fill(phoneNumber)
    await expect(input).toHaveValue(phoneNumber)

    expect(await input.evaluate((element) => {
      const validity = (element as HTMLInputElement).validity

      return {
        valid: validity.valid,
        patternMismatch: validity.patternMismatch,
        valueMissing: validity.valueMissing
      }
    }), `${label}: ${phoneNumber}`).toEqual({
      valid: true,
      patternMismatch: false,
      valueMissing: false
    })
  }

  await input.fill('abc')
  await expect(input).toHaveValue('abc')
  expect(await input.evaluate((element) => {
    const validity = (element as HTMLInputElement).validity

    return {
      valid: validity.valid,
      patternMismatch: validity.patternMismatch
    }
  }), `${label}: malformed value`).toEqual({
    valid: false,
    patternMismatch: true
  })

  await input.fill('')
  await expect(input).toHaveValue('')
  expect(await input.evaluate((element) => {
    const validity = (element as HTMLInputElement).validity

    return {
      valid: validity.valid,
      patternMismatch: validity.patternMismatch,
      valueMissing: validity.valueMissing
    }
  }), `${label}: empty value`).toEqual({
    valid: !expectation.required,
    patternMismatch: false,
    valueMissing: expectation.required
  })
}

test('application and consult phone inputs enforce their existing formats in Chromium', async ({ page, baseURL }) => {
  const { navigate, unexpectedRequests } = observeFormRequests(page, baseURL)
  const consoleErrors = patternConsoleErrors(page)
  const cases: Array<{ path: string, phone: PhoneFieldExpectation }> = [
    {
      path: '/attorney-application',
      phone: {
        selector: '#attorney-phone',
        accessibleName: 'Phone Number',
        required: true,
        validFormats: ['1-415-555-1234', '+1 415.555 1234', '(415) 555-1234']
      }
    },
    {
      path: '/cdfa-application',
      phone: {
        selector: '#cdfa-phone',
        accessibleName: 'Phone Number',
        required: true,
        validFormats: ['415-555-1234', '(415) 555-1234']
      }
    },
    {
      path: '/book-an-attorney-consult',
      phone: {
        selector: '#consult-phone',
        accessibleName: 'Phone',
        required: true,
        validFormats: ['415-555-1234', '(415) 555-1234']
      }
    }
  ]

  for (const { path, phone } of cases) {
    await navigate(path)
    await expectNativePhoneValidation(page.locator(phone.selector), phone, path)
    expect(unexpectedRequests).toEqual([])
  }

  expect(consoleErrors).toEqual([])
})

test('co-branded consult phone inputs preserve optional native validation in Chromium', async ({ page, baseURL }) => {
  const { navigate, unexpectedRequests } = observeFormRequests(page, baseURL)
  const consoleErrors = patternConsoleErrors(page)
  const slug = 'phone-qa'

  await page.route('**/api/public/*co-branded-pages/*', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        slug,
        companyName: 'QA Example',
        attorneyName: 'QA Partner',
        phoneNumber: '415-555-1234'
      })
    })
  })

  for (const path of [`/go/${slug}`, `/cdfa/go/${slug}`]) {
    await navigate(path, slug)
    await page.locator('.co-branded-page__hero-cta').click()

    const phone = {
      selector: '#co-branded-phone',
      accessibleName: 'Phone (optional)',
      required: false,
      validFormats: ['415-555-1234', '(415) 555-1234']
    }
    await expectNativePhoneValidation(page.locator(phone.selector), phone, path)

    await page.locator('.co-branded-consult-modal__close').click()
    expect(unexpectedRequests).toEqual([])
  }

  expect(consoleErrors).toEqual([])
})
