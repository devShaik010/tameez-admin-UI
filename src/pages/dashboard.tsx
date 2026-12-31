import { useState } from "react"
import { Link } from "react-router-dom"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { Plus } from "lucide-react"
import { usePreview, money, dateLabel } from "@/preview/store"
import { orderColumns } from "@/pages/resources"
import { ResourceTable } from "@/components/resource-table"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const config = {
  sales: { label: "Paid sales", color: "var(--primary)" },
} satisfies ChartConfig
export function DashboardPage() {
  const data = usePreview()
  const [period, setPeriod] = useState("7")
  const [now] = useState(() => Date.now())
  const cutoff = now - Number(period) * 86400000
  const orders = data.orders.filter(
    (order) => new Date(String(order.created_at)).getTime() >= cutoff
  )
  const paid = orders.filter(
    (order) => order.payment_status === "paid" && order.status !== "cancelled"
  )
  const sales = paid.reduce((sum, order) => sum + Number(order.total_paise), 0)
  const lowStock = data.stock.filter(
    (row) => Number(row.quantity) <= Number(row.threshold)
  )
  const chart = Array.from({ length: Number(period) }, (_, i) => {
    const day = new Date(now - (Number(period) - i - 1) * 86400000)
      .toISOString()
      .slice(0, 10)
    return {
      day,
      sales: paid
        .filter((order) => String(order.created_at).startsWith(day))
        .reduce((sum, order) => sum + Number(order.total_paise), 0),
    }
  })
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Sales, orders and inventory at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={period}
            onValueChange={(value) => setPeriod(value ?? "7")}
          >
            <SelectTrigger aria-label="Dashboard period">
              <SelectValue>Last {period} days</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
          <Button
            nativeButton={false}
            role="link"
            render={<Link to="/products?new=1" />}
          >
            <Plus />
            Add product
          </Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total sales", money(sales), "Paid, non-cancelled demo orders"],
          ["Orders", String(orders.length), `In the last ${period} days`],
          [
            "Pending orders",
            String(orders.filter((order) => order.status === "pending").length),
            "Awaiting confirmation",
          ],
          [
            "Low-stock items",
            String(lowStock.length),
            "At or below their threshold",
          ],
        ].map(([label, value, description]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle>{value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Sales overview</CardTitle>
              <CardDescription>
                Paid demo orders · last {period} days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={config} className="h-64 w-full">
                <AreaChart
                  accessibilityLayer
                  data={chart}
                  margin={{ left: 12, right: 12 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    minTickGap={32}
                    tickFormatter={dateLabel}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value) => money(value)}
                      />
                    }
                  />
                  <Area
                    dataKey="sales"
                    type="monotone"
                    fill="var(--color-sales)"
                    fillOpacity={0.12}
                    stroke="var(--color-sales)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>Inventory and fulfillment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Low stock</p>
              {lowStock.map((row) => (
                <div
                  key={row.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span>{String(row.product)}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {String(row.quantity)} left
                  </span>
                </div>
              ))}
              <Button
                nativeButton={false}
                role="link"
                variant="link"
                render={<Link to="/stock" />}
              >
                Review stock
              </Button>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Ready for the next step</p>
              <p className="text-sm text-muted-foreground">
                {
                  data.orders.filter(
                    (order) =>
                      order.status === "confirmed" || order.status === "packed"
                  ).length
                }{" "}
                demo orders are confirmed or packed.
              </p>
              <Button
                nativeButton={false}
                role="link"
                variant="outline"
                render={<Link to="/orders" />}
              >
                View orders
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
          <CardDescription>
            Latest demo orders across all statuses
          </CardDescription>
          <CardAction>
            <Button
              nativeButton={false}
              role="link"
              variant="outline"
              render={<Link to="/orders" />}
            >
              View all
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ResourceTable resource="orders" columns={orderColumns} />
        </CardContent>
      </Card>
    </>
  )
}
