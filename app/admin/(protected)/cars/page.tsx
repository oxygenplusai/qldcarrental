import Link from "next/link"
import { DeleteCarButton } from "@/components/admin/delete-car-button"
import { listAdminCars } from "@/lib/services/cars"

interface AdminCarsPageProps {
  searchParams?: Promise<{
    page?: string
  }>
}

function getPaginationHref(page: number) {
  return page <= 1 ? "/admin/cars" : `/admin/cars?page=${page}`
}

export default async function AdminCarsPage({ searchParams }: AdminCarsPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {}
  const page = resolvedSearchParams.page ? Number(resolvedSearchParams.page) : 1
  const { items: cars, pagination } = await listAdminCars({ page })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-black text-gray-900">Cars</h2>
          <p className="mt-2 text-sm text-gray-500">Add, edit, and delete rental car listings.</p>
        </div>
        <Link href="/admin/cars/new" className="inline-flex h-11 items-center justify-center rounded-xl bg-car-yellow px-5 text-sm font-semibold text-white hover:bg-car-red">
          Create Car
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr className="text-left text-sm font-semibold text-gray-600">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Daily Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Images</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
              {cars.map((car) => (
                <tr key={car.id}>
                  <td className="px-4 py-4">
                    <div className="font-semibold text-gray-900">{car.name}</div>
                    <div className="text-xs text-gray-500">{car.slug}</div>
                  </td>
                  <td className="px-4 py-4">{car.brand}</td>
                  <td className="px-4 py-4">AUD {car.pricePerDay}</td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        car.isListed
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {car.isListed ? "Listed" : "Delisted"}
                    </span>
                  </td>
                  <td className="px-4 py-4">{car.featured ? "Yes" : "No"}</td>
                  <td className="px-4 py-4">{car.imageCount}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/cars/${car.id}/edit`}
                        className="inline-flex h-9 items-center rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </Link>
                      <DeleteCarButton carId={car.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-gray-100 px-4 py-3 text-xs leading-relaxed text-gray-500">
          Showing {cars.length} of {pagination.totalItems} cars.
        </p>

        {cars.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-gray-500">No cars yet. Create your first listing.</div>
        ) : null}

        {pagination.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-4 text-sm">
            <Link
              href={getPaginationHref(Math.max(1, pagination.page - 1))}
              className={`inline-flex h-9 items-center rounded-lg border px-3 ${
                pagination.hasPreviousPage
                  ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                  : "pointer-events-none border-gray-100 text-gray-300"
              }`}
            >
              Previous
            </Link>
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Link
              href={getPaginationHref(pagination.page + 1)}
              className={`inline-flex h-9 items-center rounded-lg border px-3 ${
                pagination.hasNextPage
                  ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                  : "pointer-events-none border-gray-100 text-gray-300"
              }`}
            >
              Next
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  )
}
