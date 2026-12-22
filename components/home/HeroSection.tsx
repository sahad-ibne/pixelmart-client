"use client"

import React, { useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import {
  ArrowRight,
  Layers,
  Code2,
  Box,
  Palette,
  Sparkles,
  Type,
  CheckCircle2,
  ExternalLink,
} from "lucide-react"
// import ProductSearch from "@/components/shared/ProductSearch"

type AssetTabId =
  "ui-kits" | "templates" | "3d" | "graphics" | "icons" | "fonts"

interface AssetTab {
  id: AssetTabId
  label: string
  badge: string
  title: string
  points: string[]
  ctaHref: string
  icon: React.ElementType
  previewTitle: string
  previewSubtitle: string
  previewTag: string
  previewStats: { label: string; value: string }[]
  cardGradient: string
}

const ASSET_TABS: AssetTab[] = [
  {
    id: "ui-kits",
    label: "UI Kits",
    badge: "UI KITS",
    title: "Build polished interfaces in hours",
    points: [
      "Auto-layout Figma, Sketch & Framer components",
      "Light & dark mode variants included out of the box",
      "Ready-to-use design tokens and responsive grids",
    ],
    ctaHref: "/products?q=UI+Kit",
    icon: Layers,
    previewTitle: "SaaS Dashboard UI System",
    previewSubtitle: "140+ Screens • Figma Variables • Auto Layout",
    previewTag: "Figma",
    previewStats: [
      { label: "Assets", value: "420+" },
      { label: "Formats", value: "FIG / XD" },
    ],
    cardGradient: "from-[#0b3b42] to-[#135c66]",
  },
  {
    id: "templates",
    label: "Templates",
    badge: "TEMPLATES",
    title: "Launch full-stack products faster",
    points: [
      "Clean Next.js, React, and Tailwind CSS codebases",
      "Production-ready authentication and API structures",
      "Well-documented folders built for quick customization",
    ],
    ctaHref: "/products?q=Template",
    icon: Code2,
    previewTitle: "Next.js Marketplace Starter",
    previewSubtitle: "TypeScript • Tailwind v4 • Responsive",
    previewTag: "Next.js",
    previewStats: [
      { label: "Templates", value: "310+" },
      { label: "Stack", value: "React / TS" },
    ],
    cardGradient: "from-slate-900 to-slate-700",
  },
  {
    id: "3d",
    label: "3D Assets",
    badge: "3D ASSETS",
    title: "Add depth with studio-grade 3D packs",
    points: [
      "High-resolution transparent PNG renders & Blender files",
      "Editable materials, lighting, and camera angles",
      "Optimized for landing pages, pitch decks, and apps",
    ],
    ctaHref: "/products?q=3D",
    icon: Box,
    previewTitle: "Abstract Glass 3D Bundle",
    previewSubtitle: "80 Objects • Blender • 4K PNG",
    previewTag: "Blender",
    previewStats: [
      { label: "Objects", value: "190+" },
      { label: "Quality", value: "4K Render" },
    ],
    cardGradient: "from-[#0c4a6e] to-[#0284c7]",
  },
  {
    id: "graphics",
    label: "Graphics",
    badge: "GRAPHICS",
    title: "Stand out with cohesive brand visuals",
    points: [
      "Editable PSD, AI, and vector illustration packs",
      "Social media kits, mockups, and presentation decks",
      "Commercial license included for client projects",
    ],
    ctaHref: "/products?q=Graphics",
    icon: Palette,
    previewTitle: "Creator Brand Identity Kit",
    previewSubtitle: "Mockups • Vector Shapes • PSD",
    previewTag: "Illustrator",
    previewStats: [
      { label: "Packs", value: "280+" },
      { label: "License", value: "Commercial" },
    ],
    cardGradient: "from-[#3b2f4a] to-[#6d28d9]",
  },
  {
    id: "icons",
    label: "Icons",
    badge: "ICONS",
    title: "Crisp vector icons for every screen",
    points: [
      "Pixel-perfect 24px grid in outline, solid & duotone",
      "Copy-paste SVG and React component formats",
      "Consistent stroke weights across every category",
    ],
    ctaHref: "/products?q=Icons",
    icon: Sparkles,
    previewTitle: "Essential Line Icon Pack",
    previewSubtitle: "1,500+ Icons • SVG • React",
    previewTag: "SVG",
    previewStats: [
      { label: "Icons", value: "12k+" },
      { label: "Styles", value: "3 Weights" },
    ],
    cardGradient: "from-[#14532d] to-[#059669]",
  },
  {
    id: "fonts",
    label: "Fonts",
    badge: "FONTS",
    title: "Distinctive typography for bold brands",
    points: [
      "Variable fonts with multiple weights and italics",
      "Webfont (WOFF2) and desktop (OTF/TTF) files included",
      "Tested for high readability on mobile and web",
    ],
    ctaHref: "/products?q=Fonts",
    icon: Type,
    previewTitle: "Geometric Sans Family",
    previewSubtitle: "9 Weights • OTF / WOFF2 • Variable",
    previewTag: "Typeface",
    previewStats: [
      { label: "Families", value: "140+" },
      { label: "Web Ready", value: "WOFF2" },
    ],
    cardGradient: "from-[#7c2d12] to-[#d97706]",
  },
]

const FLOATING_BADGES = [
  { icon: Layers, className: "-top-4 -left-3 sm:-top-5 sm:-left-8 -rotate-6" },
  { icon: Code2, className: "-top-5 right-6 sm:-top-6 sm:right-12 rotate-6" },
  {
    icon: Box,
    className: "bottom-2 -left-4 sm:bottom-3 sm:-left-10 -rotate-12",
  },
  {
    icon: Palette,
    className: "-bottom-3 right-2 sm:-bottom-4 sm:-right-8 rotate-12",
  },
]

export default function HeroSection() {
  const [activeId, setActiveId] = useState<AssetTabId>("ui-kits")
  const activeTab =
    ASSET_TABS.find((tab) => tab.id === activeId) || ASSET_TABS[0]
  const ActiveIcon = activeTab.icon

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#FFD452] via-[#FFDD73] to-[#FFE8A3] pt-14 sm:pt-20">
      {/* Subtle Concentric Radial Arcs (Matching Reference) */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[650px] w-[650px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-white/10" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[980px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[1300px] w-[1300px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Headline with Floating Asset Icons */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="relative inline-block">
            {FLOATING_BADGES.map((badge, index) => {
              const Icon = badge.icon
              return (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + index * 0.08, duration: 0.35 }}
                  className={`pointer-events-none absolute hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-900/10 bg-white/95 text-[#0b3b42] shadow-md sm:flex ${badge.className}`}
                >
                  <Icon className="h-5 w-5" />
                </motion.span>
              )
            })}

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-5xl leading-[1.06] font-extrabold tracking-tight text-slate-950 sm:text-6xl lg:text-7xl"
            >
              Digital assets
              <br />
              that do it all
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="mx-auto mt-4 max-w-xl text-sm font-medium text-slate-800/90 sm:text-base"
          >
            Discover and buy UI kits, templates, 3D packs, and design resources
            from independent creators.
          </motion.p>

          {/* Reusable Search Component */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.16 }}
            className="mx-auto mt-7 max-w-xl"
          >
            {/* <ProductSearch
              placeholder="Search by product, creator, Figma, React, or asset type..."
              buttonText="Search"
              className="border-slate-900/10 shadow-[0_14px_35px_rgba(15,23,42,0.14)]"
            /> */}
          </motion.div>

          {/* Dark Pill CTA (Matching Reference) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.22 }}
            className="mt-5 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-[#0b3b42]"
            >
              <span>Explore Products</span>
              <ArrowRight className="h-4 w-4 text-amber-300" />
            </Link>
            <Link
              href="/become-seller"
              className="inline-flex items-center rounded-xl bg-white/70 px-5 py-3 text-sm font-semibold text-slate-900 backdrop-blur-sm transition hover:bg-white"
            >
              Become a Seller
            </Link>
          </motion.div>
        </div>

        {/* Category Tabs Bar (Matching Reference Bottom Strip) */}
        <div className="mt-12 overflow-x-auto sm:mt-14">
          <div className="mx-auto flex w-max min-w-full items-center justify-center gap-2 border-b border-slate-900/10 px-2 sm:gap-8">
            {ASSET_TABS.map((tab) => {
              const isActive = tab.id === activeId
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveId(tab.id)}
                  className={`relative px-3 py-3 text-sm font-semibold whitespace-nowrap transition ${
                    isActive
                      ? "text-slate-950"
                      : "text-slate-800/70 hover:text-slate-950"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <motion.span
                      layoutId="hero-tab-underline"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute right-0 bottom-0 left-0 h-[3px] rounded-full bg-[#0b3b42]"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Bottom Tabbed Preview Card */}
        <div className="mt-0 rounded-t-3xl border border-b-0 border-white/80 bg-[#FFFDF7] p-6 shadow-[0_-12px_45px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
            >
              {/* Left Feature Description */}
              <div className="space-y-4 lg:col-span-5">
                <span className="inline-block rounded-full bg-[#0b3b42]/10 px-3 py-1 text-[11px] font-bold tracking-wider text-[#0b3b42] uppercase">
                  {activeTab.badge}
                </span>

                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {activeTab.title}
                </h2>

                <ul className="space-y-3 pt-1">
                  {activeTab.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-slate-600"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b42]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  <Link
                    href={activeTab.ctaHref}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b3b42] hover:underline"
                  >
                    <span>Browse {activeTab.label}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Visual Asset Preview */}
              <div className="lg:col-span-7">
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-12 sm:p-5">
                  {/* Mock Asset Card */}
                  <div
                    className={`flex flex-col justify-between rounded-xl bg-gradient-to-br ${activeTab.cardGradient} p-5 text-white sm:col-span-7`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                        <ActiveIcon className="h-5 w-5 text-amber-300" />
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                        {activeTab.previewTag}
                      </span>
                    </div>

                    <div className="mt-10 space-y-1">
                      <h3 className="text-lg font-bold">
                        {activeTab.previewTitle}
                      </h3>
                      <p className="text-xs text-white/80">
                        {activeTab.previewSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Companion Asset Details Panel */}
                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:col-span-5">
                    <div className="space-y-3">
                      <div className="h-2.5 w-2/3 rounded-full bg-slate-200" />
                      <div className="h-2 w-full rounded-full bg-slate-200/70" />
                      <div className="h-2 w-4/5 rounded-full bg-slate-200/70" />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {activeTab.previewStats.map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-lg border border-slate-200/80 bg-white p-2.5"
                        >
                          <p className="text-[10px] font-medium text-slate-400 uppercase">
                            {stat.label}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
