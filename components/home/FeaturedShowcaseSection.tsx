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
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const displayPrice = hasDiscount
    ? (product.discountPrice ?? product.regularPrice)
    : product.regularPrice

  return (
    <article className="group flex min-h-[410px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_14px_36px_rgba(0,0,0,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(0,0,0,0.2)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        {product.thumbnail && !imageError ? (
          <Image
            src={resolveAssetUrl(product.thumbnail)}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => setImageError(true)}
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b3b42]/10 to-amber-100/70 text-[#0b3b42]">
            <PackageSearch className="h-8 w-8" />
            <span className="text-xs font-bold">{product.category}</span>
          </div>
        )}

        <span className="absolute top-3 left-3 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#0b3b42] shadow-sm">
          {product.category}
        </span>
        {hasDiscount && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1.5 text-[11px] font-black text-[#0b3b42] shadow-sm">
            <BadgePercent className="h-3.5 w-3.5" />
            Special price
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 min-h-11 text-base leading-5 font-extrabold text-slate-900 transition group-hover:text-[#0b3b42]">
            {product.title}
          </h3>
          <div
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800"
            aria-label={
              product.averageRating
                ? `Rated ${product.averageRating.toFixed(1)} out of 5`
                : "No ratings yet"
            }
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            {product.averageRating && product.averageRating > 0
              ? product.averageRating.toFixed(1)
              : "New"}
            {product.ratingCount ? (
              <span className="font-medium text-amber-700/70">
                ({product.ratingCount})
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-600">
            <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{product.creatorName}</span>
          </span>
          <div className="shrink-0 text-right">
            <p className="text-lg font-black text-[#0b3b42]">
              {formatPrice(displayPrice)}
            </p>
            {hasDiscount && (
              <p className="text-xs font-medium text-slate-400 line-through">
                {formatPrice(product.regularPrice)}
              </p>
            )}
          </div>
        </div>

        <Link
          href={`/products/${product._id}`}
          className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b3b42] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#092f35] focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2"
        >
          View Details
          <ArrowRight className="h-4 w-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
        </Link>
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-[410px] animate-pulse rounded-2xl border border-white/10 bg-white/10"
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
