import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"
import { Refine } from "@refinedev/core"
import { BrowserRouter, Link, Route, Routes } from "react-router-dom"
import { AppShell } from "@/components/app-shell"
import { SetupPage } from "@/pages/setup"
import { dataProvider } from "@/providers/data-provider"

export default function App() {
  return (
    <BrowserRouter>
      <Refine dataProvider={dataProvider} options={{ disableTelemetry: true }}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<SetupPage />} />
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
                  <Button render={<Link to="/" />}>Back to setup</Button>
                </EmptyContent>
              </Empty>
            }
          />
        </Routes>
      </Refine>
    </BrowserRouter>
  )
}
