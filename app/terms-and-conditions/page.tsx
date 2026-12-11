import type { Metadata } from "next"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { buildSocialMetadata } from "@/lib/seo/metadata"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"

const TERMS_PAGE_TITLE = "Queensland Car Rental - Rental Terms & Conditions"
const TERMS_PAGE_DESCRIPTION =
  "Read the rental terms and conditions for Queensland Car Rental Pty Ltd, including vehicle condition, excess, fuel, tolls, fines, accidents, late returns, and payment authorisation."

export const metadata: Metadata = {
  title: "Rental Terms & Conditions",
  description: TERMS_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: "Rental Terms & Conditions",
    description: TERMS_PAGE_DESCRIPTION,
    path: "/terms-and-conditions",
  }),
}

const termsSections = [
  {
    title: "Vehicle Availability",
    content: (
      <>
        Vehicle makes and models shown are examples; if the reserved vehicle is unavailable, an equivalent or upgraded
        vehicle within the same or higher category will be provided at no additional cost.
      </>
    ),
  },
  {
    title: "Vehicle Condition",
    content: (
      <>
        The vehicle must be returned in substantially the same condition in which it was provided, allowing for
        reasonable wear and tear. The hirer may be responsible for the cost of repairing damage occurring during the
        rental period, subject to the applicable excess and the terms of the rental agreement.
      </>
    ),
  },
  {
    title: "Rental Excess",
    content: (
      <>
        The standard rental excess is <strong>AUD $5,000</strong>. Where the optional Excess Reduction has been selected
        and paid for, the excess is reduced to <strong>AUD $1,000 for a one-off fee of $110</strong>, subject to the
        applicable rental and coverage conditions. Selecting Excess Reduction does not remove all liability or cover
        damage or conduct excluded under the rental agreement.
      </>
    ),
  },
  {
    title: "Fuel",
    content: (
      <>
        The vehicle must be returned with the fuel level at the same level as when the vehicle was collected or
        delivered. Refuelling charges may apply where the vehicle is returned with less fuel.
      </>
    ),
  },
  {
    title: "Permitted Driving Area",
    content: (
      <>
        The vehicle must not be taken outside the approved operating or metropolitan area without prior approval from
        Queensland Car Rental. Unauthorised trips may incur a <strong>$50 administration fee</strong> and may affect
        applicable coverage.
      </>
    ),
  },
  {
    title: "Tolls",
    content: (
      <>
        Queensland Car Rental vehicles are not automatically registered for road toll payments. If using toll roads, the
        hirer is responsible for arranging payment through an appropriate toll pass or by registering the rental vehicle
        with their own compatible toll account/eTag. The vehicle must be removed from the hirer&apos;s toll account when
        the rental ends. Unpaid tolls and associated administration charges remain the responsibility of the hirer.
      </>
    ),
  },
  {
    title: "Fines & Infringements",
    content: (
      <>
        The hirer is responsible for all traffic infringements, parking fines, toll violations and other penalties
        incurred during the rental period. An additional <strong>$50 administration fee</strong> may be charged for
        processing fines or infringements received by Queensland Car Rental.
      </>
    ),
  },
  {
    title: "Smoking, Pets & Cleaning",
    content: (
      <>
        Smoking and pets are not permitted in the vehicle unless expressly authorised by Queensland Car Rental. The vehicle
        must be returned in a reasonably clean condition. A <strong>$250 cleaning fee</strong> may apply where additional
        cleaning is required as a result of smoking, pets or excessive soiling.
      </>
    ),
  },
  {
    title: "Accidents & Damage",
    content: (
      <>
        Any accident, damage, theft or incident involving the vehicle must be reported to Queensland Car Rental as soon as
        reasonably possible. The hirer must provide accurate details of the incident and cooperate with any insurance or
        recovery process. Where the cost of damage is below the applicable excess or is not accepted as an insurance
        claim, the hirer may be responsible for the actual repair costs.
      </>
    ),
  },
  {
    title: "Late Return",
    content: (
      <>
        The vehicle must be returned on the agreed date and time unless an extension has been approved by Queensland Car
        Hire. A late fee of <strong>$90 per day</strong> may apply for each day the vehicle remains overdue, in addition
        to any applicable rental charges.
      </>
    ),
  },
  {
    title: "Authorised Use & Liability",
    content: (
      <>
        The vehicle may only be driven by an authorised driver listed or approved under the rental agreement. The vehicle
        must not be used unlawfully, recklessly, negligently or in breach of the rental agreement. The hirer may be
        responsible for losses, costs, damage or claims arising from an unauthorised or prohibited use of the vehicle.
      </>
    ),
  },
]

export default function TermsAndConditionsPage() {
  const pageSchema = buildPageJsonLd({
    name: "Rental Terms & Conditions",
    path: "/terms-and-conditions",
    description: TERMS_PAGE_DESCRIPTION,
  })

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      <main>
        <section className="border-b border-car-yellow/10 bg-gray-50 py-12 sm:py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl">
              <p className="text-sm font-bold uppercase tracking-wider text-car-yellow">Legal</p>
              <h1 className="mt-3 text-3xl font-black leading-tight text-gray-950 sm:text-5xl">
                {TERMS_PAGE_TITLE}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-gray-600 sm:text-lg">
                By proceeding with this booking, you acknowledge that you have read, understood and agree to the
                following Rental Terms & Conditions of Queensland Car Rental Pty Ltd.
              </p>
            </div>
          </div>
        </section>

        <section className="py-10 sm:py-14 lg:py-16">
          <div className="container mx-auto px-4">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
              <div className="grid gap-4">
                {termsSections.map((section, index) => (
                  <article
                    key={section.title}
                    className="rounded-lg border border-car-yellow/15 bg-white p-5 shadow-sm sm:p-6"
                  >
                    <div className="flex gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-car-yellow text-sm font-black text-white">
                        {index + 1}
                      </span>
                      <div>
                        <h2 className="text-lg font-black text-gray-950 sm:text-xl">{section.title}</h2>
                        <p className="mt-3 text-sm leading-7 text-gray-600 sm:text-base [&_strong]:font-black [&_strong]:text-car-yellow">
                          {section.content}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <aside className="rounded-lg border border-car-yellow/15 bg-car-yellow/[0.04] p-5 shadow-sm lg:sticky lg:top-24">
                <p className="text-xs font-bold uppercase tracking-wider text-car-yellow">Payment Authorisation</p>
                <h2 className="mt-2 text-xl font-black text-gray-950">Booking charges</h2>
                <p className="mt-4 text-sm leading-7 text-gray-600">
                  By completing your booking, you authorise Queensland Car Rental to charge the payment method supplied for
                  the agreed rental charges and, where applicable and permitted under the rental agreement, additional
                  charges including excess, vehicle damage, cleaning fees, late-return charges, tolls, infringements,
                  administration fees, fuel and other amounts properly payable under the rental agreement.
                </p>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
