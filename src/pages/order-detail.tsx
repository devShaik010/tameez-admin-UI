import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useInvalidate } from "@refinedev/core"
import { ArrowLeft } from "lucide-react"
import {
  usePreview,
  savePreview,
  money,
  dateLabel,
  type Row,
} from "@/preview/store"
import { StatusBadge } from "@/components/preview-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const next: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
}
export function OrderDetailPage() {
  const { id } = useParams()
  const data = usePreview()
  const invalidate = useInvalidate()
  const order = data.orders.find((row) => row.id === id)
  const [target, setTarget] = useState("")
  const [saved, setSaved] = useState(false)
  if (!order)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Order not found</EmptyTitle>
          <EmptyDescription>
            Select a demo order from the orders screen.
          </EmptyDescription>
        </EmptyHeader>
        <Button nativeButton={false} role="link" render={<Link to="/orders" />}>
          View orders
        </Button>
      </Empty>
    )
  const payment = data.payments.find((row) => row.order_id === order.id)
  const shipment = data.shipments.find((row) => row.order_id === order.id)
  const items = order.items as Row[]
  return (
    <>
      <Button
        nativeButton={false}
        role="link"
        variant="ghost"
        render={<Link to="/orders" />}
      >
        <ArrowLeft />
        Back to orders
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">{String(order.number)}</h1>
          <p className="text-sm text-muted-foreground">
            Placed {dateLabel(order.created_at)} · {String(order.customer)}
          </p>
        </div>
        <StatusBadge value={order.status} />
      </div>
      {saved && (
        <Alert>
          <AlertTitle>Preview status updated</AlertTitle>
          <AlertDescription>
            This changed the browser preview only. No stock, payments or
            shipments were processed.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Order items</CardTitle>
              <CardDescription>Product and price snapshots</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <p className="font-medium">{String(item.name)}</p>
                        <p className="text-xs text-muted-foreground">
                          {String(item.sku)}
                        </p>
                      </TableCell>
                      <TableCell>{String(item.quantity)}</TableCell>
                      <TableCell>{money(item.price_paise)}</TableCell>
                      <TableCell>
                        {money(
                          Number(item.price_paise) * Number(item.quantity)
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 flex justify-between border-t pt-4 text-sm font-medium">
                <span>Total</span>
                <span>{money(order.total_paise)}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Fulfillment</CardTitle>
              <CardDescription>
                Preview the next order status. Inventory operations will be
                connected later.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {["pending", "confirmed", "packed", "shipped", "delivered"].map(
                  (status) => (
                    <StatusBadge
                      key={status}
                      value={
                        status === order.status ? `${status} · current` : status
                      }
                    />
                  )
                )}
              </div>
            </CardContent>
            {next[String(order.status)]?.length > 0 && (
              <CardFooter>
                <div className="flex flex-wrap gap-2">
                  <Select
                    value={target}
                    onValueChange={(value) => setTarget(value ?? "")}
                  >
                    <SelectTrigger aria-label="Next order status">
                      <SelectValue placeholder="Choose next status" />
                    </SelectTrigger>
                    <SelectContent>
                      {next[String(order.status)].map((status) => (
                        <SelectItem value={status} key={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    disabled={
                      !target || !next[String(order.status)].includes(target)
                    }
                    onClick={async () => {
                      savePreview("orders", { ...order, status: target })
                      setTarget("")
                      setSaved(true)
                      await invalidate({
                        resource: "orders",
                        invalidates: ["all"],
                      })
                    }}
                  >
                    Apply preview status
                  </Button>
                </div>
              </CardFooter>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-medium">{String(order.customer)}</p>
              <p className="break-all text-muted-foreground">
                {String(order.email)}
              </p>
              <p>{String(order.address)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <StatusBadge value={order.payment_status} />
              <p className="text-sm">
                {money(order.total_paise)} · PayU test preview
              </p>
              <p className="text-xs break-all text-muted-foreground">
                {String(payment?.transaction_id || "No transaction reference")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Shipment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {shipment ? (
                <>
                  <p>{String(shipment.courier)}</p>
                  <p className="break-all text-muted-foreground">
                    {String(shipment.tracking_number)}
                  </p>
                  <StatusBadge value={shipment.status} />
                </>
              ) : (
                <p className="text-muted-foreground">No shipment assigned.</p>
              )}
              <Button
                nativeButton={false}
                role="link"
                variant="link"
                render={<Link to="/shipments" />}
              >
                Manage shipments
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
