import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { Plus } from "lucide-react"
import { API_URL, request } from "@/lib/api"
import { money, dateLabel, type Row } from "@/preview/store"
import { orderColumns } from "@/pages/resources"
import { ResourceTable } from "@/components/resource-table"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Dashboard = { sales_paise: number; orders: number; pending_orders: number; low_stock_count: number; low_stock: Row[]; chart: { day: string; sales: number }[] }
const config = { sales: { label: "Paid sales", color: "var(--primary)" } } satisfies ChartConfig
export function DashboardPage() {
  const [period, setPeriod] = useState("7")
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState("")
  useEffect(() => { let active = true; request<Dashboard>(`${API_URL}/dashboard?days=${period}`).then((value) => { if (active) { setData(value); setError("") } }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Dashboard unavailable") }); return () => { active = false } }, [period])
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold">Dashboard</h1><p className="text-sm text-muted-foreground">Sales, orders and inventory from the admin database.</p></div><div className="flex gap-2"><Select value={period} onValueChange={(value) => setPeriod(value || "7")}><SelectTrigger aria-label="Dashboard period"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem></SelectContent></Select><Button nativeButton={false} role="link" render={<Link to="/products?new=1" />}><Plus />Add product</Button></div></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!data ? <p role="status">Loading metrics…</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Paid sales", money(data.sales_paise), `Last ${period} days`], ["Orders", String(data.orders), `Last ${period} days`], ["Pending orders", String(data.pending_orders), "Awaiting confirmation"], ["Low-stock items", String(data.low_stock_count), "At or below threshold"]].map(([label, value, note]) => <Card key={label}><CardHeader><CardDescription>{label}</CardDescription><CardTitle>{value}</CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">{note}</p></CardContent></Card>)}</div>
      <div className="grid gap-4 xl:grid-cols-3"><Card className="xl:col-span-2"><CardHeader><CardTitle>Sales overview</CardTitle><CardDescription>Verified paid transactions</CardDescription></CardHeader><CardContent><ChartContainer config={config} className="h-64 w-full"><AreaChart accessibilityLayer data={data.chart} margin={{ left: 12, right: 12 }}><CartesianGrid vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={32} tickFormatter={dateLabel} /><ChartTooltip content={<ChartTooltipContent formatter={(value) => money(value)} />} /><Area dataKey="sales" type="monotone" fill="var(--color-sales)" fillOpacity={0.12} stroke="var(--color-sales)" strokeWidth={2} isAnimationActive={false} /></AreaChart></ChartContainer></CardContent></Card><Card><CardHeader><CardTitle>Needs attention</CardTitle><CardDescription>Low stock and fulfillment</CardDescription></CardHeader><CardContent className="space-y-3">{data.low_stock.length ? data.low_stock.map((row) => <div key={row.id} className="flex justify-between gap-3 text-sm"><span>{String(row.product)}</span><span className="text-muted-foreground">{String(row.quantity)} left</span></div>) : <p className="text-sm text-muted-foreground">No low-stock items.</p>}<Button nativeButton={false} role="link" variant="link" render={<Link to="/stock" />}>Review stock</Button></CardContent></Card></div>
    </>}
    <Card><CardHeader><CardTitle>Recent orders</CardTitle><CardDescription>Latest orders across all statuses</CardDescription><CardAction><Button nativeButton={false} role="link" variant="outline" render={<Link to="/orders" />}>View all</Button></CardAction></CardHeader><CardContent><ResourceTable resource="orders" columns={orderColumns} /></CardContent></Card>
  </>
}
