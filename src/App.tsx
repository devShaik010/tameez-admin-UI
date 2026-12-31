import { Refine } from "@refinedev/core"
import { useEffect, useState } from "react"
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from "react-router-dom"
import { AppShell } from "@/components/app-shell"
import { DashboardPage } from "@/pages/dashboard"
import { ResourcePage } from "@/pages/resources"
import { OrderDetailPage } from "@/pages/order-detail"
import { SetupPage } from "@/pages/setup"
import { LoginPage } from "@/pages/login"
import { dataProvider } from "@/providers/data-provider"
import { hasSession } from "@/providers/auth-provider"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"
function Protected() {
  const [token, setCurrent] = useState(hasSession)
  useEffect(() => {
    const expired = () => setCurrent(hasSession())
    window.addEventListener("tameez-auth-expired", expired)
    return () => window.removeEventListener("tameez-auth-expired", expired)
  }, [])
  return token ? <Outlet /> : <Navigate to="/login" replace />
}
export default function App() {
  return (
    <BrowserRouter>
      <Refine dataProvider={dataProvider} options={{ disableTelemetry: true }}>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route element={<Protected />}><Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            {(
              [
                "categories",
                "products",
                "stock",
                "orders",
                "payments",
                "shipments",
              ] as const
            ).map((resource) => (
              <Route
                key={resource}
                path={resource}
                element={<ResourcePage key={resource} resource={resource} />}
              />
            ))}
            <Route path="orders/:id" element={<OrderDetailPage />} />
            <Route path="connection" element={<SetupPage />} />
          </Route></Route>
          <Route
            path="*"
            element={
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Page not found</EmptyTitle>
                  <EmptyDescription>
                    This page is not available.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button render={<Link to="/" />}>Back to dashboard</Button>
                </EmptyContent>
              </Empty>
            }
          />
        </Routes>
      </Refine>
    </BrowserRouter>
  )
}
