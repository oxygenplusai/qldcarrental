import { notFound, permanentRedirect } from "next/navigation"
import { getLegacyLocationRedirect } from "@/lib/locations"

interface LegacyLocationPageProps {
  params: Promise<{ slug: string }>
}

export default async function LegacyLocationPage({ params }: LegacyLocationPageProps) {
  const { slug } = await params
  const redirectHref = getLegacyLocationRedirect(slug)

  if (!redirectHref) {
    notFound()
  }

  permanentRedirect(redirectHref)
}
