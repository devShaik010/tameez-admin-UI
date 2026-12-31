import { Badge } from "@/components/ui/badge"
export function StatusBadge({ value }: { value: unknown }) {
  const text = String(value).replaceAll("_", " ")
  return (
    <Badge
      variant={
        ["cancelled", "failed", "out of stock"].includes(text)
          ? "destructive"
          : ["pending", "low stock", "packed"].includes(text)
            ? "outline"
            : "secondary"
      }
    >
      {text.charAt(0).toUpperCase() + text.slice(1)}
    </Badge>
  )
}
