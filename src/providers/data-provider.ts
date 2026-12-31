import type { DataProvider } from "@refinedev/core"
import { API_URL, ApiError, request } from "@/lib/api"

type ListResponse<T> = { data: T[]; total: number }

export const dataProvider: DataProvider = {
  getApiUrl: () => API_URL,
  getList: async ({ resource, pagination, sorters, filters }) => {
    const query = new URLSearchParams({
      page: String(pagination?.currentPage ?? 1),
      page_size: String(pagination?.pageSize ?? 20),
    })
    if (sorters && sorters.length > 1)
      throw new ApiError(400, "Only one sort field is supported.")
    if (sorters?.[0]) {
      query.set("sort_by", sorters[0].field)
      query.set("sort_order", sorters[0].order)
    }
    for (const filter of filters ?? []) {
      if (
        !("field" in filter) ||
        !["eq", "contains"].includes(filter.operator)
      ) {
        throw new ApiError(400, "Unsupported filter operator.")
      }
      if (
        filter.value !== undefined &&
        filter.value !== null &&
        filter.value !== ""
      ) {
        query.set(
          filter.operator === "contains" ? "search" : filter.field,
          filter.field === "low" ? "true" : String(filter.value)
        )
      }
    }
    return request<ListResponse<never>>(`${API_URL}/${resource}?${query}`)
  },
  getOne: async ({ resource, id }) => ({
    data: await request<never>(
      `${API_URL}/${resource}/${encodeURIComponent(id)}`
    ),
  }),
  create: async ({ resource, variables }) => ({
    data: await request<never>(`${API_URL}/${resource}`, {
      method: "POST",
      body: JSON.stringify(variables),
    }),
  }),
  update: async ({ resource, id, variables }) => ({
    data: await request<never>(
      `${API_URL}/${resource}/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(variables) }
    ),
  }),
  deleteOne: async () => {
    throw new ApiError(405, "Records are deactivated, not deleted.")
  },
  custom: async ({ url, method, payload, headers, query }) => {
    const params = new URLSearchParams(
      query as Record<string, string> | undefined
    ).toString()
    return {
      data: await request<never>(`${url}${params ? `?${params}` : ""}`, {
        method: method.toUpperCase(),
        headers,
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      }),
    }
  },
}
