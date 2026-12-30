"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Globe, Mail, MapPin } from "lucide-react"

type FooterSlide = "overview" | "directory"
type FooterLink = { label: string; href: string; external?: boolean }
type FooterColumn = { title: string; links: FooterLink[] }

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Explore Products", href: "/products" },
  { label: "AI Assistant", href: "/assistant", badge: "AI" },
  { label: "Become a Seller", href: "/become-seller" },
  { label: "Dashboard", href: "/dashboard" },
]

const indexColumns: FooterColumn[] = [
  {
    title: "Marketplace",
    links: [
      { label: "All Products", href: "/products" },
      { label: "AI Assistant", href: "/assistant" },
      { label: "Become a Seller", href: "/become-seller" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Categories",
    links: [
      { label: "UI Kits", href: "/products?category=UI+Kits", external: true },
      {
        label: "Templates",
        href: "/products?category=Templates",
        external: true,
      },
      {
        label: "3D Assets",
        href: "/products?category=3D+Assets",
        external: true,
      },
      {
        label: "Graphics",
        href: "/products?category=Graphics",
        external: true,
      },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Licenses", href: "/licenses" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Profile", href: "/profile" },
      { label: "Purchases", href: "/dashboard/buyer/purchases" },
      { label: "Creator Guidelines", href: "/become-seller" },
    ],
  },
]

const OVERVIEW_DURATION_MS = 3000
const DIRECTORY_DURATION_MS = 3000

export default function Footer() {
  const [slide, setSlide] = useState<FooterSlide>("overview")
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return

    const delay =
      slide === "overview" ? OVERVIEW_DURATION_MS : DIRECTORY_DURATION_MS

    const timer = window.setTimeout(() => {
      setSlide((prev) => (prev === "overview" ? "directory" : "overview"))
    }, delay)

    return () => window.clearTimeout(timer)
  }, [slide, paused])

  const isOverview = slide === "overview"

  return (
    <footer
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full overflow-hidden border-t border-white/10 bg-[#0b3b42] text-white"
    >
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <div className="relative grid min-h-[300px] items-center">
          {/* View 1: Core Requirements */}
          <div
            aria-hidden={!isOverview}
            className={`col-start-1 row-start-1 grid grid-cols-1 gap-10 transition-[opacity,transform] duration-700 ease-in-out motion-reduce:transition-none md:grid-cols-12 ${
              isOverview
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none -translate-y-2 opacity-0"
            }`}
          >
            {/* Logo + Short Description */}
            <div className="md:col-span-5">
              <Link
                href="/"
                className="inline-flex items-center text-2xl font-black tracking-tight text-white"
              >
                Pixel<span className="text-[#f59e0b]">Mart</span>
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/75">
                Curated digital assets, UI kits, templates, and AI-assisted
                discovery built for independent creators and modern teams.
              </p>
            </div>

            {/* Quick Navigation Links */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-bold tracking-widest text-amber-300 uppercase">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5">
                {quickLinks.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-sm text-white/85 transition hover:text-amber-300"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Information & Social Links */}
            <div className="md:col-span-4">
              <h3 className="text-xs font-bold tracking-widest text-amber-300 uppercase">
                Contact & Social
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/85">
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-amber-300" />
                  <a
                    href="mailto:support@pixelmart.io"
                    className="transition hover:text-amber-300"
                  >
                    support@pixelmart.io
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amber-300" />
                  <span>Chattogram, Bangladesh</span>
                </li>
              </ul>

              <div className="mt-4 flex items-center gap-2.5">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition hover:border-amber-300/50 hover:text-amber-300"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                </a>
                <Link
                  href="/products"
                  aria-label="Marketplace"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition hover:border-amber-300/50 hover:text-amber-300"
                >
                  <Globe className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* View 2: 4-Column Directory + Watermark */}
          <div
            aria-hidden={isOverview}
            className={`col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-in-out motion-reduce:transition-none ${
              !isOverview
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none translate-y-2 opacity-0"
            }`}
          >
            <div className="grid grid-cols-2 gap-8 pb-4 sm:grid-cols-4">
              {indexColumns.map((col) => (
                <div key={col.title}>
                  <h4 className="text-xs font-semibold tracking-wider text-amber-300/80 uppercase">
                    {col.title}
                  </h4>
                  <ul className="mt-3 space-y-2">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="inline-flex items-center gap-1 text-sm text-white/85 transition hover:text-amber-300"
                        >
                          <span>{link.label}</span>
                          {link.external && (
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="relative -mb-4 overflow-hidden pt-3 select-none sm:-mb-7">
              <p className="text-center text-[clamp(4.5rem,16vw,13.5rem)] leading-[0.82] font-black tracking-tight text-white/[0.07]">
                Pixel<span className="text-[#f59e0b]/25">Mart</span>
              </p>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0b3b42] to-transparent" />
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/70 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} PixelMart. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="transition hover:text-amber-300">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-amber-300">
              Terms & Conditions
            </Link>
            <Link href="/licenses" className="transition hover:text-amber-300">
              Licenses
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
