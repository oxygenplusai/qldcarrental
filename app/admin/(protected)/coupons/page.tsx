import { CouponManager } from "@/components/admin/coupon-manager"
import { getAdminCoupons, getCouponAdminCars } from "@/lib/services/coupons"

export default async function AdminCouponsPage() {
  const [coupons, cars] = await Promise.all([getAdminCoupons(), getCouponAdminCars()])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Coupons</h2>
        <p className="mt-2 text-sm text-gray-500">
          Create controlled rental discounts, set redemption limits and dates, and exclude individual vehicles.
        </p>
      </div>

      <CouponManager coupons={coupons} cars={cars} />
    </div>
  )
}

