import { useCustom } from "@refinedev/core"
import { z } from "zod"
import { API_URL } from "@/lib/api"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const healthSchema = z.object({
  status: z.literal("ok"),
  version: z.string().min(1),
})
type Health = z.infer<typeof healthSchema>

export function SetupPage() {
  const { query } = useCustom<Health>({
    url: `${API_URL}/health`,
    dataProviderName: "live",
    method: "get",
    queryOptions: {
      retry: false,
      refetchOnWindowFocus: false,
      select: (response) => ({ data: healthSchema.parse(response.data) }),
    },
  })
  const health = query.data?.data
  return (
    <>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Project setup</h1>
        <p className="text-sm text-muted-foreground">
          Admin foundation. Login and business screens will follow in the
          approved build order.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Backend connection</CardTitle>
          <CardDescription>
            Checks the FastAPI application through the /api proxy.
          </CardDescription>
          <CardAction>
            <Badge
              variant={query.isError ? "destructive" : "secondary"}
              role="status"
            >
              {query.isFetching
                ? "Checking…"
                : query.isError
                  ? "Unavailable"
                  : "Connected"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          {query.isPending ? (
            <p>Checking the API…</p>
          ) : query.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Cannot connect to the backend</AlertTitle>
              <AlertDescription>
                Start Docker Compose, then check the connection again.
              </AlertDescription>
            </Alert>
          ) : !health ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No connection details</EmptyTitle>
                <EmptyDescription>
                  Check the backend connection to load its status.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Tameez API</TableCell>
                  <TableCell>{health.version}</TableCell>
                  <TableCell>Healthy</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter>
          <Button
            disabled={query.isFetching}
            onClick={() => {
              void query.refetch()
            }}
          >
            Check connection
          </Button>
        </CardFooter>
      </Card>
    </>
  )
}
