import { defineConfig } from '@playwright/test'

interface E2eSuiteOptions {
  spec: string | string[]
  port: number
  command: string
  /** Shell assignments prepended to the existing web-server command. */
  env?: string
  readyPath?: string
  timeout?: number
  testTimeout?: number
  outputDir?: string
  reuseExistingServer?: boolean
  channel?: string
  workers?: number
  deviceScaleFactor?: number
}

export function defineE2eSuite({
  spec,
  port,
  command,
  env,
  readyPath = '',
  timeout = 60_000,
  testTimeout,
  outputDir,
  reuseExistingServer = false,
  channel,
  workers,
  deviceScaleFactor
}: E2eSuiteOptions) {
  const baseURL = `http://127.0.0.1:${port}`

  return defineConfig({
    testDir: './tests',
    testMatch: spec,
    outputDir,
    timeout: testTimeout,
    workers,
    use: { baseURL, browserName: 'chromium', channel, deviceScaleFactor },
    webServer: {
      command: env ? `${env} ${command}` : command,
      url: `${baseURL}${readyPath}`,
      timeout,
      reuseExistingServer
    }
  })
}
