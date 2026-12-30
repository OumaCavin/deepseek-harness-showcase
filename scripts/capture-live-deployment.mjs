/**
 * Verify the live deployment and capture a screenshot of it.
 *
 * The script opens the published site in a real browser, exercises the
 * interactive labs and stores the result in the repository. It is the
 * end-to-end proof that the deployment works, not a local preview.
 */

import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(here, '..')
const outputDirectory = resolve(repositoryRoot, 'docs/images')
const liveUrl = process.env.LIVE_URL ?? 'https://oumacavin.github.io/deepseek-harness-showcase/'

/** Check the live deployment and capture it. */
async function main() {
  await mkdir(outputDirectory, { recursive: true })

  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
  })
  const page = await context.newPage()
  const failures = []
  page.on('pageerror', (error) => failures.push(error.message))

  const response = await page.goto(liveUrl, { waitUntil: 'networkidle' })
  if (!response || !response.ok()) throw new Error('The live site answered ' + (response ? response.status() : 'nothing'))

  await page.waitForSelector('h1')
  const heading = await page.getByRole('heading', { level: 1 }).innerText()
  if (!heading.includes('Everything is a plugin')) throw new Error('The hero heading did not render: ' + heading)

  await page.evaluate(() => document.querySelector('#runtime')?.scrollIntoView())
  await page.getByRole('button', { name: 'Run a turn' }).click()
  await page.getByText('tool/result').first().waitFor({ timeout: 20_000 })

  await page.evaluate(() => document.querySelector('#diagrams')?.scrollIntoView())
  await page.waitForTimeout(2500)

  const file = resolve(outputDirectory, '12-live-deployment.png')
  await page.screenshot({ path: file })
  await browser.close()

  if (failures.length) throw new Error('The live site reported page errors: ' + failures.join('; '))

  console.log('The live deployment at ' + liveUrl + ' loaded and the labs responded.')
  console.log('Captured docs/images/12-live-deployment.png')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
