"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileCheck2,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  UploadCloud,
  Wallet,
} from "lucide-react"

type FlowMode = "buyer" | "seller"

interface StepItem {
  id: string
  number: string
  title: string
  summary: string
  highlight: string
  bullets: string[]
  icon: React.ElementType
  ctaLabel: string
  ctaHref: string
}

const FLOWS: Record<FlowMode, StepItem[]> = {
  buyer: [
    {
      id: "discover",
      number: "01",
      title: "Browse curated assets",
      summary:
        "Filter UI kits, templates, 3D assets, graphics, icons, and fonts by category, price, and ratings.",
      highlight: "Find assets that match your exact stack",
      bullets: [
        "Preview screenshots & file specs before buying",
        "Compare ratings and verified customer reviews",
        "Check creator profiles and published listings",
      ],
      icon: Search,
      ctaLabel: "Explore products",
      ctaHref: "/products",
    },
    {
      id: "checkout",
      number: "02",
      title: "Verify & pay securely",
      summary:
        "Complete checkout safely through Stripe—download access unlocks only after payment verification.",
      highlight: "Protected checkout, zero guesswork",
      bullets: [
        "Transparent pricing with instant discount math",
        "Encrypted Stripe payment processing",
        "Automatic order receipt in your buyer dashboard",
      ],
      icon: ShieldCheck,
      ctaLabel: "View buyer dashboard",
      ctaHref: "/dashboard/buyer",
    },
    {
      id: "download",
      number: "03",
      title: "Download anytime",
      summary:
        "Access your purchased digital files immediately and re-download whenever you need them.",
      highlight: "Instant delivery, no shipping wait",
      bullets: [
        "One-click downloads from your dashboard",
        "Leave reviews to help other creators",
        "All purchases organized in one place",
      ],
      icon: Download,
      ctaLabel: "Start exploring",
      ctaHref: "/products",
    },
  ],
  seller: [
    {
      id: "apply",
      number: "01",
      title: "Submit creator application",
      summary:
        "Apply from the Become a Seller page with your store name, categories, and portfolio link.",
      highlight: "Quick review for quality assurance",
      bullets: [
        "Track Pending, Approved, or Rejected status live",
        "Admin reviews every storefront manually",
        "Role upgrades automatically once approved",
      ],
      icon: FileCheck2,
      ctaLabel: "Become a seller",
      ctaHref: "/become-seller",
    },
    {
      id: "publish",
      number: "02",
      title: "List your digital products",
      summary:
        "Upload previews, set regular or discount pricing, add tags, and publish to the marketplace.",
      highlight: "Your storefront, your terms",
      bullets: [
        "Showcase clean thumbnails & preview galleries",
        "Public creator profile with approved listings",
        "Edit permitted profile & store info anytime",
      ],
      icon: UploadCloud,
      ctaLabel: "Go to seller dashboard",
      ctaHref: "/dashboard/seller",
    },
    {
      id: "earn",
      number: "03",
      title: "Track sales & grow",
      summary:
        "Monitor verified orders, customer feedback, and earnings right from your seller workspace.",
      highlight: "Built for independent creators",
      bullets: [
        "Real-time view of approved product performance",
        "Build credibility with verified buyer reviews",
        "Focus on creating while PixelMart handles delivery",
      ],
      icon: Wallet,
      ctaLabel: "Open creator studio",
      ctaHref: "/dashboard/seller",
    },
  ],
}

export default function HowItWorksSection() {
  const [mode, setMode] = useState<FlowMode>("buyer")
  const [activeIndex, setActiveIndex] = useState(0)

  const steps = FLOWS[mode]
  const current = steps[activeIndex] || steps[0]
  const CurrentIcon = current.icon

  const switchMode = (next: FlowMode) => {
    setMode(next)
    setActiveIndex(0)
  }

  return (
    <section className="border-t border-slate-200/70 bg-[#f7f7f2] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Header + Mode Toggle */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-[#0b3b42] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
              Interactive Walkthrough
            </span>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              How it <span className="text-[#f59e0b]">works</span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Switch between buying and selling to see how PixelMart fits your
              workflow.
            </p>
          </div>

          {/* Pill Toggle */}
          <div className="inline-flex w-fit rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => switchMode("buyer")}
              className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "buyer"
                  ? "bg-[#0b3b42] text-white"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              For Buyers
            </button>
            <button
              type="button"
              onClick={() => switchMode("seller")}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "seller"
                  ? "bg-[#0b3b42] text-white"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              For Creators
            </button>
          </div>
        </div>

        {/* Split Interactive Timeline */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Vertical Timeline (no white card boxes) */}
          <div className="lg:col-span-6">
            <div className="relative space-y-2 border-l-2 border-slate-200 pl-6">
              {steps.map((step, index) => {
                const isActive = index === activeIndex
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className={`group relative block w-full rounded-2xl p-5 text-left transition ${
                      isActive ? "bg-white shadow-sm" : "hover:bg-white/60"
                    }`}
                  >
                    {/* Timeline Node Dot */}
                    <span
                      className={`absolute top-7 -left-[33px] flex h-4 w-4 items-center justify-center rounded-full border-2 transition ${
                        isActive
                          ? "border-[#0b3b42] bg-[#f59e0b]"
                          : "border-slate-300 bg-[#f7f7f2] group-hover:border-[#0b3b42]"
                      }`}
                    />

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-black tracking-widest ${
                          isActive ? "text-[#f59e0b]" : "text-slate-400"
                        }`}
                      >
                        STEP {step.number}
                      </span>
                    </div>

                    <h3
                      className={`mt-1 text-lg font-black transition ${
                        isActive ? "text-slate-950" : "text-slate-700"
                      }`}
                    >
                      {step.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-slate-600">
                      {step.summary}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Live Detail Preview Panel */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl bg-[#0b3b42] p-7 text-white shadow-lg sm:p-9">
              {/* Subtle Watermark Number */}
              <span className="pointer-events-none absolute -top-6 -right-2 text-[120px] leading-none font-black text-white/5 select-none">
                {current.number}
              </span>

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/30">
                  <CurrentIcon className="h-6 w-6" />
                </div>

                <p className="mt-5 text-xs font-bold tracking-widest text-amber-300 uppercase">
                  {mode === "buyer" ? "Buyer Journey" : "Creator Journey"} •
                  Step {current.number}
                </p>

                <h3 className="mt-2 text-2xl font-black tracking-tight text-white">
                  {current.highlight}
                </h3>

                <ul className="mt-6 space-y-3">
                  {current.bullets.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-slate-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <Link
                    href={current.ctaHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 transition hover:bg-amber-300 sm:text-sm"
                  >
                    <span>{current.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
