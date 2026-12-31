import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { authenticate } from "@/providers/auth-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const schema = z.object({ email: z.string().min(1, "Enter your email or local username"), password: z.string().min(1, "Enter your password") })
type Values = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const [error, setError] = useState("")
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) })
  const submit = handleSubmit(async (values) => {
    setError("")
    try {
      await authenticate(values.email, values.password)
      navigate("/", { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed")
    }
  })
  return <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
    <Card className="w-full max-w-md">
      <CardHeader><CardTitle className="text-2xl">Tameez Admin</CardTitle><CardDescription>Sign in to manage catalog, orders and fulfillment.</CardDescription></CardHeader>
      <CardContent><form onSubmit={submit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="email">Email or local username</Label><Input id="email" autoComplete="username" {...register("email")} aria-invalid={!!errors.email} />{errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}</div>
        <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" {...register("password")} aria-invalid={!!errors.password} />{errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}</div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</Button>
      </form></CardContent>
    </Card>
  </main>
}
