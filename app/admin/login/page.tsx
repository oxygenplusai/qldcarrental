import { Suspense } from "react"
import { redirect } from "next/navigation"
import { AdminLoginForm } from "@/components/admin/login-form"
import { getCurrentAdminSessionState } from "@/lib/auth/admin"

export const dynamic = "force-dynamic"

export default async function AdminLoginPage() {
  let sessionState = null

  try {
    sessionState = await getCurrentAdminSessionState()
  } catch (error) {
    console.error("Failed to resolve the current admin session.", error)
  }

  if (sessionState?.status === "valid" && sessionState.session) {
    redirect("/admin")
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 shadow-xl shadow-gray-200/60">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-car-yellow">Admin</p>
          <h1 className="mt-2 text-3xl font-black text-gray-900">Dashboard Sign In</h1>
          <p className="mt-2 text-sm text-gray-500">Use your admin credentials to manage inventory and filters.</p>
        </div>
        <Suspense fallback={<div className="h-56 rounded-2xl border border-gray-100 bg-gray-50" />}>
          <AdminLoginForm />
        </Suspense>
      </div>
    </main>
  )
}
