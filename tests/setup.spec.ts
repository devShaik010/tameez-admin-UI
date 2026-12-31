import { test, expect } from "@playwright/test"

test("setup shell connects, collapses and switches themes", async ({
  page,
}) => {
  await page.route("**/api/v1/health", (route) =>
    route.fulfill({ json: { status: "ok", version: "0.1.0" } })
  )
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/connection")
  await expect(page.getByRole("status")).toHaveText("Connected")
  await expect(page.getByRole("cell", { name: "0.1.0" })).toBeVisible()
  await page.getByRole("button", { name: "Toggle Sidebar" }).click()
  await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute(
    "data-state",
    "collapsed"
  )
  await page.getByRole("button", { name: "Switch to dark mode" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator("html")).toHaveClass(/dark/)
  expect(errors).toEqual([])
})

test("backend errors can be retried", async ({ page }) => {
  let healthy = false
  await page.route("**/api/v1/health", (route) =>
    healthy
      ? route.fulfill({ json: { status: "ok", version: "0.1.0" } })
      : route.fulfill({ status: 503, json: { detail: "Unavailable" } })
  )
  await page.goto("/connection")
  await expect(page.getByRole("alert")).toContainText("Cannot connect")
  healthy = true
  await page.getByRole("button", { name: "Check connection" }).click()
  await expect(page.getByRole("status")).toHaveText("Connected")
})

test("loading and mobile layout", async ({ page }) => {
  await page.route("**/api/v1/health", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250))
    await route.fulfill({ json: { status: "ok", version: "0.1.0" } })
  })
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto("/connection")
  await expect(page.getByText("Checking the API…")).toBeVisible()
  await expect(page.getByRole("status")).toHaveText("Connected")
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  ).toBe(false)
  await page.getByRole("button", { name: "Toggle Sidebar" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
})
