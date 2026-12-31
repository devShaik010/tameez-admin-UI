import { useState } from "react"
import { useList } from "@refinedev/core"
import type {
  ColumnDef,
  PaginationState,
  SortingState,
} from "@tanstack/react-table"
import { DataTable } from "@/components/data-table"
import type { Resource, Row } from "@/preview/store"

export function ResourceTable({
  resource,
  columns,
  search = "",
  filterField = "",
  filter = "all",
  pageSize = 5,
}: {
  resource: Resource
  columns: ColumnDef<Row>[]
  search?: string
  filterField?: string
  filter?: string
  pageSize?: number
}) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })
  const [sorting, setSorting] = useState<SortingState>([])
  const { query, result } = useList<Row>({
    resource,
    pagination: {
      mode: "server",
      currentPage: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
    },
    sorters: sorting.map((sort) => ({
      field: sort.id,
      order: sort.desc ? "desc" : "asc",
    })),
    filters: [
      { field: "search", operator: "contains", value: search },
      ...(filterField && filter !== "all"
        ? [{ field: filterField, operator: "eq" as const, value: filter }]
        : []),
    ],
    queryOptions: { retry: false },
  })
  return (
    <DataTable
      columns={columns}
      data={result.data ?? []}
      total={result.total ?? 0}
      pagination={pagination}
      onPaginationChange={setPagination}
      sorting={sorting}
      onSortingChange={(update) => {
        setSorting(update)
        setPagination((previous) => ({ ...previous, pageIndex: 0 }))
      }}
      loading={query.isPending}
      error={query.isError ? query.error.message : undefined}
      onRetry={() => {
        void query.refetch()
      }}
    />
  )
}
