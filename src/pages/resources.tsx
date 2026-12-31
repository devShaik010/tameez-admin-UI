import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useInvalidate } from "@refinedev/core"
import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  usePreview,
  snapshot,
  savePreview,
  adjustPreview,
  money,
  dateLabel,
  type Resource,
  type Row,
} from "@/preview/store"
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
  const data = usePreview()
  const invalidate = useInvalidate()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [edit, setEdit] = useState<Row | null | undefined>(
    params.has("new") ? null : undefined
  )
  const [adjust, setAdjust] = useState<Row | undefined>()
  const [history, setHistory] = useState<Row | undefined>()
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
            name: "category",
            label: "Category",
            type: "select",
            options: data.categories.map((c) => String(c.name)),
          },
          { name: "price_paise", label: "Price (₹)", type: "money" },
          { name: "image", label: "Image URL (preview)", type: "optional" },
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
              name: "order",
              label: "Order",
              type: "select",
              options: data.orders.map((order) => String(order.number)),
            },
            { name: "customer", label: "Customer" },
            { name: "destination", label: "Destination" },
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
            </>
          ) : (
            <>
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
                    savePreview(resource, {
                      ...row.original,
                      active: !row.original.active,
                    })
                    await invalidate({ resource, invalidates: ["all"] })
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
          data.products.filter((p) => p.category === row.original.name).length,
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
      plain("transaction_id", "PayU reference (demo)"),
    ]
  if (resource === "shipments")
    columns = [
      plain("order", "Order"),
      plain("destination", "Destination"),
      plain("courier", "Courier"),
      plain("tracking_number", "Tracking number (demo)"),
      status(),
      actions,
    ]
  const options =
    resource === "orders"
      ? ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"]
      : resource === "payments"
        ? ["pending", "paid", "refunded"]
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
      <Card>
        <CardHeader>
          <CardTitle>{labels[resource]}</CardTitle>
          <CardDescription>
            Demo preview · {data[resource].length} records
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
                {String(history.product)} · browser-local demo records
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
                plain("reason", "Reason"),
              ]}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

const adjustmentSchema = z.object({
  delta: z.coerce
    .number()
    .int()
    .min(-10000)
    .max(10000)
    .refine((value) => value !== 0, "Enter a nonzero change"),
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
    defaultValues: { delta: 1, reason: "" },
  })
  async function submit(values: z.output<typeof adjustmentSchema>) {
    try {
      adjustPreview(record.id, values.delta, values.reason)
      await invalidate({ resource: "stock", invalidates: ["all"] })
      await invalidate({ resource: "movements", invalidates: ["all"] })
      onClose()
    } catch (error) {
      form.setError("delta", {
        message:
          error instanceof Error ? error.message : "Unable to adjust preview",
      })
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
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {String(record.product)} ·{" "}
            {String(
              snapshot().stock.find((row) => row.id === record.id)?.quantity
            )}{" "}
            on hand. Preview only.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <Field>
            <FieldLabel htmlFor="delta">Quantity change (+ / −)</FieldLabel>
            <Input id="delta" type="number" {...form.register("delta")} />
            {form.formState.errors.delta && (
              <FieldError>{form.formState.errors.delta.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="reason">Reason</FieldLabel>
            <Input id="reason" {...form.register("reason")} />
            {form.formState.errors.reason && (
              <FieldError>{form.formState.errors.reason.message}</FieldError>
            )}
          </Field>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save preview adjustment</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
