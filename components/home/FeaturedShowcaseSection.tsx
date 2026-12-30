"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  BadgePercent,
  PackageSearch,
  Star,
  UserRound,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface FeaturedProduct {
  _id: string
  title: string
  category: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number | null
  creatorName: string
  averageRating?: number
  ratingCount?: number
}

function resolveAssetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function formatPrice(price: number) {
  return `$${Number(price).toFixed(2)}`
}

function FeaturedProductCard({ product }: { product: FeaturedProduct }) {
  const [imageError, setImageError] = useState(false)
  const [overlayOpen, setOverlayOpen] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const displayPrice = hasDiscount
    ? (product.discountPrice ?? product.regularPrice)
    : product.regularPrice

  return (
    <article className="group relative h-56 w-[82vw] max-w-[340px] shrink-0 snap-start overflow-hidden rounded-2xl bg-[#0b3b42] shadow-[0_14px_36px_rgba(0,0,0,0.18)] transition duration-300 hover:shadow-[0_22px_48px_rgba(0,0,0,0.28)] sm:h-72 sm:w-auto sm:max-w-none lg:h-80">
      {product.thumbnail && !imageError ? (
        <Image
          src={resolveAssetUrl(product.thumbnail)}
          alt={product.title}
          fill
          sizes="(max-width: 640px) 82vw, (max-width: 1024px) 50vw, 33vw"
          onError={() => setImageError(true)}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b3b42] to-[#135c66] text-[#f7f7f2]">
          <PackageSearch className="h-8 w-8" />
          <span className="text-xs font-bold">{product.category}</span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b3b42]/45 via-transparent to-[#0b3b42]/70" />

      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-start justify-between gap-2">
        <span className="max-w-[55%] truncate rounded-full border border-white/80 bg-[#f7f7f2]/95 px-3 py-1.5 text-[11px] font-bold text-[#0b3b42] shadow-sm">
          {product.category}
        </span>
        {hasDiscount && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-300 px-3 py-1.5 text-[11px] font-black text-[#0b3b42] shadow-sm">
            <BadgePercent className="h-3.5 w-3.5" />
            Special price
          </span>
        )}
      </div>

      {!overlayOpen && (
        <button
          type="button"
          onClick={() => setOverlayOpen(true)}
          aria-label={`Show details for ${product.title}`}
          className="absolute inset-0 z-10 sm:hidden"
        />
      )}

      <div
        className={`absolute inset-0 z-20 flex flex-col justify-end bg-gradient-to-t from-[#0b3b42]/95 via-[#0b3b42]/80 to-[#0b3b42]/10 px-3 pt-14 pb-3 text-[#f7f7f2] transition-opacity duration-300 sm:p-5 ${
          overlayOpen ? "opacity-100" : "pointer-events-none opacity-0"
        } focus-within:pointer-events-auto focus-within:opacity-100 sm:pointer-events-none sm:opacity-0 sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100`}
      >
        <h3 className="mb-1 line-clamp-2 text-[15px] leading-[18px] font-extrabold sm:text-xl sm:leading-tight">
          {product.title}
        </h3>
        <p className="mb-1 inline-flex items-center gap-1.5 truncate text-[11px] leading-4 font-medium text-[#f7f7f2]/80 sm:mb-3 sm:text-sm sm:leading-normal">
          <UserRound className="h-3.5 w-3.5 shrink-0" />
          {product.creatorName}
        </p>

        <div className="mb-1 flex flex-wrap items-center gap-2 sm:mb-3">
          <span
            className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f2]/15 px-2 py-0.5 text-[11px] font-bold text-[#f7f7f2] sm:px-2.5 sm:py-1 sm:text-xs"
            aria-label={
              product.averageRating
                ? `Rated ${product.averageRating.toFixed(1)} out of 5`
                : "No ratings yet"
            }
          >
            <Star className="h-3 w-3 fill-amber-300 text-amber-300 sm:h-3.5 sm:w-3.5" />
            {product.averageRating && product.averageRating > 0
              ? product.averageRating.toFixed(1)
              : "New"}
            {product.ratingCount ? ` (${product.ratingCount})` : ""}
          </span>
        </div>

        <div className="mb-2 flex items-baseline gap-2 sm:mb-4">
          <span className="text-base leading-5 font-black text-amber-300 sm:text-lg sm:leading-normal">
            {formatPrice(displayPrice)}
          </span>
          {hasDiscount && (
            <span className="text-[10px] leading-4 font-medium text-[#f7f7f2]/60 line-through sm:text-xs sm:leading-normal">
              {formatPrice(product.regularPrice)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/products/${product._id}`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-3 py-2 text-xs font-bold text-[#0b3b42] transition hover:bg-amber-200 focus-visible:ring-2 focus-visible:ring-[#f7f7f2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b3b42] sm:px-4 sm:py-2.5 sm:text-sm"
          >
            View Details
            <ArrowRight className="h-4 w-4" />
          </Link>
          {overlayOpen && (
            <button
              type="button"
              onClick={() => setOverlayOpen(false)}
              aria-label="Close product details"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f7f7f2]/30 text-[#f7f7f2] transition hover:bg-[#f7f7f2]/10 sm:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function FeaturedShowcaseSection() {
  const [products, setProducts] = useState<FeaturedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const loadProducts = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(
          `${API_URL}/products?sort=recent&limit=6&page=1`,
          { signal: controller.signal }
        )
        const json = await response.json()
        if (!response.ok) {
          throw new Error(json?.message || "Could not load featured products.")
        }
        if (!Array.isArray(json?.data?.products)) {
          throw new Error("The featured products response was incomplete.")
        }
        setProducts(json.data.products.slice(0, 6))
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error
            ? err.message
            : "Could not load featured products."
        )
        setProducts([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadProducts()
    return () => controller.abort()
  }, [])

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#082f35] via-[#0b3b42] to-[#135c66] py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-24 h-[28rem] w-[28rem] rounded-full border border-white/10 bg-white/[0.03]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-28 h-[30rem] w-[30rem] rounded-full bg-amber-300/[0.08] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-amber-200 uppercase">
              Curated for you
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Featured <span className="text-amber-500">products</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-200/80">
              Discover six standout digital products, freshly approved and ready
              to make your next idea happen.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200 transition hover:text-white"
          >
            Explore all products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-56 w-[82vw] max-w-[340px] shrink-0 animate-pulse snap-start rounded-2xl border border-white/10 bg-white/10 sm:h-72 sm:w-auto sm:max-w-none lg:h-80"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200/30 bg-rose-950/30 px-6 py-10 text-center text-sm text-rose-100"
            >
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/25 bg-white/[0.06] px-6 py-14 text-center">
              <PackageSearch className="mx-auto h-8 w-8 text-amber-200" />
              <h3 className="mt-3 text-lg font-bold text-white">
                Featured products are coming soon
              </h3>
              <p className="mt-1 text-sm text-slate-200/75">
                Newly approved products will be showcased here.
              </p>
            </div>
          ) : (
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
              {products.map((product) => (
                <FeaturedProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
