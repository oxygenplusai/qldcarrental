import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { FAQPageClient } from "@/components/faq-page-client"
import { buildSocialMetadata } from "@/lib/seo/metadata"
import { FAQ_CATEGORIES, FAQ_TOTAL } from "@/lib/faq"
import { WhatsAppIcon } from "@/components/whatsapp-icon"

const FAQ_PAGE_TITLE = "Car Rental FAQs: Prices, Bond, Insurance & More | QLD Car Rental"
const FAQ_PAGE_DESCRIPTION =
  "Answers to common car hire questions: what you need, prices from $69/day, bond, insurance, tolls, delivery, airport pickup, monthly hire and rent to own."

export const metadata: Metadata = {
  title: {
    absolute: FAQ_PAGE_TITLE,
  },
  description: FAQ_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: FAQ_PAGE_TITLE,
    description: FAQ_PAGE_DESCRIPTION,
    path: "/faq",
  }),
}

function buildFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_CATEGORIES.flatMap((category) =>
      category.questions.map((question) => ({
        "@type": "Question",
        name: question.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: question.answerHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
        },
      }))
    ),
  }
}

function serializeJsonLd(value: object) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
}

export default function FAQPage() {
  const faqSchema = buildFaqJsonLd()

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      <Header className="sticky top-0 z-50" />
      <FAQPageClient />

      <section className="relative overflow-hidden border-t border-white/15 bg-car-yellow py-14 text-white shadow-[0_-1px_0_rgba(7,37,64,0.12)] sm:py-16 lg:py-20">
        <div className="absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10" />
        <div className="container relative z-10 mx-auto px-4 text-center">
          <h2 className="text-[28px] font-black uppercase tracking-[-0.02em] sm:text-[40px]">
            Still Have a Question?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
            Talk to a real person on the Gold Coast. We reply fast by phone or WhatsApp, any time of day.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="tel:+611800753227"
              className="inline-flex h-12 items-center rounded-xl bg-white px-5 text-sm font-bold text-car-yellow"
            >
              Call 1800 753 227
            </a>
            <a
              href="https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-green-600 px-5 text-sm font-bold text-white"
            >
              <WhatsAppIcon className="h-5 w-5" />
              WhatsApp Us
            </a>
            <a
              href="/car-rentals"
              className="inline-flex h-12 items-center rounded-xl border border-white/50 px-5 text-sm font-bold text-white"
            >
              View Our Fleet
            </a>
          </div>
          <p className="mt-6 text-sm text-white/80">
            Cars from $69/day · Free delivery to 5 Gold Coast areas · No airport surcharge · Insurance included
          </p>
          <span className="sr-only">{FAQ_TOTAL} frequently asked questions</span>
        </div>
      </section>

      <a
        href="https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="hidden"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
      <Footer />
    </main>
  )
}
