import { useState } from "react"
import { Controller, useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useInvalidate } from "@refinedev/core"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel, FieldError } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Resource, Row } from "@/preview/store"
import { API_URL, getToken, request } from "@/lib/api"

export type FormField = {
  name: string
  label: string
  type?: "number" | "money" | "checkbox" | "textarea" | "select" | "optional"
  options?: string[]
  choices?: { value: string; label: string }[]
}
export function RecordForm({
  resource,
  title,
  fields,
  record,
  onClose,
}: {
  resource: Resource
  title: string
  fields: FormField[]
  record?: Row
  onClose: () => void
}) {
  const invalidate = useInvalidate()
  const [savedId, setSavedId] = useState(record?.id)
  const [upload, setUpload] = useState<File | null>(null)
  const [submitError, setSubmitError] = useState("")
  const shape: Record<string, z.ZodType> = {}
  const defaults: Record<string, unknown> = {}
  for (const field of fields) {
    shape[field.name] =
      field.type === "checkbox"
        ? z.boolean()
        : field.type === "number"
          ? z.coerce.number().int().min(0, "Must be zero or more")
          : field.type === "money"
            ? z
                .string()
                .regex(
                  /^\d+(\.\d{1,2})?$/,
                  "Enter an amount with up to two decimals"
                )
                .transform((value) => {
                  const [whole, fraction = ""] = value.split(".")
                  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"))
                })
            : field.type === "optional" || field.type === "textarea"
              ? z.string()
              : z.string().trim().min(1, `${field.label} is required`)
    if (field.name === "slug")
      shape[field.name] = z
        .string()
        .regex(
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
          "Use lowercase words separated by hyphens"
        )
    defaults[field.name] =
      field.type === "checkbox"
        ? (record?.[field.name] ?? true)
        : field.type === "money"
          ? (Number(record?.[field.name] || 0) / 100).toFixed(2)
          : (record?.[field.name] ??
            field.choices?.[0]?.value ?? field.options?.[0] ??
            (field.type === "number" ? 0 : ""))
  }
  const form = useForm<Record<string, unknown>>({
    defaultValues: defaults,
    resolver: zodResolver(z.object(shape)) as Resolver<Record<string, unknown>>,
  })
  async function submit(values: Record<string, unknown>) {
    setSubmitError("")
    try {
      const saved = await request<Row>(`${API_URL}/${resource}${savedId ? `/${savedId}` : ""}`, {
        method: savedId ? "PATCH" : "POST", body: JSON.stringify(values),
      })
      setSavedId(saved.id)
      if (upload && resource === "products") {
        const body = new FormData()
        body.append("file", upload)
        const response = await fetch(`${API_URL}/products/${saved.id}/image`, {
          method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body,
        })
        if (!response.ok) throw new Error(`Details saved. ${(await response.json()).detail || "Image upload failed"}`)
      }
      await invalidate({ resource, invalidates: ["all"] })
      onClose()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save")
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {resource === "products" ? "Set catalog details, price and visibility." : resource === "shipments" ? "Enter courier details and update delivery progress." : "Organize the catalog."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit(submit)}
          className="space-y-4"
          noValidate
        >
          <div className="max-h-[60vh] space-y-4 overflow-y-auto px-1">
            {fields.map((field) => (
              <Field
                key={field.name}
                data-invalid={Boolean(form.formState.errors[field.name])}
              >
                {field.type === "checkbox" ? (
                  <Controller
                    name={field.name}
                    control={form.control}
                    render={({ field: control }) => (
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`edit-${field.name}`}
                          checked={Boolean(control.value)}
                          onCheckedChange={control.onChange}
                        />
                        <FieldLabel htmlFor={`edit-${field.name}`}>
                          {field.label}
                        </FieldLabel>
                      </div>
                    )}
                  />
                ) : (
                  <>
                    <FieldLabel htmlFor={`edit-${field.name}`}>
                      {field.label}
                    </FieldLabel>
                    {field.type === "select" ? (
                      <Controller
                        name={field.name}
                        control={form.control}
                        render={({ field: control }) => (
                          <Select
                            value={String(control.value)}
                            onValueChange={control.onChange}
                          >
                            <SelectTrigger id={`edit-${field.name}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(field.choices || field.options?.map((value) => ({ value, label: value })) || []).map(({ value, label }) => (
                                <SelectItem key={value} value={value}>
                                  {label.replaceAll("_", " ")}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    ) : field.type === "textarea" ? (
                      <Textarea
                        id={`edit-${field.name}`}
                        {...form.register(field.name)}
                      />
                    ) : (
                      <Input
                        id={`edit-${field.name}`}
                        type={field.type === "number" ? "number" : "text"}
                        inputMode={
                          field.type === "money" ? "decimal" : undefined
                        }
                        aria-invalid={Boolean(
                          form.formState.errors[field.name]
                        )}
                        {...form.register(field.name)}
                      />
                    )}
                  </>
                )}
                {form.formState.errors[field.name] && (
                  <FieldError>
                    {String(form.formState.errors[field.name]?.message)}
                  </FieldError>
                )}
              </Field>
            ))}
          </div>
          {resource === "products" && <Field><FieldLabel htmlFor="product-image">Product image</FieldLabel><Input id="product-image" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setUpload(event.target.files?.[0] || null)} /><p className="text-xs text-muted-foreground">Requires configured Cloudinary. Up to 5 MB.</p></Field>}
          {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
