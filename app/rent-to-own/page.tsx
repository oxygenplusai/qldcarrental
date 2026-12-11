import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  FileCheck2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AnimatedSection } from "@/components/animated-section"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"

const RENT_TO_OWN_DESCRIPTION =
  "Rent to own cars on the Gold Coast with Queensland Car Rental. Flexible weekly or monthly payments, no bank credit checks, all-inclusive pricing, and paths toward ownership."

export const metadata: Metadata = {
  title: "Rent to Own Cars Gold Coast & Brisbane",
  description: RENT_TO_OWN_DESCRIPTION,
  ...buildSocialMetadata({
    title: "Rent to Own Cars Gold Coast & Brisbane",
    description: RENT_TO_OWN_DESCRIPTION,
    path: "/rent-to-own",
    image: "/logo.svg",
  }),
}

const benefits = [
  {
    title: "No Bank Credit Checks",
    description:
      "Your past financial history should not stop your future drive. We focus on your current ability to pay.",
    icon: ShieldCheck,
  },
  {
    title: "All-Inclusive Pricing",
    description:
      "Registration, insurance, and scheduled maintenance can be bundled into one predictable weekly or monthly payment.",
    icon: Banknote,
  },
  {
    title: "Diverse Fleet",
    description:
      "Choose from economy hatchbacks, sleek sedans, or spacious family SUVs built for coastal and daily driving.",
    icon: Car,
  },
  {
    title: "Ultimate Flexibility",
    description:
      "Plans change. Flexible pathways can help you return, swap, buy out early, or keep working toward ownership.",
    icon: RefreshCcw,
  },
]

const steps = [
  {
    title: "Browse & Select",
    description:
      "Explore the current fleet and choose the vehicle class that fits your lifestyle, family needs, or business use.",
    icon: Car,
  },
  {
    title: "Quick Approval Process",
    description:
      "Skip the bank queues. Submit basic identification, proof of income, and local residency details for a fast review.",
    icon: FileCheck2,
  },
  {
    title: "Drive & Own",
    description:
      "Make predictable weekly or monthly payments while we help look after registration and scheduled upkeep.",
    icon: Sparkles,
  },
]

const comparisonRows = [
  {
    feature: "Credit History Check",
    traditional: "Strict check; instant rejection for bad scores",
    rentToOwn: "Flexible review; based on current income",
  },
  {
    feature: "Registration & Insurance",
    traditional: "Paid by you as extra upfront costs every year",
    rentToOwn: "Included in your regular payment",
  },
  {
    feature: "Routine Maintenance",
    traditional: "Paid entirely out of your pocket",
    rentToOwn: "Included for peace of mind driving",
  },
  {
    feature: "Contract Flexibility",
    traditional: "Locked in for 3-7 years with heavy exit fees",
    rentToOwn: "Flexible terms with early buyout options",
  },
  {
    feature: "Setup Speed",
    traditional: "Weeks of bank delays",
    rentToOwn: "Drive away within 24-48 hours",
  },
]

export default function RentToOwnPage() {
  const pageSchema = buildPageJsonLd({
    name: "Rent to Own Car Fleet",
    path: "/rent-to-own",
    description: RENT_TO_OWN_DESCRIPTION,
  })

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      <section className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)] py-20 text-white sm:py-24 lg:py-32">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="container relative z-10 mx-auto px-4">
          <div className="max-w-4xl">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-bold uppercase tracking-[0.22em] text-white/80">
              Rent to Own
            </span>
            <h1 className="mt-6 text-4xl font-black uppercase leading-[0.95] tracking-tight sm:text-5xl lg:text-7xl">
              Rent to Own Cars Gold Coast & Brisbane
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/82 sm:text-xl">
              Rent a premium vehicle with predictable weekly or monthly payments and a clearer path toward owning the car.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                <a href="#rent-to-own-enquiry">
                  Enquire Now
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-xl border-white/30 bg-white px-8 font-bold text-car-dark hover:bg-white/90 hover:text-car-red"
              >
                <Link href="/car-rentals">Browse Fleet</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <AnimatedSection className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">What is Rent to Own?</span>
            <h2 className="mt-3 text-3xl font-black text-gray-950 sm:text-4xl">
              A modern alternative to traditional car finance.
            </h2>
          </div>
          <div className="rounded-[2rem] border border-gray-200 bg-gray-50 p-6 text-base leading-8 text-gray-600 shadow-sm sm:p-8">
            <p>
              Traditional car finance can be a major headache involving strict credit checks, bank paperwork, and long-term locked-in commitments.
              Rent to Own is the modern, hassle-free alternative.
            </p>
            <p className="mt-5">
              Instead of dealing with bank loans, you rent a vehicle from our fleet for a fixed weekly or monthly payment.
              A portion of your payments can go toward the vehicle, or you may be given the option to buy out the car at the end of the term.
              It is ideal for Gold Coast locals, temporary residents, and business owners who need a reliable vehicle today without financial red tape.
            </p>
          </div>
        </div>
      </AnimatedSection>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Why choose Queensland Car Rental?</span>
            <h2 className="mt-3 text-3xl font-black text-gray-950 sm:text-4xl">
              Flexible ownership without bank stress.
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => (
              <article key={benefit.title} className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-car-red/10 text-car-red">
                  <benefit.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-xl font-black text-gray-950">{benefit.title}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-600">{benefit.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-10 max-w-3xl">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">How it works</span>
            <h2 className="mt-3 text-3xl font-black text-gray-950 sm:text-4xl">
              Simple approval. Predictable payments. Clear next steps.
            </h2>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            {steps.map((step, index) => (
              <article key={step.title} className="relative overflow-hidden rounded-[2rem] border border-gray-200 bg-white p-7 shadow-sm">
                <span className="absolute right-6 top-5 text-6xl font-black text-gray-100">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-car-red text-white">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="relative mt-6 text-2xl font-black text-gray-950">{step.title}</h3>
                <p className="relative mt-3 text-sm leading-7 text-gray-600">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-car-dark py-14 text-white sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-white/55">Compare options</span>
            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              Traditional Finance vs. Our Rent to Own
            </h2>
          </div>
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="bg-car-red text-white">
                  <tr>
                    <th className="px-5 py-4 font-black">Feature</th>
                    <th className="px-5 py-4 font-black">Traditional Bank Loan</th>
                    <th className="px-5 py-4 font-black">Queensland Car Rental Rent to Own</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {comparisonRows.map((row) => (
                    <tr key={row.feature} className="align-top">
                      <td className="px-5 py-5 font-black text-gray-950">{row.feature}</td>
                      <td className="px-5 py-5">{row.traditional}</td>
                      <td className="px-5 py-5">
                        <span className="inline-flex gap-2 font-semibold text-gray-950">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-car-red" />
                          {row.rentToOwn}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section id="rent-to-own-enquiry" className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-8 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div className="rounded-[2rem] bg-car-red p-7 text-white shadow-xl sm:p-9">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-white/70">Enquire now</span>
            <h2 className="mt-3 text-3xl font-black sm:text-4xl">Ready to secure your car?</h2>
            <p className="mt-4 leading-8 text-white/82">
              Do not let traditional finance slow you down. Send your details and our local team will be in touch with custom pricing packages.
            </p>
            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
              <Clock className="h-5 w-5 shrink-0" />
              <p className="text-sm font-semibold text-white/90">Most applications can be reviewed within 24 hours.</p>
            </div>
          </div>

          <form
            action="mailto:sales@qldcarhire.com.au"
            method="post"
            encType="text/plain"
            className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold text-gray-700">
                  Full Name
                  <Input name="Full Name" required className="h-12 rounded-xl" placeholder="Your full name" />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-gray-700">
                  Email Address
                  <Input name="Email Address" type="email" required className="h-12 rounded-xl" placeholder="you@example.com" />
                </label>
              </div>
              <label className="grid gap-2 text-sm font-semibold text-gray-700">
                Phone / WhatsApp Number
                <Input name="Phone / WhatsApp Number" type="tel" required className="h-12 rounded-xl" placeholder="+61 400 000 000" />
              </label>
              <label className="grid gap-2 text-sm font-semibold text-gray-700">
                Vehicle Preference
                <select
                  name="Vehicle Preference"
                  required
                  className="h-12 rounded-xl border border-input bg-background px-4 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select vehicle type
                  </option>
                  <option value="Economy Hatchback">Economy Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm font-semibold text-gray-700">
                Estimated Rental Duration / Intended Use
                <textarea
                  name="Estimated Rental Duration / Intended Use"
                  required
                  rows={5}
                  placeholder="Tell us how long you need the car and how you plan to use it."
                  className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
              </label>
              <Button type="submit" className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                Send Rent to Own Enquiry
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      </section>

      <Footer />
    </main>
  )
}
