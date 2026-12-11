"use client"

import { useEffect, useState } from "react"
import { Menu, Phone } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { preload } from "swr"
import { fetchJson } from "@/lib/client/fetch-json"
import { SiteLogo } from "@/components/site-logo"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/car-rentals", label: "Rent a Car" },
  { href: "/car-hire-brisbane", label: "Car Hire Brisbane" },
  { href: "/rent-to-own", label: "Rent to Own" },
  { href: "/locations", label: "Locations" },
  { href: "/faq", label: "FAQs" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

const dataPrefetchMap = {
  "/blog": "/api/public/blog",
  "/car-rentals": "/api/public/cars",
} as const

export function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const preloadRouteData = (href: string) => {
    const dataHref = dataPrefetchMap[href as keyof typeof dataPrefetchMap]

    if (!dataHref) {
      return
    }

    preload(dataHref, fetchJson)
  }

  useEffect(() => {
    navLinks.forEach((link) => {
      router.prefetch(link.href)
      preloadRouteData(link.href)
    })
  }, [router])

  useEffect(() => {
    setPendingHref(null)
    setMobileMenuOpen(false)
  }, [pathname])

  const handleNavigate = (href: string) => {
    if (href === pathname) {
      return
    }

    setPendingHref(href)
  }

  return (
    <nav className="relative z-50 bg-car-yellow">
      <div
        className={`absolute inset-x-0 top-0 h-1 origin-left bg-white/85 transition-transform duration-300 ${
          pendingHref ? "scale-x-100" : "scale-x-0"
        }`}
      />
      <div className="container mx-auto px-4">
        <div className="grid h-16 grid-cols-[auto_1fr_auto] items-center gap-3 sm:h-20 sm:gap-8 lg:grid-cols-[auto_1fr_auto]">
          <SiteLogo
            priority
            className="shrink-0"
            imageClassName="h-10 sm:h-12 lg:h-14"
            onClick={() => handleNavigate("/")}
          />

          <div className="hidden items-center justify-center gap-9 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => handleNavigate(link.href)}
                onMouseEnter={() => preloadRouteData(link.href)}
                className="flex items-center gap-2 text-base font-medium text-white/85 transition-colors hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <a
            href="tel:+611800753227"
            aria-label="Call Queensland Car Rental on 1800 753 227"
            className="hidden h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-bold text-car-yellow transition-colors hover:bg-white/95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:inline-flex lg:h-10 lg:px-3.5"
          >
            <Phone className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Call Us Now</span>
          </a>

          <div className="col-start-3 flex items-center gap-2 justify-self-end lg:hidden">
            <a
              href="tel:+611800753227"
              aria-label="Call Queensland Car Rental on 1800 753 227"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/30 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <Phone className="h-5 w-5" />
            </a>
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/30 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="z-[70] w-[85vw] max-w-sm border-l-0 bg-car-yellow text-white">
                <SheetHeader className="border-b border-white/20 pb-4">
                  <SheetTitle className="text-left text-lg font-bold text-white">Menu</SheetTitle>
                  <SheetDescription className="sr-only">
                    Main site navigation links and quick call action.
                  </SheetDescription>
                </SheetHeader>

                <div className="mt-4 flex flex-col gap-2 px-4">
                  {navLinks.map((link) => (
                    <SheetClose asChild key={link.label}>
                      <Link
                        href={link.href}
                        onClick={() => handleNavigate(link.href)}
                        className={`flex items-center justify-between rounded-lg px-3 py-3 text-base font-medium transition-colors ${
                          pathname === link.href ? "bg-white text-car-yellow" : "text-white hover:bg-white/10"
                        }`}
                      >
                        <span>{link.label}</span>
                      </Link>
                    </SheetClose>
                  ))}

                  <a
                    href="tel:+611800753227"
                    className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-car-yellow transition-colors hover:bg-white/95"
                  >
                    <Phone className="h-4 w-4" />
                    <span>Call Us Now: +61 1800753227</span>
                  </a>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  )
}
