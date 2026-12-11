import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"

const PRIVACY_PAGE_DESCRIPTION =
  "Read how Queensland Car Rental collects, uses, and protects your personal information in accordance with the Australian Privacy Principles."

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: PRIVACY_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: "Privacy Policy",
    description: PRIVACY_PAGE_DESCRIPTION,
    path: "/privacy-policy",
  }),
}

const privacySections = [
  {
    title: "1. Introduction",
    content: [
      "Queensland Car Rental (\"we,\" \"us,\" or \"our\") is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your personal information in accordance with the Australian Privacy Principles.",
    ],
  },
  {
    title: "2. Information We Collect",
    content: [
      "To provide our rental services, we collect information including:",
      "Identity Data: Full name, date of birth, and copies of your driver's license.",
      "Contact Data: Email address, phone number, and residential or hotel address.",
      "Financial Data: Credit card details and billing information for bonds and rental payments.",
      "Vehicle Data: We may use GPS tracking on certain vehicles for security and roadside assistance purposes.",
    ],
  },
  {
    title: "3. How We Use Your Information",
    content: [
      "We use your data strictly for:",
      "Processing your vehicle booking and verifying your identity.",
      "Managing insurance claims and security bonds.",
      "Communicating with you via WhatsApp or email regarding your rental.",
      "Coordinating local vehicle delivery to your hotel or residence.",
    ],
  },
  {
    title: "4. Disclosure to Third Parties",
    content: [
      "We do not sell your data. We only share information with third parties when necessary, such as:",
      "Insurance providers in the event of an accident or claim.",
      "Law enforcement or toll road operators (e.g., Linkt) if required by law.",
      "Debt collection agencies if rental terms are breached.",
    ],
  },
  {
    title: "5. Data Security",
    content: [
      "We implement industry-standard security measures to protect your data from unauthorized access. Your digital information is stored securely, and physical documents are destroyed once they are no longer required for legal or insurance purposes.",
    ],
  },
  {
    title: "6. Your Rights",
    content: [
      "Under the Privacy Act 1988, you have the right to:",
      "Access the personal information we hold about you.",
      "Request corrections to any inaccurate data.",
      "Opt-out of any marketing communications at any time.",
    ],
  },
  {
    title: "7. Contact Us",
    content: [
      "If you have any questions regarding this Privacy Policy or how your data is handled, please contact our privacy officer through our official website contact form.",
    ],
  },
]

export default function PrivacyPolicyPage() {
  const pageSchema = buildPageJsonLd({
    name: "Privacy Policy",
    path: "/privacy-policy",
    description: PRIVACY_PAGE_DESCRIPTION,
  })

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      <section className="bg-gray-50 py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-car-yellow">Legal</p>
            <h1 className="mt-2 text-3xl font-black text-gray-900 sm:text-4xl">Privacy Policy</h1>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl space-y-8">
            {privacySections.map((section) => (
              <article key={section.title} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">{section.title}</h2>
                <div className="mt-4 space-y-3 text-gray-600 leading-relaxed">
                  {section.content.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
