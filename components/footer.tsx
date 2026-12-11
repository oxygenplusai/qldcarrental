import Link from "next/link"
import { Phone, Clock, Facebook, Instagram, Mail, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SiteLogo } from "@/components/site-logo"

function TikTokIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M16.6 4c.3 2 1.5 3.2 3.4 3.4v2.4c-1.3.1-2.5-.2-3.5-.7v5.2c0 3.2-2.6 5.8-5.8 5.8s-5.8-2.6-5.8-5.8 2.6-5.8 5.8-5.8c.2 0 .5 0 .7.1v2.6c-.2 0-.4-.1-.7-.1-1.7 0-3.1 1.4-3.1 3.1s1.4 3.1 3.1 3.1 3.1-1.4 3.1-3.1V2h2.8v2z" />
    </svg>
  )
}

const footerLinks = {
  company: [
    { label: "About Us", href: "/about" },
    { label: "Our Fleet", href: "/car-rentals" },
    { label: "Rent to Own", href: "/rent-to-own" },
    { label: "FAQs", href: "/faq" },
    { label: "Contact Us", href: "/contact" },
    { label: "Blog", href: "/blog" },
  ],
  carTypes: [
    { label: "Economy Cars", href: "/car-rentals?category=economy" },
    { label: "Luxury Cars", href: "/car-rentals?category=luxury" },
    { label: "SUV Cars", href: "/car-rentals?category=suv" },
    { label: "Family Cars", href: "/car-rentals?category=family" },
  ],
  locations: [
    { label: "Gold Coast", href: "/car-hire-gold-coast" },
    { label: "Gold Coast Airport", href: "/car-hire-gold-coast-airport" },
    { label: "Brisbane", href: "/car-hire-brisbane" },
    { label: "Brisbane Airport", href: "/car-hire-brisbane-airport" },
    { label: "Brisbane CBD", href: "/car-hire-brisbane-cbd" },
    { label: "All locations", href: "/locations" },
  ],
}

const socialLinks = [
  { icon: Facebook, href: "https://www.facebook.com/share/1CisJ3GMT6/", label: "Facebook" },
  { icon: Instagram, href: "https://www.instagram.com/queenslandcarhire?igsh=aTU2cjkwZDBqODV1", label: "Instagram" },
  { icon: TikTokIcon, href: "https://www.tiktok.com/@queenslandcarhire?_r=1&_t=ZS-95vC1O83iVx", label: "TikTok" },
]

export function Footer() {
  const showNewsletter = false

  return (
    <footer className="border-t border-white/12 bg-car-yellow text-white">
      {showNewsletter ? (
        <div>
          <div className="container mx-auto px-4 py-10 sm:py-12">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="text-center lg:text-left">
                <h3 className="text-xl sm:text-2xl font-bold mb-2">Subscribe to Our Newsletter</h3>
                <p className="text-white/75 text-sm sm:text-base">Get exclusive deals and offers delivered to your inbox</p>
              </div>
              <form className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  className="bg-white/10 border-white/25 text-white placeholder:text-white/60 h-12 w-full sm:w-72 rounded-xl"
                />
                <Button className="bg-white text-car-yellow hover:bg-white/90 font-bold h-12 px-6 rounded-xl whitespace-nowrap">
                  Subscribe
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </div>
            <div className="mt-10 h-[2px] rounded-full bg-white/30 sm:mt-12" />
          </div>
        </div>
      ) : null}

      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12 sm:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5 lg:grid-cols-[2fr_1fr_1fr_1fr_1.35fr] lg:gap-12">
          {/* Logo & Description */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <SiteLogo className="mb-4" imageClassName="h-[3.25rem] sm:h-16" />
            <p className="text-white/75 text-sm leading-relaxed mb-6 max-w-sm">
              Queensland Car Rental is your premier local choice for vehicle rentals on the Gold Coast.
              From exotic supercars to reliable family SUVs, we provide a personalized, high-end
              experience without the airport hassle.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white hover:text-car-yellow transition-all"
                  aria-label={social.label}
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-4 text-white">Company</h4>
            <ul className="space-y-2.5">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-white/75 hover:text-white transition-colors text-sm inline-flex items-center gap-1 group"
                  >
                    <ArrowRight className="h-3 w-3 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Car Types Links */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-4 text-white">Car Types</h4>
            <ul className="space-y-2.5">
              {footerLinks.carTypes.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-white/75 hover:text-white transition-colors text-sm inline-flex items-center gap-1 group"
                  >
                    <ArrowRight className="h-3 w-3 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Locations Links */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-4 text-white">Locations</h4>
            <ul className="space-y-2.5">
              {footerLinks.locations.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-white/75 hover:text-white transition-colors text-sm inline-flex items-center gap-1 group"
                  >
                    <ArrowRight className="h-3 w-3 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-bold text-sm uppercase tracking-wider mb-4 text-white">Contact Us</h4>
            <div className="space-y-3">
              <a
                href="tel:+611800753227"
                className="group flex items-start gap-2.5 text-white/75 transition-colors hover:text-white"
              >
                <Phone className="mt-0.5 h-4 w-4 flex-shrink-0 text-white" />
                <div>
                  <p className="text-xs text-white/60">Call Us</p>
                  <p className="text-white font-semibold">+61 1800 753 227</p>
                </div>
              </a>
              
              <a
                href="mailto:sales@qldcarhire.com.au"
                className="group flex items-start gap-2.5 text-white/75 transition-colors hover:text-white"
              >
                <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-white" />
                <div>
                  <p className="text-xs text-white/60">Email Us</p>
                  <p className="text-white font-semibold text-sm">sales@qldcarhire.com.au</p>
                </div>
              </a>
              
              <div className="flex items-start gap-2.5 text-white/75">
                <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-white" />
                <div>
                  <p className="text-xs text-white/60">Working Hours</p>
                  <p className="text-white text-sm">Mon-Sat: 9AM-8PM</p>
                  <p className="text-white text-sm">Sunday: 10AM-8PM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/10">
        <div className="container mx-auto px-4 py-5">
          <div className="flex flex-col items-center justify-between gap-4 text-center text-sm text-white/75 sm:flex-row sm:text-left">
            <div>
              <p>&copy; 2026 Queensland Car Rental. All rights reserved.</p>
              <p className="mt-1 text-xs text-white/60">
                Designed and Developed by{" "}
                <a
                  href="https://oxygenplus.ai/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white/80 transition-colors hover:text-white"
                >
                  Oxygen Plus
                </a>
                .
              </p>
            </div>
            <div className="flex items-center gap-4 sm:gap-6">
              <Link href="/terms-and-conditions" className="hover:text-white transition-colors">
                Terms & Conditions
              </Link>
              <Link href="/privacy-policy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
