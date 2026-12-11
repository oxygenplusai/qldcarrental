"use client"

import Link from "next/link"
import {
  ArrowRight,
  ChevronDown,
  Search,
  X,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { FAQ_CATEGORIES, FAQ_TOTAL, type FAQCategory } from "@/lib/faq"
import { WhatsAppIcon } from "@/components/whatsapp-icon"
import { FAQCategoryIcon } from "@/components/faq-category-icon"

function normalizeSearch(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
}

export function FAQPageClient() {
  const [query, setQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState(FAQ_CATEGORIES[0]?.id)
  const [openQuestions, setOpenQuestions] = useState<Set<string>>(new Set())

  const normalizedQuery = normalizeSearch(query)
  const searchTerms = normalizedQuery ? normalizedQuery.split(" ").filter((term) => term.length > 1) : []

  const filteredCategories = useMemo(
    () =>
      FAQ_CATEGORIES.map((category) => ({
        ...category,
        questions: category.questions.filter((question) => {
          if (!normalizedQuery) return true
          const searchable = normalizeSearch(`${question.question} ${question.answerHtml.replace(/<[^>]*>/g, " ")}`)
          return searchTerms.every((term) => searchable.includes(term))
        }),
      })).filter((category) => category.questions.length > 0),
    [normalizedQuery, searchTerms]
  )

  const resultCount = filteredCategories.reduce(
    (count, category) => count + category.questions.length,
    0
  )

  useEffect(() => {
    function handleHash() {
      const hash = window.location.hash.slice(1)
      if (!hash) return

      setQuery("")

      const questionCategory = FAQ_CATEGORIES.find((category) =>
        category.questions.some((question) => question.id === hash)
      )
      if (questionCategory) {
        setActiveCategory(questionCategory.id)
        setOpenQuestions(new Set([hash]))
        window.setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" })
        }, 150)
        return
      }

      const category = FAQ_CATEGORIES.find((item) => item.id === hash)
      if (category) {
        setActiveCategory(category.id)
        window.setTimeout(() => {
          document.getElementById(category.id)?.scrollIntoView({ behavior: "smooth", block: "start" })
        }, 150)
      }
    }

    handleHash()
    window.addEventListener("hashchange", handleHash)
    return () => window.removeEventListener("hashchange", handleHash)
  }, [])

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-faq-category]"))
    if (!("IntersectionObserver" in window) || sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveCategory(visible.target.id)
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0.05, 0.25, 0.5] }
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [normalizedQuery])

  useEffect(() => {
    const rail = document.querySelector<HTMLElement>('[aria-label="Mobile FAQ categories"]')
    if (!rail) return

    const activeLink = Array.from(
      rail.querySelectorAll<HTMLAnchorElement>("[data-faq-mobile-category]")
    ).find((link) => link.dataset.faqMobileCategory === activeCategory)

    if (activeLink) {
      rail.scrollTo({
        left: activeLink.offsetLeft - (rail.clientWidth - activeLink.clientWidth) / 2,
        behavior: "smooth",
      })
    }
  }, [activeCategory])

  function clearSearch() {
    setQuery("")
  }

  function choosePopularTopic(topic: string) {
    setQuery(topic)
    document.getElementById("faq-results")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  function openCategory(category: FAQCategory) {
    setQuery("")
    setActiveCategory(category.id)
    window.setTimeout(() => {
      document.getElementById(category.id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    }, 0)
  }

  function toggleQuestion(questionId: string) {
    setOpenQuestions((current) => {
      const next = new Set(current)
      if (next.has(questionId)) {
        next.delete(questionId)
        if (window.location.hash === `#${questionId}`) {
          window.history.replaceState(null, "", window.location.pathname)
        }
      } else {
        next.add(questionId)
        window.history.replaceState(null, "", `#${questionId}`)
      }
      return next
    })
  }

  function expandAllVisible() {
    const visibleQuestions = filteredCategories.flatMap((category) => category.questions)
    if (visibleQuestions.length === 0) return
    setOpenQuestions(new Set(visibleQuestions.map((question) => question.id)))
  }

  function collapseAllVisible() {
    setOpenQuestions(new Set())
  }

  return (
    <>
      <section className="relative overflow-hidden bg-car-dark py-10 text-white sm:py-16 lg:py-20">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#041729_0%,#072540_55%,#0a365c_100%)]" />
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "linear-gradient(180deg,#000,transparent 85%)",
          }}
        />
        <div className="container relative z-10 mx-auto px-4">
          <nav aria-label="Breadcrumb" className="flex justify-center text-sm text-white/65">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-white">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-white/85">FAQs</li>
            </ol>
          </nav>

          <div className="mx-auto mt-7 max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white/85">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              Help centre · 24/7 support
            </p>
            <h1 className="mt-[18px] text-[40px] font-black uppercase leading-[0.95] tracking-[-0.025em] text-white sm:text-[52px] lg:text-[64px]">
              Car Hire FAQs
            </h1>
            <p className="mx-auto mt-[18px] max-w-3xl text-base leading-7 text-white/85 sm:text-lg">
              Everything you need to know about renting a car, scooter or prestige car with Queensland Car Rental on the Gold Coast and in Brisbane.
              {" "}Can’t find your answer? Call{" "}
              <a href="tel:+611800753227" className="font-bold text-white underline underline-offset-4">1800 753 227</a>{" "}
              or message us on{" "}
              <a
                href="https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-white underline underline-offset-4"
              >
                WhatsApp
              </a>, 24/7.
            </p>

            <div className="mx-auto mt-7 max-w-3xl" role="search">
              <div className="flex items-center rounded-2xl border border-white/10 bg-white p-1.5 pl-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,.55)]">
                <Search className="h-5 w-5 shrink-0 text-car-yellow" aria-hidden="true" />
                <label htmlFor="faq-search" className="sr-only">Search the FAQs</label>
                <input
                  id="faq-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search e.g. bond, tolls, airport, under 25..."
                  className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-base text-gray-900 outline-none placeholder:text-gray-400"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="mr-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => document.getElementById("faq-results")?.scrollIntoView({ behavior: "smooth" })}
                  className="hidden h-12 rounded-xl bg-car-yellow px-5 text-sm font-bold text-white hover:bg-car-red sm:inline-flex sm:items-center"
                >
                  Search
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2" aria-label="Popular topics">
              {[
                ["bond", "Bond refund"],
                ["excess", "Insurance excess"],
                ["toll", "Tolls"],
                ["airport", "Airport pickup"],
                ["cancel", "Cancellation"],
                ["under 25", "Under 25"],
                ["rent to own", "Rent to own"],
                ["deliver", "Hotel delivery"],
              ].map(([topic, label]) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => choosePopularTopic(topic)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    normalizeSearch(query) === topic
                      ? "border-white bg-white text-car-yellow"
                      : "border-white/20 bg-white/10 text-white hover:border-white/40"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-[28px] font-black uppercase tracking-[-0.025em] text-gray-950 sm:text-[36px]">
              Browse by Topic
            </h2>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              {FAQ_TOTAL} answers across {FAQ_CATEGORIES.length} topics. Choose a topic to jump straight there.
            </p>
          </div>

          <nav aria-label="FAQ categories" className="mt-7 grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {FAQ_CATEGORIES.map((category) => (
                <Link
                  key={category.id}
                  href={`#${category.id}`}
                  onClick={() => openCategory(category)}
                  className="group flex min-h-[96px] items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 text-gray-950 shadow-sm transition hover:-translate-y-0.5 hover:border-car-yellow/35 hover:shadow-lg sm:min-h-[78px] sm:p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-car-yellow/10 text-car-yellow transition group-hover:bg-car-yellow group-hover:text-white sm:h-[46px] sm:w-[46px]">
                    <FAQCategoryIcon code={category.code} className="h-[22px] w-[22px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-tight sm:text-base">{category.title}</span>
                    <span className="mt-1 block text-xs text-gray-500">{category.questions.length} questions</span>
                  </span>
                  <ArrowRight className="ml-auto hidden h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-1 group-hover:text-car-yellow sm:block" />
                </Link>
              ))}
          </nav>
        </div>
      </section>

      <section id="faq-results" className="scroll-mt-20 border-t border-gray-100 py-6 sm:py-8 lg:py-6">
        <div className="container mx-auto px-4">
          <div className="layout grid gap-8 lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-12">
            <aside className="hidden lg:block" aria-label="FAQ topics">
              <div className="sticky top-[100px] max-h-[calc(100vh-140px)] overflow-y-auto rounded-2xl border border-gray-200 bg-gray-50 p-4">
                <p className="mx-2 mb-2 mt-1 text-xs font-bold uppercase tracking-[0.1em] text-gray-500">Topics</p>
                {FAQ_CATEGORIES.map((category) => (
                  <Link
                    key={category.id}
                    href={`#${category.id}`}
                    onClick={() => openCategory(category)}
                    className={`mb-0 flex min-h-[36px] items-center gap-2.5 px-2.5 text-[14px] font-medium ${
                      activeCategory === category.id
                        ? "rounded-[10px] bg-car-yellow text-white"
                        : "rounded-[10px] text-gray-700 hover:bg-white hover:text-car-yellow"
                    }`}
                  >
                    <FAQCategoryIcon
                      code={category.code}
                      className={`h-4 w-4 shrink-0 ${activeCategory === category.id ? "text-white" : "text-gray-700"}`}
                    />
                    <span className="flex-1 leading-[1.25]">{category.title}</span>
                    <span className={`flex h-[22px] min-w-[28px] items-center justify-center rounded-full border px-2 text-[12px] ${activeCategory === category.id ? "border-transparent bg-white/15 text-white" : "border-gray-200 bg-white text-gray-500"}`}>
                      {category.questions.length}
                    </span>
                  </Link>
                ))}
              </div>
            </aside>

            <div className="min-w-0">
              <nav
                aria-label="Mobile FAQ categories"
                className="sticky top-16 z-40 -mx-4 mb-5 flex gap-2 overflow-x-auto border-b border-gray-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm scrollbar-hide sm:top-20 lg:hidden"
              >
                {FAQ_CATEGORIES.map((category) => (
                  <Link
                    key={category.id}
                    data-faq-mobile-category={category.id}
                    href={`#${category.id}`}
                    onClick={() => openCategory(category)}
                    className={`shrink-0 rounded-full border px-3 py-2 text-xs font-bold ${
                      activeCategory === category.id
                        ? "border-car-yellow bg-car-yellow text-white"
                        : "border-gray-200 bg-white text-gray-700"
                    }`}
                  >
                    {
                      ({
                        "Booking and requirements": "Booking",
                        "Prices and payment": "Prices",
                        "Bond and deposit": "Bond",
                        "Insurance and excess": "Insurance",
                        "Tolls, fines and fees": "Tolls & fees",
                        "Delivery, pickup and returns": "Delivery",
                        "Airports": "Airports",
                        "Monthly and long-term hire": "Monthly hire",
                        "No-deposit hire": "No deposit",
                        "Rent to own": "Rent to own",
                        "Young drivers": "Young drivers",
                        "International visitors and licences": "Overseas visitors",
                        "Driving in Queensland": "Driving in QLD",
                        "Vehicles": "Vehicles",
                        "Breakdowns, accidents and support": "Support",
                        "Brisbane and other areas": "Brisbane & more",
                      } as Record<string, string>)[category.title] ?? category.title
                    }
                  </Link>
                ))}
              </nav>

              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-gray-500" aria-live="polite">
                  {normalizedQuery ? (
                    <><strong className="text-gray-900">{resultCount}</strong> result{resultCount === 1 ? "" : "s"} for “{query.trim()}”</>
                  ) : (
                    <>Showing all <strong className="text-gray-900">{FAQ_TOTAL}</strong> questions</>
                  )}
                </p>
                {!normalizedQuery ? (
                  <div className="flex gap-2">
                    <button type="button" onClick={expandAllVisible} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-car-yellow hover:text-car-yellow">
                      Expand all
                    </button>
                    <button type="button" onClick={collapseAllVisible} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-car-yellow hover:text-car-yellow">
                      Collapse all
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={clearSearch} className="text-sm font-bold text-car-yellow hover:text-car-red">
                    Clear search
                  </button>
                )}
              </div>

              {filteredCategories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-5 py-12 text-center">
                  <h3 className="text-xl font-black uppercase text-gray-950">No matching questions</h3>
                  <p className="mt-2 text-sm text-gray-500">Try a different word or ask our team directly.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <a href="tel:+611800753227" className="inline-flex h-11 items-center rounded-xl bg-car-yellow px-5 text-sm font-bold text-white">Call 1800 753 227</a>
                    <a
                      href="https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-green-600 px-5 text-sm font-bold text-white"
                    >
                      <WhatsAppIcon className="h-5 w-5" /> WhatsApp us
                    </a>
                  </div>
                </div>
              ) : (
                filteredCategories.map((category) => (
                  <section
                    key={category.id}
                    id={category.id}
                    data-faq-category
                    className="scroll-mt-[132px] pb-10 sm:scroll-mt-[148px] lg:scroll-mt-24"
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-car-yellow text-white">
                        <FAQCategoryIcon code={category.code} className="h-[22px] w-[22px]" />
                      </span>
                      <div>
                        <h2 className="text-xl font-black uppercase text-gray-950 sm:text-2xl">{category.title}</h2>
                        <p className="mt-1 text-sm text-gray-500">{category.description}</p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {category.questions.map((question) => {
                        const isOpen = openQuestions.has(question.id)
                        return (
                          <div
                            key={question.id}
                            id={question.id}
                            className={`scroll-mt-[132px] rounded-2xl border bg-white transition sm:scroll-mt-[148px] lg:scroll-mt-24 ${
                              isOpen ? "border-car-yellow/40 shadow-lg" : "border-gray-200 hover:border-car-yellow/25"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleQuestion(question.id)}
                              aria-expanded={isOpen}
                              aria-controls={`${question.id}-answer`}
                              className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5"
                            >
                              <h3 className={`flex-1 text-base font-bold leading-snug ${isOpen ? "text-car-yellow" : "text-gray-950"}`}>
                                {question.question}
                              </h3>
                              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isOpen ? "bg-car-yellow text-white" : "bg-gray-100 text-gray-600"}`}>
                                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                              </span>
                            </button>
                            {isOpen ? (
                              <div id={`${question.id}-answer`} className="px-4 pb-5 sm:px-5">
                                <p
                                  className="border-t border-gray-100 pt-4 text-[15.5px] leading-[1.65] text-gray-600 [&_a]:font-semibold [&_a]:text-car-yellow [&_a]:underline [&_a]:underline-offset-2 [&_strong]:text-gray-900"
                                  dangerouslySetInnerHTML={{ __html: question.answerHtml }}
                                />
                              </div>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>

                    {category.related.length > 0 && !normalizedQuery ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-gray-500">Related:</span>
                        {category.related.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            className="rounded-full border border-car-yellow/15 bg-car-yellow/5 px-3 py-1.5 font-bold text-car-yellow hover:bg-car-yellow hover:text-white"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </section>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
