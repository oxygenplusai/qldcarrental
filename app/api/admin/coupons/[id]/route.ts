import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { deleteOrArchiveCoupon, updateCouponActiveStatus } from "@/lib/services/coupons"
import { couponIdSchema, updateCouponStatusSchema } from "@/lib/validation/coupons"

export const runtime = "nodejs"

interface CouponRouteContext {
  params: Promise<{ id: string }>
}

export async function PATCH(request: Request, context: CouponRouteContext) {
  try {
    const admin = await requireAdmin()
    const { id: rawId } = await context.params
    const id = couponIdSchema.parse(rawId)
    const input = updateCouponStatusSchema.parse(await request.json())
    const requestContext = await getSecurityRequestContext(request)

    await updateCouponActiveStatus(id, input.isActive)
    logSecurityEvent({
      event: "admin_coupon_status_updated",
      actor: { adminId: admin.id, email: admin.email },
      request: requestContext,
      details: { couponId: id, active: input.isActive },
    })

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to update coupon.")
  }
}

export async function DELETE(request: Request, context: CouponRouteContext) {
  try {
    const admin = await requireAdmin()
    const { id: rawId } = await context.params
    const id = couponIdSchema.parse(rawId)
    const requestContext = await getSecurityRequestContext(request)
    const result = await deleteOrArchiveCoupon(id)

    logSecurityEvent({
      event: result.archived ? "admin_coupon_archived" : "admin_coupon_deleted",
      actor: { adminId: admin.id, email: admin.email },
      request: requestContext,
      details: { couponId: id, archived: result.archived },
    })

    return Response.json(result)
  } catch (error) {
    return handleApiError(error, "Unable to delete coupon.")
  }
}

