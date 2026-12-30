/**
 * Capture the screenshots of the explorer.
 *
 * The script builds the production bundle, serves it locally and walks the
 * application with a real browser. Every screenshot ends up in the repository
 * so the readme can show the working product.
 */

import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(here, '..')
const outputDirectory = resolve(repositoryRoot, 'docs/images')
const port = Number(process.env.SCREENSHOT_PORT ?? 4174)
const baseUrl = `http://localhost:${port}`

/** Wait until the preview server answers. */
async function waitForServer(url, timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // The server is not up yet.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 500))
  }
  throw new Error('The preview server did not start in time.')
}

/** Start the preview server of the production build. */
function startPreview() {
  const child = spawn(
    'npx',
    ['vite', 'preview', '--port', String(port), '--strictPort'],
    { cwd: resolve(repositoryRoot, 'apps/explorer'), stdio: 'ignore' },
  )
  return child
}

/** Capture the whole walkthrough. */
async function main() {
  await rm(outputDirectory, { recursive: true, force: true })
  await mkdir(outputDirectory, { recursive: true })

  const server = startPreview()
  try {
    await waitForServer(baseUrl)
    const browser = await chromium.launch()
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: 'dark',
    })
    const page = await context.newPage()
    const shots = []

    const capture = async (name, options = {}) => {
      const file = resolve(outputDirectory, `${name}.png`)
      await page.screenshot({ path: file, ...options })
      shots.push(name)
    }

    await page.goto(baseUrl, { waitUntil: 'networkidle' })
    await page.waitForSelector('h1')
    await page.waitForTimeout(900)
    await capture('01-overview-hero')

    await page.evaluate(() => document.querySelector('#kernel')?.scrollIntoView())
    await page.waitForTimeout(700)
    await page.getByRole('button', { name: 'Dispatch', exact: true }).click()
    await page.waitForTimeout(500)
    await capture('02-kernel-dispatch-playground')

    await page.evaluate(() => document.querySelector('#runtime')?.scrollIntoView())
    await page.waitForTimeout(700)
    await capture('03-runtime-plugin-tree')

    await page.getByRole('button', { name: 'Run a turn' }).click()
    await page.waitForTimeout(1800)
    await capture('04-runtime-turn-timeline')

    await page.evaluate(() => {
      const headings = Array.from(document.querySelectorAll('h3'))
      const target = headings.find((heading) => heading.textContent?.includes('Configure the policy'))
      target?.scrollIntoView()
    })
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Run the pipeline' }).click()
    await page.waitForTimeout(900)
    await capture('05-runtime-tool-pipeline')

    await page.evaluate(() => document.querySelector('#diagrams')?.scrollIntoView())
    await page.waitForTimeout(1600)
    await capture('06-diagrams-gallery')

    await page.evaluate(() => document.querySelector('#authoring')?.scrollIntoView())
    await page.waitForTimeout(700)
    await capture('07-authoring-samples')

    await page.evaluate(() => document.querySelector('#reference')?.scrollIntoView())
    await page.waitForTimeout(700)
    await capture('08-reference-glossary')

    await page.evaluate(() => document.querySelector('#deployment')?.scrollIntoView())
    await page.waitForTimeout(1600)
    await capture('09-delivery-pipeline')

    const mobile = await browser.newContext({
      viewport: { width: 414, height: 896 },
      deviceScaleFactor: 2,
      colorScheme: 'dark',
      isMobile: true,
      hasTouch: true,
    })
    const mobilePage = await mobile.newPage()
    await mobilePage.goto(baseUrl, { waitUntil: 'networkidle' })
    await mobilePage.waitForSelector('h1')
    await mobilePage.waitForTimeout(900)
    await mobilePage.screenshot({ path: resolve(outputDirectory, '10-mobile-overview.png') })
    shots.push('10-mobile-overview')

    const light = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: 'light',
    })
    const lightPage = await light.newPage()
    await lightPage.goto(baseUrl, { waitUntil: 'networkidle' })
    await lightPage.waitForSelector('h1')
    await lightPage.waitForTimeout(700)
    await lightPage.evaluate(() => {
      const button = Array.from(document.querySelectorAll('button')).find((element) =>
        element.getAttribute('aria-label') === 'Toggle the color scheme',
      )
      button?.click()
    })
    await lightPage.waitForTimeout(700)
    await lightPage.screenshot({ path: resolve(outputDirectory, '11-light-theme.png') })
    shots.push('11-light-theme')

    await browser.close()
    console.log('Captured ' + shots.length + ' screenshots:')
    for (const shot of shots) console.log('  docs/images/' + shot + '.png')
  } finally {
    server.kill('SIGTERM')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
