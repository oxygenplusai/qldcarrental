import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { createCoupon, getAdminCoupons } from "@/lib/services/coupons"
import { createCouponSchema } from "@/lib/validation/coupons"

export const runtime = "nodejs"

export async function GET() {
  try {
    await requireAdmin()
    return Response.json({ coupons: await getAdminCoupons() })
  } catch (error) {
    return handleApiError(error, "Unable to load coupons.")
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const requestContext = await getSecurityRequestContext(request)
    const input = createCouponSchema.parse(await request.json())
    const coupon = await createCoupon(input)

    logSecurityEvent({
      event: "admin_coupon_created",
      actor: { adminId: admin.id, email: admin.email },
      request: requestContext,
      details: {
        couponId: coupon.id,
        couponCode: coupon.code,
        discountType: input.discountType,
        usageLimit: input.usageLimit,
        minimumRentalDays: input.minimumRentalDays,
        excludedCarCount: input.excludedCarIds.length,
      },
    })

    return Response.json({ coupon }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create coupon.")
  }
}

