"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  PackageSearch,
  RotateCcw,
  FileArchive,
  User,
  Sparkles,
} from "lucide-react"
// import ProductSearch from "@/components/shared/ProductSearch"
import Image from "next/image"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

const CATEGORIES = [
  "All",
  "UI Kits",
  "Templates",
  "3D Assets",
  "Graphics",
  "Icons",
  "Fonts",
] as const

interface Product {
  _id: string
  title: string
  category: string
  shortDescription: string
  fullDescription: string
  thumbnail: string
  previewImages?: string[]
  regularPrice: number
  discountPrice?: number
  tags?: string[]
  fileType: string
  fileSize: number
  status?: "Pending" | "Approved" | "Rejected"
  creatorName: string
  creatorEmail?: string
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return "—"
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function ProductCard({ product }: { product: Product }) {
  const [imgError, setImgError] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice

  const finalPrice = hasDiscount ? product.discountPrice : product.regularPrice

  return (
    <Link
      href={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#0b3b42]/30 hover:shadow-md"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {product.thumbnail && !imgError ? (
          <Image
            height={400}
            width={400}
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

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h2 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-[#0b3b42]">
              {product.title}
            </h2>
            <div className="shrink-0 text-right">
              <span className="text-sm font-extrabold text-[#0b3b42]">
                ${finalPrice}
              </span>
              {hasDiscount && (
                <span className="ml-1.5 text-xs text-slate-400 line-through">
                  ${product.regularPrice}
                </span>
              )}
            </div>
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
            {product.shortDescription}
          </p>

          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {product.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer Meta */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 truncate font-medium text-slate-700">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{product.creatorName}</span>
          </span>

          <span className="inline-flex shrink-0 items-center gap-1 font-medium uppercase">
            <FileArchive className="h-3.5 w-3.5 text-slate-400" />
            {product.fileType} • {formatFileSize(product.fileSize)}
          </span>
        </div>
      </div>
    </Link>
  )
}

function ProductsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const keyword = searchParams.get("q") || ""
  const activeCategory = searchParams.get("category") || "All"

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const buildProductsUrl = (nextQuery: string, nextCategory: string) => {
    const params = new URLSearchParams()
    if (nextQuery.trim()) params.set("q", nextQuery.trim())
    if (nextCategory && nextCategory !== "All")
      params.set("category", nextCategory)
    const qs = params.toString()
    return qs ? `/products?${qs}` : "/products"
  }

  useEffect(() => {
    let cancelled = false

    const loadProducts = async () => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()
        if (keyword.trim()) params.set("search", keyword.trim())
        if (activeCategory && activeCategory !== "All") {
          params.set("category", activeCategory)
        }

        const endpoint = params.toString()
          ? `${API_URL}/products?${params.toString()}`
          : `${API_URL}/products`

        const res = await fetch(endpoint)
        if (!res.ok) {
          throw new Error("Could not load products from server.")
        }

        const json = await res.json()
        const list: Product[] = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
            ? json
            : []

        if (!cancelled) setProducts(list)
      } catch (err) {
        if (!cancelled) {
          setProducts([])
          setError(
            err instanceof Error ? err.message : "Failed to fetch products."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProducts()
    return () => {
      cancelled = true
    }
  }, [keyword, activeCategory])

  const handleSearchChange = (newQuery: string) => {
    router.push(buildProductsUrl(newQuery, activeCategory))
  }

  const handleCategoryChange = (category: string) => {
    router.push(buildProductsUrl(keyword, category))
  }

  const handleReset = () => {
    router.push("/products")
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header + Reusable Search */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Products
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {keyword
              ? `Showing results for "${keyword}"`
              : "Discover digital assets submitted by creators on PixelMart."}
            {!loading && !error ? ` (${products.length})` : ""}
          </p>
        </div>

        <div className="w-full lg:max-w-md">
          {/* <ProductSearch
            initialQuery={keyword}
            onSearch={handleSearchChange}
            buttonText="Search"
          /> */}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {CATEGORIES.map((category) => {
          const selected = activeCategory === category
          return (
            <button
              key={category}
              type="button"
              onClick={() => handleCategoryChange(category)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selected
                  ? "bg-[#0b3b42] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#0b3b42]/30 hover:text-[#0b3b42]"
              }`}
            >
              {category}
            </button>
          )
        })}
      </div>

      {/* Content States */}
      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-slate-200/70 bg-slate-100"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50/70 px-6 py-14 text-center">
            <h2 className="text-lg font-bold text-red-900">
              Something went wrong
            </h2>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/80 px-6 py-20 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b3b42]/10 text-[#0b3b42]">
              <PackageSearch className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              No matching products found
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-600">
              {keyword || activeCategory !== "All"
                ? "Try another keyword, tag, or switch back to All categories."
                : "No products are listed yet."}
            </p>
            {(keyword || activeCategory !== "All") && (
              <button
                type="button"
                onClick={handleReset}
                className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Loading products...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  )
}
