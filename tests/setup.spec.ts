import { test, expect } from "@playwright/test"

test("mobile sign in and backend health", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 })
  await page.goto("/connection")
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel("Email or local username").fill("admin")
  await page.getByLabel("Password").fill("admin")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await page.goto("/connection")
  await expect(page.getByRole("status")).toHaveText("Connected")
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.getByRole("button", { name: "Toggle Sidebar" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
})
