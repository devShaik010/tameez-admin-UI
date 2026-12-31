/** Shared resource and formatting types. All records come from the authenticated API. */
export type Row = { id: string; [key: string]: unknown }
export type Resource = "categories" | "products" | "stock" | "orders" | "payments" | "shipments" | "movements"
export const money = (value: unknown) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0) / 100)
export const dateLabel = (value: unknown) => new Date(String(value)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
