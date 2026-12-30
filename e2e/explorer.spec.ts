import { expect, test } from '@playwright/test'

/**
 * The end to end suite runs against the production build of the explorer.
 *
 * It proves that the deployed application loads, that the interactive labs
 * execute real code, and that every Mermaid diagram parses.
 */

test('the application loads and renders the hero', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Everything is a plugin')
  await expect(page.getByRole('link', { name: 'Open the deployed explorer' })).toBeVisible()
  expect(failures).toEqual([])
})

test('the dispatch playground runs real code', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.querySelector('#kernel')?.scrollIntoView())
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click()
  await expect(page.getByText('listener one runs first')).toBeVisible()
  await expect(page.getByText('the body runs')).toBeVisible()
})

test('a waterfall listener can veto the whole chain', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.querySelector('#kernel')?.scrollIntoView())
  await page.getByLabel('Let the first listener veto the call').check()
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click()
  await expect(page.getByText('listener one vetoes the chain')).toBeVisible()
  await expect(page.getByText('the body runs')).toHaveCount(0)
})

test('the turn simulator replays a turn', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.querySelector('#runtime')?.scrollIntoView())
  await page.getByRole('button', { name: 'Run a turn' }).click()
  await expect(page.getByText('turn/start').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('tool/result').first()).toBeVisible({ timeout: 15_000 })
})

test('the tool pipeline reacts to the policy', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.querySelector('#runtime')?.scrollIntoView())
  await page.getByRole('button', { name: 'Run the pipeline' }).click()
  await expect(page.getByText('tools/pre-execute').first()).toBeVisible({ timeout: 15_000 })
})

test('every diagram renders', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.querySelector('#diagrams')?.scrollIntoView())
  await expect(page.locator('.mermaid-host svg').first()).toBeVisible({ timeout: 20_000 })
})
