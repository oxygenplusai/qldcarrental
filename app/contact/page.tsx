import { Metadata } from "next"
import { MapPin, Phone, Mail, Clock, MessageCircle, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { AnimatedSection } from "@/components/animated-section"
import { AnimatedHeading } from "@/components/animated-heading"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"

const CONTACT_PAGE_DESCRIPTION =
  "Contact Queensland Car Rental for Gold Coast and Brisbane car hire, pickup and delivery. Call 1800 753 227 or use WhatsApp."

export const metadata: Metadata = {
  title: "Contact Queensland Car Rental",
  description: CONTACT_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: "Contact Queensland Car Rental",
    description: CONTACT_PAGE_DESCRIPTION,
    path: "/contact",
  }),
}

const CONTACT_PHONE_LABEL = "+61 1800753227"
const CONTACT_PHONE_HREF = "tel:+611800753227"
const CONTACT_EMAIL = "sales@qldcarhire.com.au"
const GOOGLE_MAP_EMBED_URL =
  "https://www.google.com/maps?q=5%20Wrights%20Place%20Arundel%20QLD%204214&z=12&output=embed"

const contactLocations = [
  {
    name: "Arundel Pickup Location",
    address: "5 Wrights Place, Arundel QLD 4214",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=5%20Wrights%20Place%20Arundel%20QLD%204214",
  },
  {
    name: "Broadbeach Pickup Location",
    address: "90 Surf Parade, Broadbeach QLD 4218",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=90%20Surf%20Parade%20Broadbeach%20QLD%204218",
  },
]

export default function ContactPage() {
  const pageSchema = buildPageJsonLd({
    type: "ContactPage",
    name: "Contact Queensland Car Rental",
    path: "/contact",
    description: CONTACT_PAGE_DESCRIPTION,
    contact: {
      email: CONTACT_EMAIL,
      phone: CONTACT_PHONE_LABEL,
    },
  })

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      {/* Hero Section */}
      <AnimatedSection className="relative bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)] py-16 sm:py-20 lg:py-24 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <AnimatedHeading as="h1" className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-4 animate-fade-in-up">
              Contact <span className="text-sky-300">Queensland Car Rental</span>
            </AnimatedHeading>
            <p className="text-gray-300 text-lg sm:text-xl animate-fade-in-up stagger-1">
              We&apos;re here to help you find the perfect car for your needs
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* Quick Contact Cards */}
      <AnimatedSection className="py-8 sm:py-12 -mt-8 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href={CONTACT_PHONE_HREF}
              className="card-premium p-6 flex items-center gap-4 group hover:border-car-yellow/50 stagger-1"
            >
              <div className="w-14 h-14 rounded-xl bg-car-yellow/10 flex items-center justify-center group-hover:bg-car-yellow transition-colors">
                <Phone className="h-6 w-6 text-car-yellow group-hover:text-white transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Call Us</p>
                <p className="font-bold text-gray-900">{CONTACT_PHONE_LABEL}</p>
              </div>
            </a>
            
            <a
              href="https://wa.me/61487223344"
              target="_blank"
              rel="noopener noreferrer"
              className="card-premium p-6 flex items-center gap-4 group hover:border-car-yellow/25 stagger-2"
            >
              <div className="w-14 h-14 rounded-xl bg-car-yellow/10 flex items-center justify-center group-hover:bg-car-red transition-colors">
                <MessageCircle className="h-6 w-6 text-car-red group-hover:text-white transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-500">WhatsApp</p>
                <p className="font-bold text-gray-900">Chat Now</p>
              </div>
            </a>
            
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="card-premium p-6 flex items-center gap-4 group hover:border-car-yellow/50 stagger-3"
            >
              <div className="w-14 h-14 rounded-xl bg-car-yellow/10 flex items-center justify-center group-hover:bg-car-yellow transition-colors">
                <Mail className="h-6 w-6 text-car-yellow group-hover:text-white transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Email Us</p>
                <p className="font-bold text-gray-900">{CONTACT_EMAIL}</p>
              </div>
            </a>
            
            <div className="card-premium p-6 flex items-center gap-4 stagger-4">
              <div className="w-14 h-14 rounded-xl bg-car-yellow/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-car-yellow" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Working Hours</p>
                <p className="font-bold text-gray-900">9AM - 8PM</p>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Main Content */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <AnimatedHeading as="h2" className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Send Us a Message</AnimatedHeading>
              <p className="text-gray-600 mb-8">Fill out the form below and we&apos;ll get back to you within 24 hours.</p>
              
              <form className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="John Doe"
                      className="h-12 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+61 400 000 000"
                      className="h-12 rounded-xl"
                    />
                  </div>
                </div>
                
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    className="h-12 rounded-xl"
                  />
                </div>
                
                <div>
                  <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                    Subject
                  </label>
                  <Input
                    id="subject"
                    type="text"
                    placeholder="Car rental inquiry"
                    className="h-12 rounded-xl"
                  />
                </div>
                
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    placeholder="Tell us about your requirements..."
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  />
                </div>
                
                <Button
                  type="submit"
                  className="w-full sm:w-auto bg-car-yellow hover:bg-car-red text-white font-bold h-12 px-8 rounded-xl"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Message
                </Button>
              </form>
            </div>

            {/* Locations */}
            <div>
              <AnimatedHeading as="h2" className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Our Locations</AnimatedHeading>
              <p className="text-gray-600 mb-8">Choose the closest Gold Coast pickup point and plan your collection with ease.</p>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {contactLocations.map((location) => (
                  <article key={location.name} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-car-yellow/10 text-car-red">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-950">{location.name}</h3>
                    <p className="mt-2 font-semibold text-gray-800">{location.address}</p>
                    <a
                      href={location.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex text-sm font-bold text-car-red hover:text-car-red/80"
                    >
                      Open in Google Maps
                    </a>
                  </article>
                ))}
              </div>
              
              <div className="mt-6 h-64 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                <iframe
                  src={GOOGLE_MAP_EMBED_URL}
                  title="Queensland Car Rental Arundel location map"
                  className="h-full w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <Footer />
    </main>
  )
}

