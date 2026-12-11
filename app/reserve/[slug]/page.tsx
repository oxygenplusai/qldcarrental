import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { ReservationPageClient } from "@/components/reservation-page-client"
import { getCarBySlug } from "@/lib/services/cars"

export const revalidate = 300

interface ReservePageProps {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: ReservePageProps): Promise<Metadata> {
  const { slug } = await params
  const car = await getCarBySlug(slug)

  if (!car) {
    return {}
  }

  return {
    robots: {
      index: false,
      follow: true,
    },
    title: `Reserve ${car.name} | Queensland Car Rental`,
    description: `Reserve ${car.name} with QLD Car Rental.`,
  }
}

export default async function ReservePage({ params }: ReservePageProps) {
  await connection()

  const { slug } = await params
  const car = await getCarBySlug(slug)

  if (!car) {
    notFound()
  }

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-gray-50">
      <Header />
      <main className="container mx-auto w-full max-w-[100vw] overflow-x-hidden px-4 py-6 sm:py-8 lg:py-10">
        <ReservationPageClient car={car} />
      </main>
      <Footer />
    </div>
  )
}
