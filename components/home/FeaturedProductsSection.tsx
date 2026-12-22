"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Star, Sparkles, User } from "lucide-react"
import Image from "next/image"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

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
  fileType?: string
  status?: "Pending" | "Approved" | "Rejected"
}

function FeaturedProductCard({ product }: { product: Product }) {
  const [imgError, setImgError] = useState(false)

  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice

  const displayPrice = hasDiscount
    ? product.discountPrice
    : product.regularPrice

  return (
    <article className="group flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#0b3b42]/30 hover:shadow-[0_18px_40px_rgba(15,23,42,0.11)]">
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {product.thumbnail && !imgError ? (
          <Image
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            src={product.thumbnail}
            alt={product.title}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#0b3b42]/10 to-amber-100/60 text-[#0b3b42]">
            <Sparkles className="h-6 w-6" />
            <span className="text-xs font-semibold">{product.category}</span>
          </div>
        )}

        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0b3b42] shadow-sm backdrop-blur-sm">
          {product.category}
        </span>

        {hasDiscount && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 shadow-sm">
            Sale
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-[#0b3b42]">
              {product.title}
            </h3>

            {/* Rating */}
            {typeof product.averageRating === "number" && product.averageRating > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {product.averageRating.toFixed(1)}
              </span>
            ) : (
              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                New
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 truncate font-medium text-slate-700">
              <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{product.creatorName}</span>
            </span>

            <div className="shrink-0 text-right">
              <span className="text-sm font-extrabold text-[#0b3b42]">
                ${displayPrice}
              </span>
              {hasDiscount && (
                <span className="ml-1.5 text-xs text-slate-400 line-through">
                  ${product.regularPrice}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* View Details CTA */}
        <div className="mt-4 border-t border-slate-100 pt-3">
          <Link
            href={`/products/${product._id}`}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0b3b42] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#092f35]"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function FeaturedProductsSection() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const fetchFeatured = async () => {
      setLoading(true)
      try {
        const res = await fetch(`${API_URL}/products?sort=popular&limit=6&page=1`)
        if (!res.ok) {
          if (!cancelled) setProducts([])
          return
        }
        const json = await res.json()
        const data = json?.data
        const list: Product[] = Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data)
            ? data
            : Array.isArray(json)
              ? json
              : []
        if (!cancelled) setProducts(list.slice(0, 6))
      } catch {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchFeatured()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="relative overflow-hidden bg-slate-50/60 py-16">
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0b3b42]/10 bg-white px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#0b3b42] shadow-sm uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Curated picks
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Featured products
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The strongest approved assets, selected for quality and popularity.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b3b42] hover:underline"
          >
            <span>Explore all products</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200/70 bg-slate-100"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <h3 className="text-lg font-bold text-slate-900">
                No approved products yet
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Once an admin approves submitted products, up to 6 featured
                items will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
