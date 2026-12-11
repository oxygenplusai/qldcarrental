import { redirect } from "next/navigation"
import { LogoutButton } from "@/components/admin/logout-button"
import { AdminSessionExpiryGuard } from "@/components/admin/session-expiry-guard"
import { SiteLogo } from "@/components/site-logo"
import { getCurrentAdminSessionState } from "@/lib/auth/admin"

const navigationItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/cars", label: "Cars" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/filters", label: "Filters" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/posts", label: "Blog" },
]

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const sessionState = await getCurrentAdminSessionState()

  if (sessionState.status !== "valid" || !sessionState.session) {
    if (sessionState.status === "expired") {
      redirect("/admin/login?reason=expired")
    }

    redirect("/admin/login")
  }

  const session = sessionState.session

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSessionExpiryGuard expiresAt={session.expiresAt.toISOString()} />
      <header className="border-b border-car-red/40 bg-car-yellow shadow-[0_18px_40px_-28px_rgba(7,37,64,0.9)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <SiteLogo className="shrink-0" imageClassName="h-11 sm:h-12" priority />
          <LogoutButton />
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
        <aside className="relative z-10 shrink-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <nav className="space-y-2">
            {navigationItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  )
}
