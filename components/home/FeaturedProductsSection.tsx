"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Flame, ShoppingBag, Sparkles, Star, X } from "lucide-react"
import Image from "next/image"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface Product {
  _id: string
  title: string
  category: string
  shortDescription?: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number
  creatorName: string
  averageRating?: number
  ratingCount?: number
  salesCount?: number
  fileType?: string
  status?: "Pending" | "Approved" | "Rejected"
}

function resolveAssetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function TrendingProductCard({
  product,
  rank,
  isDuplicate,
}: {
  product: Product
  rank: number
  isDuplicate: boolean
}) {
  const [imgError, setImgError] = useState(false)
  const [overlayOpen, setOverlayOpen] = useState(false)

  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice

  const displayPrice = hasDiscount
    ? product.discountPrice
    : product.regularPrice

  return (
    <article
      aria-hidden={isDuplicate}
      className="group relative h-[360px] w-[270px] shrink-0 overflow-hidden rounded-3xl bg-[#0b3b42] shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:h-[400px] sm:w-[300px]"
    >
      {product.thumbnail && !imgError ? (
        <Image
          fill
          sizes="(max-width: 640px) 270px, 300px"
          src={resolveAssetUrl(product.thumbnail)}
          alt={product.title}
          onError={() => setImgError(true)}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b3b42] to-[#14545c] text-[#f7f7f2]">
          <Sparkles className="h-8 w-8" />
          <span className="px-4 text-center text-sm font-semibold">
            {product.category}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#0b3b42]/70" />

      <div className="pointer-events-none absolute inset-x-3 top-3 z-40 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 rounded-full bg-[#0b3b42] px-2 py-1 text-[10px] font-black text-amber-300 shadow-sm">
            #{String(rank).padStart(2, "0")}
          </span>
          <span className="max-w-32 truncate rounded-full bg-[#f7f7f2]/95 px-2.5 py-1 text-[11px] font-bold text-[#0b3b42] shadow-sm">
            {product.category}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-amber-300 px-2.5 py-1 text-xs font-extrabold text-[#0b3b42] shadow-sm">
          ${Number(displayPrice).toFixed(2)}
        </span>
      </div>

      {!overlayOpen && (
        <button
          type="button"
          onClick={() => setOverlayOpen(true)}
          aria-label={`Show details for ${product.title}`}
          tabIndex={isDuplicate ? -1 : undefined}
          className="absolute inset-0 z-10 md:hidden"
        />
      )}

      <div
        className={`absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-t from-[#0b3b42]/95 via-[#0b3b42]/80 to-[#0b3b42]/10 p-5 text-[#f7f7f2] transition-opacity duration-300 ${
          overlayOpen ? "opacity-100" : "pointer-events-none opacity-0"
        } focus-within:pointer-events-auto focus-within:opacity-100 md:pointer-events-none md:opacity-0 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100 md:group-hover:pointer-events-auto md:group-hover:opacity-100`}
      >
        <h3 className="mb-1 line-clamp-2 text-xl leading-tight font-black">
          {product.title}
        </h3>
        <p className="mb-3 truncate text-sm font-medium text-[#f7f7f2]/80">
          by {product.creatorName}
        </p>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f2]/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
            {typeof product.averageRating === "number" &&
            product.averageRating > 0
              ? product.averageRating.toFixed(1)
              : "New"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f2]/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
            <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
            {(product.salesCount || 0).toLocaleString()} sold
          </span>
        </div>

        <div className="mb-4 flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-amber-300">
            ${Number(displayPrice).toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-sm text-[#f7f7f2]/60 line-through">
              ${product.regularPrice}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/products/${product._id}`}
            tabIndex={isDuplicate ? -1 : undefined}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-sm font-bold text-[#0b3b42] transition hover:bg-amber-200"
          >
            View Details
            <ArrowRight className="h-4 w-4" />
          </Link>
          {overlayOpen && (
            <button
              type="button"
              onClick={() => setOverlayOpen(false)}
              aria-label="Close product details"
              tabIndex={isDuplicate ? -1 : undefined}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#f7f7f2]/30 text-[#f7f7f2] transition hover:bg-[#f7f7f2]/10 md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function FeaturedProductsSection() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const fetchFeatured = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(
          `${API_URL}/products?sort=popular&limit=6&page=1`,
          { signal: controller.signal }
        )
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.message || "Could not load trending products.")
        }
        if (!Array.isArray(json?.data?.products)) {
          throw new Error("The trending products response was incomplete.")
        }
        setProducts(json.data.products.slice(0, 6))
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error
            ? err.message
            : "Could not load trending products."
        )
        setProducts([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void fetchFeatured()
    return () => controller.abort()
  }, [])

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f7f2] via-white to-[#f7f7f2] py-16 sm:py-20">
      {/* Subtle Dot Pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: "radial-gradient(#94a3b8 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Soft Ambient Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#0b3b42]/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#0b3b42] uppercase shadow-sm">
              <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              Buyer favorites
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Trending <span className="text-amber-500">products</span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The most purchased approved assets, ranked by verified sales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b3b42] hover:underline"
            >
              <span>Explore all products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="flex snap-x snap-mandatory scrollbar-none gap-5 overflow-x-auto">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-[360px] w-[270px] shrink-0 animate-pulse snap-start rounded-3xl border border-[#0b3b42]/10 bg-[#0b3b42]/5 sm:h-[400px] sm:w-[300px]"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-sm text-rose-800"
            >
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <h3 className="text-lg font-bold text-slate-900">
                No trending products yet
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Approved products will appear here as customers purchase them.
              </p>
            </div>
          ) : (
            <div
              role="region"
              aria-label="Trending products"
              className="pixelmart-marquee-viewport overflow-hidden"
            >
              <style>{`
                @keyframes pixelmart-trending-marquee {
                  from { transform: translateX(0); }
                  to { transform: translateX(-50%); }
                }
                .pixelmart-trending-marquee {
                  animation: pixelmart-trending-marquee 40s linear infinite;
                }
                .pixelmart-marquee-viewport:hover .pixelmart-trending-marquee,
                .pixelmart-marquee-viewport:focus-within .pixelmart-trending-marquee {
                  animation-play-state: paused;
                }
                @media (prefers-reduced-motion: reduce) {
                  .pixelmart-trending-marquee {
                    animation: none;
                  }
                  .pixelmart-trending-marquee-group[aria-hidden="true"] {
                    display: none;
                  }
                }
              `}</style>
              <div className="pixelmart-trending-marquee flex w-max">
                {[false, true].map((isDuplicate) => (
                  <div
                    key={String(isDuplicate)}
                    aria-hidden={isDuplicate}
                    className="pixelmart-trending-marquee-group flex shrink-0 gap-5 pr-5"
                  >
                    {products.map((product, index) => (
                      <TrendingProductCard
                        key={`${product._id}-${isDuplicate ? "duplicate" : "original"}`}
                        product={product}
                        rank={index + 1}
                        isDuplicate={isDuplicate}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
