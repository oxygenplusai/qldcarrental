import Link from "next/link"
import { AnimatedHeading } from "@/components/animated-heading"
import { AnimatedSection } from "@/components/animated-section"
import { Button } from "@/components/ui/button"

export function ReadyToHitRoadCta() {
  return (
    <AnimatedSection className="relative overflow-hidden bg-[linear-gradient(135deg,#041729_0%,#072540_52%,#0F4C81_100%)] py-16 sm:py-20">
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
        <div className="mx-auto max-w-3xl text-center">
          <AnimatedHeading as="h2" className="mb-4 text-3xl font-black text-white sm:text-4xl">
            Ready to Hit the Road?
          </AnimatedHeading>
          <p className="mb-8 text-lg text-sky-100/80">
            Browse our extensive fleet and find the perfect car for your journey.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button size="lg" className="rounded-xl bg-car-yellow font-bold text-white hover:bg-car-red" asChild>
              <Link href="/car-rentals">View All Cars</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-xl border-white bg-white font-bold text-car-dark hover:bg-white/90 hover:text-car-red"
              asChild
            >
              <Link href="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </div>
    </AnimatedSection>
  )
}
