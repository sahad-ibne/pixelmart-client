"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Loader2,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_URL = API_URL.replace(/\/api\/v1\/?$/, "")
const PAGE_SIZE = 12

interface PublicSeller {
  _id: string
  name: string
  image: string
  bio: string
  storeName: string
  website: string
  location: string
  isVerifiedSeller: boolean
  createdAt: string | null
}

interface SellerProduct {
  _id: string
  title: string
  category: string
  shortDescription: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number
  tags?: string[]
  fileType: string
  fileSize: number
  averageRating?: number
  ratingCount?: number
}

interface PublicSellerResponse {
  seller: PublicSeller
  products: SellerProduct[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const getAssetUrl = (value: string) =>
  /^https?:\/\//i.test(value)
    ? value
    : `${SERVER_URL}${value.startsWith("/") ? value : `/${value}`}`

const formatDate = (value: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
      }).format(date)
}

const formatFileSize = (bytes: number) => {
  if (!bytes || bytes <= 0) return "—"
  const megabytes = bytes / (1024 * 1024)
  return megabytes >= 1
    ? `${megabytes.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function SellerProductCard({ product }: { product: SellerProduct }) {
  const [imageError, setImageError] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const price = hasDiscount ? product.discountPrice : product.regularPrice

  return (
    <Link
      href={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-[#0b3b42]/30 hover:shadow-lg"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        {product.thumbnail && !imageError ? (
          <Image
            src={getAssetUrl(product.thumbnail)}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => setImageError(true)}
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#0b3b42]">
            <PackageSearch className="h-7 w-7" />
            <span className="text-xs font-semibold">{product.category}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-500">
              {product.category}
            </span>
            <h2 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-[#0b3b42]">
              {product.title}
            </h2>
          </div>
          <div className="shrink-0 text-right">
            <span className="text-sm font-black text-[#0b3b42]">
              ${Number(price).toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="block text-xs text-slate-400 line-through">
                ${Number(product.regularPrice).toFixed(2)}
              </span>
            )}
          </div>
        </div>
        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-600">
          {product.shortDescription}
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.averageRating ? product.averageRating.toFixed(1) : "New"}
            {product.ratingCount ? ` (${product.ratingCount})` : ""}
          </span>
          <span>
            {product.fileType.toUpperCase()} · {formatFileSize(product.fileSize)}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function PublicSellerPage() {
  const params = useParams<{ sellerId: string }>()
  const sellerId = params?.sellerId
  const [page, setPage] = useState(1)
  const [loadedData, setLoadedData] = useState<{
    identifier: string
    data: PublicSellerResponse
  } | null>(null)
  const [requestError, setRequestError] = useState<{
    identifier: string
    message: string
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const data =
    loadedData?.identifier === sellerId ? loadedData.data : null
  const error =
    requestError?.identifier === sellerId ? requestError.message : null
  const isLoading = loading || (!!sellerId && !data && !error)

  useEffect(() => {
    if (!sellerId) return

    let cancelled = false
    const loadSeller = async () => {
      setLoading(true)
      setRequestError(null)
      try {
        const response = await fetch(
          `${API_URL}/seller/public/${encodeURIComponent(sellerId)}?page=${page}&limit=${PAGE_SIZE}`,
          { cache: "no-store" }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load seller profile.")
        }
        if (
          !json?.data?.seller ||
          !Array.isArray(json.data.products) ||
          !json.data.pagination
        ) {
          throw new Error("The seller profile response was incomplete.")
        }
        if (!cancelled) {
          setLoadedData({ identifier: sellerId, data: json.data })
        }
      } catch (err) {
        if (!cancelled) {
          setLoadedData(null)
          setRequestError({
            identifier: sellerId,
            message:
              err instanceof Error
                ? err.message
                : "Could not load seller profile.",
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadSeller()
    return () => {
      cancelled = true
    }
  }, [page, sellerId])

  const seller = data?.seller
  const storeName = seller?.storeName.trim() || seller?.name || "Seller"
  const websiteHref = (() => {
    if (!seller?.website) return null
    try {
      const url = new URL(
        seller.website.startsWith("http")
          ? seller.website
          : `https://${seller.website}`
      )
      return ["http:", "https:"].includes(url.protocol) ? url.href : null
    } catch {
      return null
    }
  })()

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/products"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0b3b42]"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse products
        </Link>

        {error && !data ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
          >
            {error}
          </div>
        ) : isLoading && !data ? (
          <div className="flex min-h-80 flex-col items-center justify-center text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-sm">Loading seller profile...</p>
          </div>
        ) : !seller ? (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
            Seller profile not found.
          </div>
        ) : (
          <>
            <section className="relative isolate overflow-hidden rounded-2xl border border-[#0b3b42] bg-gradient-to-br from-[#0b3b42] via-[#0b3b42] to-[#082f35] p-6 text-white shadow-lg shadow-[#0b3b42]/15 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-12 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl"
              />
              <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-white/10 text-2xl font-bold text-amber-300 shadow-lg shadow-black/20">
                  {seller.image ? (
                    <Image
                      src={getAssetUrl(seller.image)}
                      alt={storeName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    storeName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[10px] font-bold tracking-[0.16em] text-amber-200">
                    <Store className="h-3.5 w-3.5" />
                    PIXELMART SELLER
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-black text-white sm:text-3xl">
                      {storeName}
                    </h1>
                    {seller.isVerifiedSeller && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 text-xs font-bold text-[#0b3b42]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified seller
                      </span>
                    )}
                  </div>
                  {storeName !== seller.name && (
                    <p className="mt-1 text-sm text-slate-200/80">
                      {seller.name}
                    </p>
                  )}
                  {seller.bio && (
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-100/80">
                      {seller.bio}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-200/80">
                    {seller.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-amber-300" />
                        {seller.location}
                      </span>
                    )}
                    {seller.createdAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
                        Selling since {formatDate(seller.createdAt)}
                      </span>
                    )}
                    {websiteHref && (
                      <a
                        href={websiteHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-amber-300 hover:text-amber-200 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Website
                      </a>
                    )}
                  </div>
                </div>
                <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 sm:flex">
                  <Store className="h-8 w-8 text-amber-300" />
                </div>
              </div>
            </section>

            <section className="mt-8">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    Approved products
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {data.pagination.total} product
                    {data.pagination.total === 1 ? "" : "s"} available
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                  <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
                </div>
              ) : data.products.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
                  This seller has no approved products yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.products.map((product) => (
                    <SellerProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}

              {data.pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPage((current) => current - 1)}
                    disabled={loading || page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <span className="text-xs text-slate-500">
                    Page {data.pagination.page} of {data.pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={loading || page >= data.pagination.totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}
