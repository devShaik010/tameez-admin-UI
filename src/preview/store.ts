import { useSyncExternalStore } from "react"
import type { DataProvider } from "@refinedev/core"

export type Row = { id: string; [key: string]: unknown }
export type Resource =
  | "categories"
  | "products"
  | "stock"
  | "orders"
  | "payments"
  | "shipments"
  | "movements"
export type Dataset = Record<Resource, Row[]>
const key = "tameez-admin-ui-preview-v1"
const listeners = new Set<() => void>()
const date = (days: number) =>
  new Date(Date.now() - days * 86400000).toISOString()

function seed(): Dataset {
  const categories = [
    {
      id: "cat-gloves",
      name: "Boxing gloves",
      slug: "boxing-gloves",
      active: true,
    },
    { id: "cat-wraps", name: "Hand wraps", slug: "hand-wraps", active: true },
    {
      id: "cat-training",
      name: "Training essentials",
      slug: "training-essentials",
      active: false,
    },
  ]
  const products = [
    {
      id: "p1",
      name: "Strike Boxing Gloves",
      sku: "TMZ-STR-12",
      category: "Boxing gloves",
      price_paise: 249900,
      image: "/images/gloves-strike.webp",
      active: true,
    },
    {
      id: "p2",
      name: "Apex Training Gloves",
      sku: "TMZ-APX-14",
      category: "Boxing gloves",
      price_paise: 449900,
      image: "/images/gloves-green.webp",
      active: true,
    },
    {
      id: "p3",
      name: "Everyday Hand Wraps",
      sku: "TMZ-WRP-45",
      category: "Hand wraps",
      price_paise: 49900,
      image: "/images/wraps.webp",
      active: true,
    },
    {
      id: "p4",
      name: "Cobalt Boxing Gloves",
      sku: "TMZ-CBL-16",
      category: "Boxing gloves",
      price_paise: 349900,
      image: "/images/gloves-cobalt.webp",
      active: true,
    },
    {
      id: "p5",
      name: "Strike Sparring Gloves",
      sku: "TMZ-SPR-16",
      category: "Boxing gloves",
      price_paise: 299900,
      image: "/images/gloves-strike.webp",
      active: true,
    },
    {
      id: "p6",
      name: "Forest Training Gloves",
      sku: "TMZ-FRT-12",
      category: "Boxing gloves",
      price_paise: 399900,
      image: "/images/gloves-green.webp",
      active: false,
    },
    {
      id: "p7",
      name: "Competition Hand Wraps",
      sku: "TMZ-CWR-50",
      category: "Hand wraps",
      price_paise: 69900,
      image: "/images/wraps.webp",
      active: true,
    },
    {
      id: "p8",
      name: "Junior Boxing Gloves",
      sku: "TMZ-JNR-08",
      category: "Boxing gloves",
      price_paise: 199900,
      image: "/images/gloves-cobalt.webp",
      active: false,
    },
  ]
  const quantities = [24, 12, 3, 18, 7, 0, 4, 10]
  const stock = products.map((p, i) => ({
    id: p.id,
    product: p.name,
    sku: p.sku,
    quantity: quantities[i],
    threshold: 5,
  }))
  const statuses = [
    "pending",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "delivered",
    "pending",
    "cancelled",
    "delivered",
  ]
  const names = [
    "Aarav Shah",
    "Sara Khan",
    "Kabir Rao",
    "Aisha Patel",
    "Rohan Mehta",
    "Zoya Ali",
    "Vihaan Nair",
    "Anaya Singh",
    "Arjun Iyer",
  ]
  const cities = [
    "Mumbai",
    "Hyderabad",
    "Bengaluru",
    "Delhi",
    "Pune",
    "Chennai",
    "Kochi",
    "Jaipur",
    "Mumbai",
  ]
  const orders = statuses.map((status, i) => {
    const p = products[i % products.length]
    const quantity = i % 3 === 0 ? 2 : 1
    return {
      id: `o${i + 1}`,
      number: `TMZ-DEMO-${String(1049 - i)}`,
      customer: names[i],
      email: `sample${i + 1}@example.test`,
      city: cities[i],
      address: `Demo address, ${cities[i]}, India`,
      status,
      payment_status:
        status === "cancelled"
          ? "refunded"
          : i === 0 || i === 6
            ? "pending"
            : "paid",
      total_paise: Number(p.price_paise) * quantity,
      created_at: date(i),
      items: [{ ...p, quantity }],
    }
  })
  const payments = orders.map((order, i) => ({
    id: `pay${i + 1}`,
    order_id: order.id,
    order: order.number,
    customer: order.customer,
    amount_paise: order.total_paise,
    status: order.payment_status,
    provider: "PayU test preview",
    transaction_id:
      order.payment_status === "pending" ? "—" : `DEMO-PAYU-${1001 + i}`,
    created_at: order.created_at,
  }))
  const shipments = orders
    .filter((o) =>
      ["packed", "shipped", "delivered"].includes(String(o.status))
    )
    .map((order, i) => ({
      id: `ship${i + 1}`,
      order_id: order.id,
      order: order.number,
      customer: order.customer,
      destination: order.city,
      courier: "Delhivery",
      tracking_number: `DEMO-AWB-${50001 + i}`,
      status:
        order.status === "delivered"
          ? "delivered"
          : order.status === "shipped"
            ? "in_transit"
            : "pending",
      created_at: order.created_at,
    }))
  const movements = stock.map((s, i) => ({
    id: `mv${i}`,
    product_id: s.id,
    product: s.product,
    kind: "stock_in",
    delta: Number(s.quantity) || 5,
    reason: "Opening demo stock",
    created_at: date(10),
  }))
  return { categories, products, stock, orders, payments, shipments, movements }
}

let current: Dataset = seed()
try {
  const saved = JSON.parse(localStorage.getItem(key) || "null")
  if (
    saved &&
    Object.keys(current).every((resource) => Array.isArray(saved[resource]))
  )
    current = saved
} catch {
  /* Storage is optional for the UI preview. */
}
function emit() {
  try {
    localStorage.setItem(key, JSON.stringify(current))
  } catch {
    /* Keep the preview usable. */
  }
  listeners.forEach((listener) => listener())
}
export const snapshot = () => current
export const usePreview = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, snapshot)
export function resetPreview() {
  current = seed()
  emit()
}
export function savePreview(resource: Resource, record: Row) {
  const exists = current[resource].some((row) => row.id === record.id)
  current = {
    ...current,
    [resource]: exists
      ? current[resource].map((row) => (row.id === record.id ? record : row))
      : [record, ...current[resource]],
  }
  if (resource === "products") {
    const stock = current.stock.find((row) => row.id === record.id)
    current = {
      ...current,
      stock: stock
        ? current.stock.map((row) =>
            row.id === record.id
              ? { ...row, product: record.name, sku: record.sku }
              : row
          )
        : [
            ...current.stock,
            {
              id: record.id,
              product: record.name,
              sku: record.sku,
              quantity: 0,
              threshold: 5,
            },
          ],
    }
  }
  emit()
}
export function adjustPreview(id: string, delta: number, reason: string) {
  const record = current.stock.find((row) => row.id === id)
  if (!record || Number(record.quantity) + delta < 0)
    throw new Error("Quantity cannot go below zero.")
  const movement = {
    id: crypto.randomUUID(),
    product_id: id,
    product: record.product,
    kind: delta > 0 ? "stock_in" : "stock_out",
    delta,
    reason,
    created_at: new Date().toISOString(),
  }
  current = {
    ...current,
    stock: current.stock.map((row) =>
      row.id === id ? { ...row, quantity: Number(row.quantity) + delta } : row
    ),
    movements: [movement, ...current.movements],
  }
  emit()
}
export const previewDataProvider: DataProvider = {
  getApiUrl: () => "preview",
  getList: async ({ resource, pagination, sorters, filters }) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    let rows = [...(snapshot()[resource as Resource] ?? [])]
    for (const filter of filters ?? []) {
      if (!("field" in filter) || filter.value === "all" || filter.value === "")
        continue
      if (filter.field === "search")
        rows = rows.filter((row) =>
          Object.values(row).some(
            (value) =>
              typeof value === "string" &&
              value.toLowerCase().includes(String(filter.value).toLowerCase())
          )
        )
      else if (filter.field === "low")
        rows = rows.filter(
          (row) => Number(row.quantity) <= Number(row.threshold)
        )
      else
        rows = rows.filter(
          (row) => String(row[filter.field]) === String(filter.value)
        )
    }
    if (sorters?.[0]) {
      const { field, order } = sorters[0]
      rows.sort(
        (a, b) =>
          (typeof a[field] === "number"
            ? Number(a[field]) - Number(b[field])
            : String(a[field]).localeCompare(String(b[field]))) *
          (order === "asc" ? 1 : -1)
      )
    }
    const total = rows.length
    const offset =
      ((pagination?.currentPage ?? 1) - 1) * (pagination?.pageSize ?? 5)
    return {
      data: rows.slice(offset, offset + (pagination?.pageSize ?? 5)) as never[],
      total,
    }
  },
  getOne: async ({ resource, id }) => {
    const record = snapshot()[resource as Resource]?.find(
      (row) => row.id === id
    )
    if (!record) throw { message: "Preview record not found", statusCode: 404 }
    return { data: record as never }
  },
  create: async ({ resource, variables }) => {
    const record = { ...(variables as Row), id: crypto.randomUUID() }
    savePreview(resource as Resource, record)
    return { data: record as never }
  },
  update: async ({ resource, id, variables }) => {
    const record = {
      ...snapshot()[resource as Resource].find((row) => row.id === id),
      ...(variables as Row),
      id: String(id),
    }
    savePreview(resource as Resource, record)
    return { data: record as never }
  },
  deleteOne: async () => {
    throw { message: "Use deactivate in this preview", statusCode: 405 }
  },
}
export const money = (value: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0) / 100)
export const dateLabel = (value: unknown) =>
  new Date(String(value)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })
