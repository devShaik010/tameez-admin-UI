import { test, expect } from "@playwright/test"

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login")
  await page.getByLabel("Email or local username").fill("admin")
  await page.getByLabel("Password").fill("admin")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
}

test("protects routes and signs in with the local account", async ({ page }) => {
  await page.goto("/products")
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel("Email or local username").fill("admin")
  await page.getByLabel("Password").fill("wrong")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("Invalid credentials")
  await page.getByLabel("Password").fill("admin")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test("renders live resource screens and guided stock action", async ({ page }) => {
  await login(page)
  for (const label of ["Categories", "Products", "Stock", "Orders", "Payments", "Shipments"]) {
    await page.getByRole("link", { name: label, exact: true }).click()
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible()
    await expect(page.getByRole("table")).toBeVisible()
  }
  await page.getByRole("link", { name: "Stock", exact: true }).click()
  await page.getByRole("button", { name: /Actions for Tameez/ }).first().click()
  await page.getByRole("menuitem", { name: "Adjust stock" }).click()
  await expect(page.getByRole("dialog")).toContainText("on hand")
  await expect(page.getByRole("dialog")).toContainText("After:")
  await page.getByRole("button", { name: "Cancel" }).click()
})

test("order detail shows permitted next steps and stock effect", async ({ page }) => {
  await login(page)
  await page.getByRole("link", { name: "Orders", exact: true }).click()
  await page.getByRole("link", { name: /TMZ-SAMPLE/ }).first().click()
  await expect(page.getByText("Fulfillment progress")).toBeVisible()
  await page.getByRole("button", { name: "Mark confirmed" }).click()
  await expect(page.getByRole("dialog")).toContainText("deducts each item from stock once")
  await page.getByRole("button", { name: "Back", exact: true }).click()
})
