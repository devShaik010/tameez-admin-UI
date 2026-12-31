import { test, expect } from "@playwright/test"

test("dashboard and all resource screens render without backend requests", async ({
  page,
}) => {
  const errors: string[] = [],
    api: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/"))
      api.push(request.url())
  })
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible()
  await expect(page.getByText("Total sales", { exact: true })).toBeVisible()
  await expect(page.getByText("Sales overview", { exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "TMZ-DEMO-1049" })).toBeVisible()
  for (const [path, name] of [
    ["categories", "Categories"],
    ["products", "Products"],
    ["stock", "Stock"],
    ["orders", "Orders"],
    ["payments", "Payments"],
    ["shipments", "Shipments"],
  ]) {
    await page.goto(`/${path}`)
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible()
    await expect(page.getByRole("table")).toBeVisible()
    await expect(page.getByText("Loading records…")).toHaveCount(0)
  }
  expect(api).toEqual([])
  expect(errors).toEqual([])
})

test("products search, empty state, validation and browser-local save", async ({
  page,
}) => {
  await page.goto("/products")
  await page
    .getByRole("textbox", { name: "Search products" })
    .fill("no-such-product")
  await expect(
    page.getByText("No records found. Adjust your search or filters.")
  ).toBeVisible()
  await page.getByRole("textbox", { name: "Search products" }).fill("")
  await page.getByRole("button", { name: "Add product", exact: true }).click()
  await page.getByRole("button", { name: "Save preview", exact: true }).click()
  await expect(page.getByText("Product name is required")).toBeVisible()
  await page.getByLabel("Product name", { exact: true }).fill("UI Test Gloves")
  await page.getByLabel("SKU", { exact: true }).fill("TMZ-UI-TEST")
  await page.getByLabel("Price (₹)", { exact: true }).fill("1299.50")
  await page.getByRole("button", { name: "Save preview", exact: true }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByText("UI Test Gloves", { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText("UI Test Gloves", { exact: true })).toBeVisible()
  await page
    .getByRole("textbox", { name: "Search products" })
    .fill("UI Test Gloves")
  await expect(
    page.getByRole("cell", { name: "₹1,299.50", exact: true })
  ).toBeVisible()
})

test("stock adjustment validates quantity and appears in movement history", async ({
  page,
}) => {
  await page.goto("/stock")
  await page
    .getByRole("button", {
      name: "Actions for Everyday Hand Wraps",
      exact: true,
    })
    .click()
  await page
    .getByRole("menuitem", { name: "Adjust stock", exact: true })
    .click()
  await page.getByLabel("Quantity change (+ / −)", { exact: true }).fill("-4")
  await page.getByLabel("Reason", { exact: true }).fill("Demo stock check")
  await page.getByRole("button", { name: "Save preview adjustment" }).click()
  await expect(page.getByText("Quantity cannot go below zero.")).toBeVisible()
  await page.getByLabel("Quantity change (+ / −)", { exact: true }).fill("2")
  await page.getByRole("button", { name: "Save preview adjustment" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page
    .getByRole("button", {
      name: "Actions for Everyday Hand Wraps",
      exact: true,
    })
    .click()
  await page
    .getByRole("menuitem", { name: "Movement history", exact: true })
    .click()
  await expect(
    page.getByRole("cell", { name: "Demo stock check", exact: true })
  ).toBeVisible()
})

test("order details and status preview work", async ({ page }) => {
  await page.goto("/orders/o2")
  await expect(
    page.getByRole("heading", { name: "TMZ-DEMO-1048" })
  ).toBeVisible()
  await page.getByRole("combobox", { name: "Next order status" }).click()
  await page.getByRole("option", { name: "packed", exact: true }).click()
  await page.getByRole("button", { name: "Apply preview status" }).click()
  await expect(
    page.getByText("Preview status updated", { exact: true })
  ).toBeVisible()
  await page.getByRole("link", { name: "Back to orders" }).click()
  await expect(
    page.getByRole("heading", { name: "Orders", exact: true })
  ).toBeVisible()
})

test("all screens fit mobile and dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of [
    "/",
    "/products",
    "/categories",
    "/stock",
    "/orders",
    "/orders/o2",
    "/payments",
    "/shipments",
  ]) {
    await page.goto(path)
    await expect(page.getByText("Loading records…")).toHaveCount(0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth
      ),
      path
    ).toBe(false)
  }
  await page.getByRole("button", { name: "Switch to dark mode" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
})
