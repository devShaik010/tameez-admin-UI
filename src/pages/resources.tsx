import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useInvalidate, useList } from "@refinedev/core"
import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  money,
  dateLabel,
  type Resource,
  type Row,
} from "@/preview/store"
import { API_URL, request } from "@/lib/api"
import { ResourceTable } from "@/components/resource-table"
import { StatusBadge } from "@/components/preview-badge"
import { RecordForm, type FormField } from "@/components/record-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel, FieldError } from "@/components/ui/field"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const labels: Record<string, string> = {
  categories: "Categories",
  products: "Products",
  stock: "Stock",
  orders: "Orders",
  payments: "Payments",
  shipments: "Shipments",
}
const notes: Record<string, string> = {
  categories: "Organize the Tameez catalog.",
  products: "Manage product details, pricing and visibility.",
  stock: "Review quantities, low stock and movement history.",
  orders: "Review customer orders and fulfillment progress.",
  payments: "Review payment status and PayU test references.",
  shipments: "Manage manual shipment details and delivery status.",
}
const plain = (field: string, label: string): ColumnDef<Row> => ({
  accessorKey: field,
  header: label,
  cell: ({ row }) => String(row.original[field] ?? "—"),
})
const amount = (field: string, label: string): ColumnDef<Row> => ({
  accessorKey: field,
  header: label,
  cell: ({ row }) => money(row.original[field]),
})
const status = (field = "status"): ColumnDef<Row> => ({
  accessorKey: field,
  header: "Status",
  cell: ({ row }) => <StatusBadge value={row.original[field]} />,
})
export const orderColumns: ColumnDef<Row>[] = [
  {
    accessorKey: "number",
    header: "Order",
    cell: ({ row }) => (
      <Button
        nativeButton={false}
        role="link"
        variant="link"
        render={<Link to={`/orders/${row.original.id}`} />}
      >
        {String(row.original.number)}
      </Button>
    ),
  },
  plain("customer", "Customer"),
  {
    accessorKey: "created_at",
    header: "Date",
    cell: ({ row }) => dateLabel(row.original.created_at),
  },
  status(),
  amount("total_paise", "Total"),
]

export function ResourcePage({ resource }: { resource: Resource }) {
  const categories = useList<Row>({ resource: "categories", pagination: { mode: "server", pageSize: 100 } }).result.data ?? []
  const products = useList<Row>({ resource: "products", pagination: { mode: "server", pageSize: 100 } }).result.data ?? []
  const orders = useList<Row>({ resource: "orders", pagination: { mode: "server", pageSize: 100 } }).result.data ?? []
  const invalidate = useInvalidate()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [edit, setEdit] = useState<Row | null | undefined>(
    params.has("new") ? null : undefined
  )
  const [adjust, setAdjust] = useState<Row | undefined>()
  const [threshold, setThreshold] = useState<Row | undefined>()
  const [history, setHistory] = useState<Row | undefined>()
  const [paymentDetail, setPaymentDetail] = useState<Row | undefined>()
  const [shipmentDetail, setShipmentDetail] = useState<Row | undefined>()
  const [actionError, setActionError] = useState("")
  const canAdd =
    resource === "products" ||
    resource === "categories" ||
    resource === "shipments"
  const fields: FormField[] =
    resource === "products"
      ? [
          { name: "name", label: "Product name" },
          { name: "sku", label: "SKU" },
          {
            name: "category_id",
            label: "Category",
            type: "select",
            choices: categories.map((c) => ({ value: c.id, label: String(c.name) })),
          },
          { name: "price_paise", label: "Price (₹)", type: "money" },
          { name: "description", label: "Description", type: "textarea" },
          { name: "active", label: "Visible in catalog", type: "checkbox" },
        ]
      : resource === "categories"
        ? [
            { name: "name", label: "Category name" },
            { name: "slug", label: "Slug" },
            { name: "active", label: "Active", type: "checkbox" },
          ]
        : [
            {
              name: "order_id",
              label: "Order",
              type: "select",
              choices: orders.filter((order) => ["packed", "shipped", "delivered"].includes(String(order.status))).map((order) => ({ value: order.id, label: String(order.number) })),
            },
            { name: "courier", label: "Courier" },
            { name: "tracking_number", label: "Tracking number" },
            {
              name: "status",
              label: "Delivery status",
              type: "select",
              options: ["pending", "in_transit", "delivered", "exception"],
            },
          ]
  const close = () => {
    setEdit(undefined)
    if (params.has("new")) setParams({}, { replace: true })
  }
  const actions: ColumnDef<Row> = {
    id: "actions",
    enableSorting: false,
    header: "Actions",
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${row.original.name || row.original.product || row.original.order}`}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {resource === "stock" ? (
            <>
              <DropdownMenuItem onClick={() => setAdjust(row.original)}>
                Adjust stock
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setHistory(row.original)}>
                Movement history
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setThreshold(row.original)}>Set low-stock threshold</DropdownMenuItem>
            </>
          ) : resource === "payments" ? (
            <DropdownMenuItem onClick={() => setPaymentDetail(row.original)}>View payment details</DropdownMenuItem>
          ) : resource === "orders" ? (
            <DropdownMenuItem render={<Link to={`/orders/${row.original.id}`} />}>View order</DropdownMenuItem>
          ) : (
            <>
              {resource === "shipments" && <DropdownMenuItem onClick={() => setShipmentDetail(row.original)}>View tracking progress</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => setEdit(row.original)}>
                Edit{" "}
                {resource === "products"
                  ? "product"
                  : resource === "categories"
                    ? "category"
                    : "shipment"}
              </DropdownMenuItem>
              {resource !== "shipments" && (
                <DropdownMenuItem
                  onClick={async () => {
                    try {
                      await request(`${API_URL}/${resource}/${row.original.id}`, { method: "PATCH", body: JSON.stringify({ ...row.original, active: !row.original.active }) })
                      await invalidate({ resource, invalidates: ["all"] })
                    } catch (error) { setActionError(error instanceof Error ? error.message : "Unable to update") }
                  }}
                >
                  {row.original.active ? "Deactivate" : "Activate"}
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  }
  let columns: ColumnDef<Row>[] = []
  if (resource === "categories")
    columns = [
      plain("name", "Category"),
      plain("slug", "Slug"),
      {
        id: "products",
        header: "Products",
        enableSorting: false,
        cell: ({ row }) =>
          products.filter((p) => p.category_id === row.original.id).length,
      },
      {
        accessorKey: "active",
        header: "Visibility",
        cell: ({ row }) => (
          <StatusBadge value={row.original.active ? "active" : "inactive"} />
        ),
      },
      actions,
    ]
  if (resource === "products")
    columns = [
      {
        accessorKey: "name",
        header: "Product",
        cell: ({ row }) => (
          <div className="flex min-w-48 items-center gap-3">
            {row.original.image ? (
              <img
                src={String(row.original.image)}
                alt=""
                className="size-10 rounded-md object-contain"
              />
            ) : null}
            <div>
              <p className="font-medium">{String(row.original.name)}</p>
              <p className="text-xs text-muted-foreground">
                {String(row.original.sku)}
              </p>
            </div>
          </div>
        ),
      },
      plain("category", "Category"),
      amount("price_paise", "Price"),
      {
        accessorKey: "active",
        header: "Visibility",
        cell: ({ row }) => (
          <StatusBadge value={row.original.active ? "active" : "hidden"} />
        ),
      },
      actions,
    ]
  if (resource === "stock")
    columns = [
      plain("product", "Product"),
      plain("sku", "SKU"),
      plain("quantity", "On hand"),
      plain("threshold", "Low-stock threshold"),
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => (
          <StatusBadge
            value={
              Number(row.original.quantity) === 0
                ? "out of stock"
                : Number(row.original.quantity) <=
                    Number(row.original.threshold)
                  ? "low stock"
                  : "in stock"
            }
          />
        ),
      },
      actions,
    ]
  if (resource === "orders") columns = orderColumns
  if (resource === "payments")
    columns = [
      plain("order", "Order"),
      plain("customer", "Customer"),
      amount("amount_paise", "Amount"),
      status(),
      plain("transaction_id", "PayU reference"),
      actions,
    ]
  if (resource === "shipments")
    columns = [
      plain("order", "Order"),
      plain("courier", "Courier"),
      plain("tracking_number", "Tracking number"),
      status(),
      actions,
    ]
  const options =
    resource === "orders"
      ? ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"]
      : resource === "payments"
        ? ["pending", "paid", "failed", "refunded"]
        : resource === "shipments"
          ? ["pending", "in_transit", "delivered", "exception"]
          : resource === "stock"
            ? ["low"]
            : ["true", "false"]
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">{labels[resource]}</h1>
          <p className="text-sm text-muted-foreground">{notes[resource]}</p>
        </div>
        {canAdd && (
          <Button onClick={() => setEdit(null)}>
            <Plus />
            Add{" "}
            {resource === "categories"
              ? "category"
              : resource === "products"
                ? "product"
                : "shipment"}
          </Button>
        )}
      </div>
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      <Card>
        <CardHeader>
          <CardTitle>{labels[resource]}</CardTitle>
          <CardDescription>
            Server data · use search and filters to narrow results
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Input
              aria-label={`Search ${resource}`}
              placeholder={`Search ${resource}…`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              value={filter}
              onValueChange={(value) => setFilter(value ?? "all")}
            >
              <SelectTrigger aria-label={`Filter ${resource}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All {resource === "stock" ? "stock" : "statuses"}
                </SelectItem>
                {options.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value === "true"
                      ? "Active"
                      : value === "false"
                        ? "Inactive / hidden"
                        : value === "low"
                          ? "Low stock"
                          : value.replaceAll("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ResourceTable
            key={`${resource}-${search}-${filter}`}
            resource={resource}
            columns={columns}
            search={search}
            filterField={
              resource === "stock"
                ? "low"
                : ["categories", "products"].includes(resource)
                  ? "active"
                  : "status"
            }
            filter={filter}
          />
        </CardContent>
      </Card>
      {edit !== undefined && (
        <RecordForm
          key={edit?.id ?? "new"}
          resource={resource}
          title={`${edit ? "Edit" : "Add"} ${resource === "categories" ? "category" : resource === "products" ? "product" : "shipment"}`}
          record={edit ?? undefined}
          fields={fields}
          onClose={close}
        />
      )}
      {adjust && (
        <StockDialog record={adjust} onClose={() => setAdjust(undefined)} />
      )}
      {threshold && <ThresholdDialog record={threshold} onClose={() => setThreshold(undefined)} />}
      {history && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setHistory(undefined)
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Movement history</DialogTitle>
              <DialogDescription>
                {String(history.product)} · stock movement audit trail
              </DialogDescription>
            </DialogHeader>
            <ResourceTable
              resource="movements"
              filterField="product_id"
              filter={history.id}
              columns={[
                {
                  accessorKey: "created_at",
                  header: "Date",
                  cell: ({ row }) => dateLabel(row.original.created_at),
                },
                plain("delta", "Change"),
                plain("quantity_after", "Balance"),
                plain("kind", "Type"),
                plain("reason", "Reason"),
              ]}
            />
          </DialogContent>
        </Dialog>
      )}
      {paymentDetail && <PaymentDetailDialog record={paymentDetail} onClose={() => setPaymentDetail(undefined)} />}
      {shipmentDetail && <Dialog open onOpenChange={(open) => { if (!open) setShipmentDetail(undefined) }}><DialogContent><DialogHeader><DialogTitle>Tracking {String(shipmentDetail.order)}</DialogTitle><DialogDescription>{String(shipmentDetail.courier)} · {String(shipmentDetail.tracking_number)}</DialogDescription></DialogHeader><div className="space-y-4 text-sm"><StatusBadge value={shipmentDetail.status} /><p>Provider: {String(shipmentDetail.provider)}</p><div><p className="mb-2 font-medium">Delivery progress</p><ol className="space-y-3 border-l pl-4">{Array.isArray(shipmentDetail.events) && shipmentDetail.events.length ? (shipmentDetail.events as Row[]).map((event, i) => <li key={i}><span className="font-medium capitalize">{String(event.to_status).replaceAll("_", " ")}</span><span className="text-muted-foreground"> · {dateLabel(event.created_at)}</span></li>) : <li>No status events recorded.</li>}</ol></div><Button onClick={() => { setEdit(shipmentDetail); setShipmentDetail(undefined) }}>Update delivery status</Button></div></DialogContent></Dialog>}
    </>
  )
}

const adjustmentSchema = z.object({
  kind: z.enum(["stock_in", "stock_out", "adjustment"]),
  quantity: z.coerce.number().int().min(0),
  reason: z.string().trim().min(3, "A reason is required"),
})
function StockDialog({
  record,
  onClose,
}: {
  record: Row
  onClose: () => void
}) {
  const invalidate = useInvalidate()
  const form = useForm<
    z.input<typeof adjustmentSchema>,
    unknown,
    z.output<typeof adjustmentSchema>
  >({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { kind: "stock_in", quantity: 1, reason: "" },
  })
  const [error, setError] = useState("")
  const [confirm, setConfirm] = useState(false)
  const kind = form.watch("kind")
  const quantity = Number(form.watch("quantity"))
  const current = Number(record.quantity)
  const after = kind === "stock_in" ? current + quantity : kind === "stock_out" ? current - quantity : quantity
  async function submit(values: z.output<typeof adjustmentSchema>) {
    if (!confirm) { setConfirm(true); return }
    try {
      await request(`${API_URL}/stock/${record.id}/movements`, { method: "POST", body: JSON.stringify(values) })
      await invalidate({ resource: "stock", invalidates: ["all"] })
      await invalidate({ resource: "movements", invalidates: ["all"] })
      onClose()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to change stock")
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update stock</DialogTitle>
          <DialogDescription>
            {String(record.product)} · {current} on hand · low stock at {String(record.threshold)} or fewer.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <Field><FieldLabel htmlFor="kind">Action</FieldLabel><Select value={kind} onValueChange={(value) => { form.setValue("kind", value as "stock_in" | "stock_out" | "adjustment"); setConfirm(false) }}><SelectTrigger id="kind"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="stock_in">Stock in</SelectItem><SelectItem value="stock_out">Stock out</SelectItem><SelectItem value="adjustment">Correct on-hand count</SelectItem></SelectContent></Select></Field>
          <Field><FieldLabel htmlFor="quantity">{kind === "adjustment" ? "Corrected on-hand quantity" : "Units"}</FieldLabel><Input id="quantity" type="number" min="0" {...form.register("quantity")} />{form.formState.errors.quantity && <FieldError>{form.formState.errors.quantity.message}</FieldError>}</Field>
          <p className="rounded-md bg-muted p-3 text-sm">Current: {current} → After: {after}{after < 0 ? " · insufficient stock" : ""}</p>
          <Field>
            <FieldLabel htmlFor="reason">Reason</FieldLabel>
            <Input id="reason" {...form.register("reason")} />
            {form.formState.errors.reason && (
              <FieldError>{form.formState.errors.reason.message}</FieldError>
            )}
          </Field>
          {confirm && <p className="text-sm font-medium">Confirm this {kind.replaceAll("_", " ")} will change on-hand stock to {after} units.</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={after < 0 || after === current}>{confirm ? "Confirm stock change" : "Review change"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const transactionSchema = z.object({ merchant_transaction_id: z.string().trim().min(1, "Enter the PayU test transaction ID").max(100) })
const thresholdSchema = z.object({ threshold: z.coerce.number().int().min(0, "Threshold cannot be negative") })
function ThresholdDialog({ record, onClose }: { record: Row; onClose: () => void }) {
  const invalidate = useInvalidate()
  const [error, setError] = useState("")
  const form = useForm<z.input<typeof thresholdSchema>, unknown, z.output<typeof thresholdSchema>>({ resolver: zodResolver(thresholdSchema), defaultValues: { threshold: Number(record.threshold) } })
  async function submit(values: z.output<typeof thresholdSchema>) {
    try {
      await request(`${API_URL}/stock/${record.id}/threshold`, { method: "PATCH", body: JSON.stringify(values) })
      await invalidate({ resource: "stock", invalidates: ["all"] })
      onClose()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to set threshold") }
  }
  return <Dialog open onOpenChange={(open) => { if (!open) onClose() }}><DialogContent><DialogHeader><DialogTitle>Low-stock threshold</DialogTitle><DialogDescription>{String(record.product)} has {String(record.quantity)} units on hand. Alerts appear at or below the threshold.</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)} className="space-y-4"><Field><FieldLabel htmlFor="threshold">Alert at or below</FieldLabel><Input id="threshold" type="number" min="0" {...form.register("threshold")} />{form.formState.errors.threshold && <FieldError>{form.formState.errors.threshold.message}</FieldError>}</Field>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={form.formState.isSubmitting}>Save threshold</Button></DialogFooter></form></DialogContent></Dialog>
}
function PaymentDetailDialog({ record, onClose }: { record: Row; onClose: () => void }) {
  const [payment, setPayment] = useState(record)
  const invalidate = useInvalidate()
  const [error, setError] = useState("")
  const form = useForm<z.infer<typeof transactionSchema>>({ resolver: zodResolver(transactionSchema), defaultValues: { merchant_transaction_id: "" } })
  async function link(values: z.infer<typeof transactionSchema>) {
    setError("")
    try {
      const updated = await request<Row>(`${API_URL}/payments/${payment.id}/link-test-transaction`, { method: "POST", body: JSON.stringify(values) })
      setPayment(updated)
      await invalidate({ resource: "payments", invalidates: ["all"] })
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to link transaction") }
  }
  return <Dialog open onOpenChange={(open) => { if (!open) onClose() }}><DialogContent><DialogHeader><DialogTitle>Payment for {String(payment.order)}</DialogTitle><DialogDescription>PayU test transaction and verified callback history. Linking a reference does not charge the customer.</DialogDescription></DialogHeader><div className="space-y-3 text-sm"><StatusBadge value={payment.status} /><p>Amount: {money(payment.amount_paise)}</p><p>Merchant transaction: {String(payment.merchant_transaction_id || "Not linked")}</p><p>PayU reference: {String(payment.transaction_id || "Not received")}</p>{!payment.merchant_transaction_id && <form className="space-y-2" onSubmit={form.handleSubmit(link)}><Field><FieldLabel htmlFor="test-txn">Known PayU test transaction ID</FieldLabel><Input id="test-txn" {...form.register("merchant_transaction_id")} />{form.formState.errors.merchant_transaction_id && <FieldError>{form.formState.errors.merchant_transaction_id.message}</FieldError>}</Field><Button type="submit" disabled={form.formState.isSubmitting}>Link test reference</Button></form>}{error && <p role="alert" className="text-destructive">{error}</p>}<p className="font-medium">Verified events</p>{Array.isArray(payment.events) && payment.events.length ? (payment.events as Row[]).map((event, i) => <p key={i}>{String(event.type)} · {dateLabel(event.created_at)}</p>) : <p className="text-muted-foreground">No verified callbacks yet.</p>}</div></DialogContent></Dialog>
}
