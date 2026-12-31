import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useInvalidate } from "@refinedev/core"
import { ArrowLeft } from "lucide-react"
import { API_URL, request } from "@/lib/api"
import { money, dateLabel, type Row } from "@/preview/store"
import { StatusBadge } from "@/components/preview-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const steps = ["pending", "confirmed", "packed", "shipped", "delivered"]
const next: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["packed", "cancelled"], packed: ["shipped", "cancelled"], shipped: ["delivered"] }
export function OrderDetailPage() {
  const { id = "" } = useParams()
  const [order, setOrder] = useState<Row | null>(null)
  const [loadError, setLoadError] = useState("")
  async function reload() { try { setOrder(await request<Row>(`${API_URL}/orders/${id}`)); setLoadError("") } catch (cause) { setLoadError(cause instanceof Error ? cause.message : "Unable to load order") } }
  useEffect(() => { let active = true; request<Row>(`${API_URL}/orders/${id}`).then((value) => { if (active) setOrder(value) }).catch((cause) => { if (active) setLoadError(cause instanceof Error ? cause.message : "Unable to load order") }); return () => { active = false } }, [id])
  const invalidate = useInvalidate()
  const [target, setTarget] = useState("")
  const [error, setError] = useState("")
  const [working, setWorking] = useState(false)
  if (loadError) return <p role="alert">{loadError} <Button variant="link" onClick={() => void reload()}>Retry</Button></p>
  if (!order) return <p role="status">Loading order…</p>
  const items = (order.items || []) as Row[]
  const events = (order.events || []) as Row[]
  const index = steps.indexOf(String(order.status))
  const impact = target === "confirmed" ? "Confirming deducts each item from stock once." : target === "cancelled" && ["confirmed", "packed"].includes(String(order.status)) ? "Cancellation restores each reserved item to stock once." : target === "cancelled" ? "This pending order has not reserved stock." : "Stock quantities will not change."
  async function transition() {
    setWorking(true); setError("")
    try {
      await request(`${API_URL}/orders/${id}/transition`, { method: "POST", body: JSON.stringify({ status: target }) })
      setTarget("")
      await invalidate({ invalidates: ["all"] })
      await reload()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update order") }
    finally { setWorking(false) }
  }
  return <>
    <Button nativeButton={false} role="link" variant="ghost" render={<Link to="/orders" />}><ArrowLeft />Back to orders</Button>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">{String(order.number)}</h1><p className="text-sm text-muted-foreground">Placed {dateLabel(order.created_at)} · {String(order.customer)}</p></div><StatusBadge value={order.status} /></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-3"><div className="space-y-4 lg:col-span-2">
      <Card><CardHeader><CardTitle>Fulfillment progress</CardTitle><CardDescription>Only the next allowed transition can be applied. Cancellation closes after shipping.</CardDescription></CardHeader><CardContent className="space-y-5">
        <ol className="grid grid-cols-5 gap-2 text-xs sm:text-sm">{steps.map((step, i) => <li key={step} className={`rounded-md border p-2 text-center ${index >= i ? "border-primary bg-primary/5 font-medium" : "text-muted-foreground"}`} aria-current={order.status === step ? "step" : undefined}>{step}</li>)}</ol>
        {order.status === "cancelled" && <p className="text-sm text-destructive">This order was cancelled before shipping.</p>}
        {!!next[String(order.status)]?.length && <div className="flex flex-wrap gap-2">{next[String(order.status)].map((step) => <Button key={step} variant={step === "cancelled" ? "outline" : "default"} onClick={() => setTarget(step)}>{step === "cancelled" ? "Cancel order" : `Mark ${step}`}</Button>)}</div>}
        <div><h3 className="mb-2 font-medium">Status history</h3><ol className="space-y-3 border-l pl-4 text-sm">{events.map((event, i) => <li key={i}><span className="font-medium capitalize">{String(event.to_status)}</span><span className="text-muted-foreground"> · {dateLabel(event.created_at)}</span>{Boolean(event.note) && <p>{String(event.note)}</p>}</li>)}</ol></div>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Items and stock impact</CardTitle><CardDescription>Prices and SKUs captured when the order was placed.</CardDescription></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Qty</TableHead><TableHead>Unit price</TableHead><TableHead>Total</TableHead></TableRow></TableHeader><TableBody>{items.map((item) => <TableRow key={item.id}><TableCell><span className="font-medium">{String(item.name)}</span><span className="block text-xs text-muted-foreground">{String(item.sku)}</span></TableCell><TableCell>{String(item.quantity)}</TableCell><TableCell>{money(item.unit_price_paise)}</TableCell><TableCell>{money(item.line_total_paise)}</TableCell></TableRow>)}</TableBody></Table><div className="mt-4 flex justify-between border-t pt-4 font-medium"><span>Order total</span><span>{money(order.total_paise)}</span></div></CardContent></Card>
    </div><div className="space-y-4"><Card><CardHeader><CardTitle>Customer and delivery</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><p className="font-medium">{String(order.customer)}</p><p>{String(order.email)}</p><p>{String(order.phone)}</p><p>{Object.values((order.address || {}) as Record<string, string>).join(", ")}</p></CardContent></Card><Card><CardHeader><CardTitle>Payment</CardTitle></CardHeader><CardContent className="space-y-2"><StatusBadge value={order.payment_status} /><p className="text-sm">{money(order.total_paise)} · PayU test</p><Button nativeButton={false} role="link" variant="link" render={<Link to="/payments" />}>View payment records</Button></CardContent></Card><Card><CardHeader><CardTitle>Shipment</CardTitle></CardHeader><CardContent><Button nativeButton={false} role="link" variant="outline" render={<Link to="/shipments" />}>Manage courier and tracking</Button></CardContent></Card></div></div>
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) setTarget("") }}><DialogContent><DialogHeader><DialogTitle>{target === "cancelled" ? "Cancel order" : `Mark order ${target}`}</DialogTitle><DialogDescription>Review the effect before applying this change to {String(order.number)}.</DialogDescription></DialogHeader><p className="text-sm">{impact}</p><ul className="space-y-1 text-sm text-muted-foreground">{items.map((item) => <li key={item.id}>{String(item.quantity)} × {String(item.name)}</li>)}</ul><DialogFooter><Button variant="outline" onClick={() => setTarget("")}>Back</Button><Button disabled={working} onClick={() => void transition()}>{working ? "Applying…" : "Confirm change"}</Button></DialogFooter></DialogContent></Dialog>
  </>
}
