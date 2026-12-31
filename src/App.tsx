import { Refine } from "@refinedev/core"
import { BrowserRouter, Link, Route, Routes } from "react-router-dom"
import { AppShell } from "@/components/app-shell"
import { DashboardPage } from "@/pages/dashboard"
import { ResourcePage } from "@/pages/resources"
import { OrderDetailPage } from "@/pages/order-detail"
import { SetupPage } from "@/pages/setup"
import { dataProvider } from "@/providers/data-provider"
import { previewDataProvider } from "@/preview/store"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"
const providers = { default: previewDataProvider, live: dataProvider }
export default function App() {
  return (
    <BrowserRouter>
      <Refine dataProvider={providers} options={{ disableTelemetry: true }}>
        <Routes>
          <Route element={<AppShell />}>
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
          </Route>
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
