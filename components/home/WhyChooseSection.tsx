import Link from "next/link"
import {
  ArrowRight,
  Download,
  FileSearch,
  ShieldCheck,
  Store,
} from "lucide-react"

const BENEFITS = [
  {
    number: "01",
    label: "FOR BUYERS",
    title: "Secure purchases",
    description:
      "Payments are processed through Stripe, and download access is granted only after payment is verified.",
    icon: ShieldCheck,
  },
  {
    number: "02",
    label: "READY WHEN YOU ARE",
    title: "Instant downloads",
    description:
      "Get verified purchases from your buyer dashboard and access your digital files without waiting for shipping.",
    icon: Download,
  },
  {
    number: "03",
    label: "FOR CREATORS",
    title: "Creator-friendly tools",
    description:
      "Manage product listings and keep track of verified sales and earnings from your seller dashboard.",
    icon: Store,
  },
  {
    number: "04",
    label: "BUY WITH CONFIDENCE",
    title: "Transparent product information",
    description:
      "Review previews, file details, pricing, seller profiles, ratings, and customer reviews before you buy.",
    icon: FileSearch,
  },
]

export default function WhyChooseSection() {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#082f35] via-[#0b3b42] to-[#135c66] py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 right-0 h-96 w-96 rounded-full bg-amber-300/[0.12] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-24 h-96 w-96 rounded-full border border-amber-200/10"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-amber-200/25 bg-amber-200/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-amber-200 uppercase">
            A better way to find digital goods
          </span>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Why choose <span className="text-white">Pixel</span>
            <span className="text-amber-500">Mart?</span>
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-200/80 sm:text-base">
            A marketplace built to make discovering, buying, and selling digital
            products feel simple and dependable.
          </p>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon
            return (
              <article
                key={benefit.number}
                className="group relative overflow-hidden rounded-2xl border border-t-2 border-white/70 border-t-amber-300 bg-white p-5 shadow-[0_14px_36px_rgba(0,0,0,0.16)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_rgba(0,0,0,0.24)] sm:p-6"
              >
                <span className="absolute top-5 right-5 text-xs font-black tracking-widest text-[#0b3b42]/15">
                  {benefit.number}
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300 shadow-sm transition group-hover:bg-[#135c66]">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-5 text-[10px] font-extrabold tracking-[0.16em] text-[#a56b00] uppercase">
                  {benefit.label}
                </p>
                <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {benefit.title}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  {benefit.description}
                </p>
              </article>
            )
          })}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200/30 bg-gradient-to-r from-amber-200 via-amber-300 to-[#f7c948] px-5 py-6 text-[#082f35] shadow-[0_16px_42px_rgba(0,0,0,0.18)] sm:flex-row sm:items-center sm:px-8">
          <div>
            <h3 className="text-lg font-extrabold">
              Find the right asset for your next idea.
            </h3>
            <p className="mt-1 text-sm text-[#082f35]/75">
              Explore digital products from independent creators.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0b3b42] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#082f35] focus-visible:ring-2 focus-visible:ring-[#0b3b42] focus-visible:ring-offset-2 focus-visible:ring-offset-amber-300"
          >
            Explore products
            <ArrowRight className="h-4 w-4 text-amber-300" />
          </Link>
        </div>
      </div>
    </section>
  )
}
