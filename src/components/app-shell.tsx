import {
  LayoutDashboard,
  Moon,
  Sun,
  Package,
  Boxes,
  Tags,
  ShoppingBag,
  CreditCard,
  Truck,
  Plug,
  RotateCcw,
} from "lucide-react"
import { Link, Outlet, useLocation } from "react-router-dom"
import { useInvalidate } from "@refinedev/core"
import { useTheme } from "@/components/theme-provider"
import { resetPreview } from "@/preview/store"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
const nav = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/categories", label: "Categories", icon: Tags },
  { path: "/products", label: "Products", icon: Package },
  { path: "/stock", label: "Stock", icon: Boxes },
  { path: "/orders", label: "Orders", icon: ShoppingBag },
  { path: "/payments", label: "Payments", icon: CreditCard },
  { path: "/shipments", label: "Shipments", icon: Truck },
]
export function AppShell() {
  const { theme, setTheme } = useTheme()
  const { pathname } = useLocation()
  const invalidate = useInvalidate()
  const current = nav.find((item) =>
    item.path === "/" ? pathname === "/" : pathname.startsWith(item.path)
  )
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link to="/" />}>
                <ShoppingBag />
                <span className="font-semibold">Tameez Admin</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={
                        item.path === "/"
                          ? pathname === "/"
                          : pathname.startsWith(item.path)
                      }
                      tooltip={item.label}
                      render={<Link to={item.path} />}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={pathname === "/connection"}
                tooltip="Backend connection"
                render={<Link to="/connection" />}
              >
                <Plug />
                <span>Backend connection</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Reset demo data"
                onClick={async () => {
                  resetPreview()
                  await invalidate({ invalidates: ["all"] })
                }}
              >
                <RotateCcw />
                <span>Reset demo data</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-3 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" />
          <span className="flex-1 text-sm">
            {current?.label || "Backend connection"}
          </span>
          <Badge variant="outline">UI preview</Badge>
          <Button
            variant="ghost"
            size="icon"
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </header>
        <main className="w-full min-w-0 space-y-6 p-4 md:p-6">
          <Alert role="note">
            <AlertTitle>Demo preview</AlertTitle>
            <AlertDescription>
              Sample data only. Changes stay in this browser; no backend
              updates, payments or shipment bookings.
            </AlertDescription>
          </Alert>
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
