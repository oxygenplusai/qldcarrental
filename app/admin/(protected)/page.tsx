import Link from "next/link"
import { getAdminDashboardStats } from "@/lib/services/cars"

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats()

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-3xl font-black text-gray-900">Dashboard</h2>
        <p className="mt-2 text-sm text-gray-500">Manage car listings, filters, and admin content from one place.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Cars", value: stats.totalCars },
          { label: "Featured Cars", value: stats.featuredCars },
          { label: "Managed Brands", value: stats.totalBrands },
          { label: "Fixed Car Types", value: stats.totalCarTypes },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-gray-500">{stat.label}</p>
            <p className="mt-3 text-4xl font-black text-gray-900">{stat.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Link href="/admin/cars" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-car-yellow/40">
          <h3 className="text-xl font-semibold text-gray-900">Manage Cars</h3>
          <p className="mt-2 text-sm text-gray-500">Create new listings, edit prices, update specs, and remove inactive cars.</p>
        </Link>

        <Link href="/admin/media" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-car-yellow/40">
          <h3 className="text-xl font-semibold text-gray-900">Media Library</h3>
          <p className="mt-2 text-sm text-gray-500">Upload once, reuse images everywhere, and keep deletion safety checks in one place.</p>
        </Link>

        <Link href="/admin/settings" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-car-yellow/40">
          <h3 className="text-xl font-semibold text-gray-900">Site Settings</h3>
          <p className="mt-2 text-sm text-gray-500">Update the homepage hero image without changing code.</p>
        </Link>

        <Link href="/admin/filters" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-car-yellow/40">
          <h3 className="text-xl font-semibold text-gray-900">Manage Filters</h3>
          <p className="mt-2 text-sm text-gray-500">Manage car brands and review the fixed car types used in the frontend sidebar.</p>
        </Link>

        <Link href="/admin/posts" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-car-yellow/40">
          <h3 className="text-xl font-semibold text-gray-900">Manage Blog</h3>
          <p className="mt-2 text-sm text-gray-500">Create, edit, and publish dynamic blog content with featured images.</p>
        </Link>
      </section>
    </div>
  )
}
