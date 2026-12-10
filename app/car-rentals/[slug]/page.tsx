import { connection } from "next/server"
import { notFound, permanentRedirect } from "next/navigation"
import { getCarDetailHrefBySlug } from "@/lib/services/cars"

interface LegacyCarDetailPageProps {
  params: Promise<{ slug: string }>
}

export default async function LegacyCarDetailPage({ params }: LegacyCarDetailPageProps) {
  await connection()

  const { slug } = await params
  const detailHref = await getCarDetailHrefBySlug(slug)

  if (!detailHref) {
    notFound()
  }

  permanentRedirect(detailHref)
}
