"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import {
  ChevronLeft,
  ChevronRight,
  FileArchive,
  PackageSearch,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  User,
} from "lucide-react"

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

const FILE_TYPES = [
  "All",
  "ZIP",
  "PDF",
  "FIG",
  "PSD",
  "AI",
  "SVG",
  "BLEND",
  "OTF",
  "TTF",
  "WOFF2",
] as const

const SORT_OPTIONS = [
  { value: "recent", label: "Recently Added" },
  { value: "popular", label: "Most Popular" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
] as const

interface Product {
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
  creatorName: string
  averageRating?: number
  ratingCount?: number
  createdAt?: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return "—"
  const mb = bytes / (1024 * 1024)
  return mb >= 1
    ? `${mb.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function ProductCard({ product }: { product: Product }) {
  const [imageError, setImageError] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice < product.regularPrice
  const finalPrice = hasDiscount
    ? product.discountPrice
    : product.regularPrice
  const rating =
    typeof product.averageRating === "number" ? product.averageRating : 0

  return (
    <Link
      href={`/products/${product._id}`}
      className="group flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#0b3b42]/30 hover:shadow-[0_16px_35px_rgba(15,23,42,0.10)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {product.thumbnail && !imageError ? (
          <Image
            src={product.thumbnail}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => setImageError(true)}
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b3b42]/10 to-amber-100/60 text-[#0b3b42]">
            <PackageSearch className="h-7 w-7" />
            <span className="text-xs font-bold">{product.category}</span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0b3b42] shadow-sm">
          {product.category}
        </span>
        {hasDiscount && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 shadow-sm">
            Sale
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-[15px] font-black leading-5 text-slate-900 group-hover:text-[#0b3b42]">
            {product.title}
          </h2>
          <div className="shrink-0 text-right">
            <span className="text-base font-black text-[#0b3b42]">
              ${Number(finalPrice).toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="ml-1 block text-xs text-slate-400 line-through">
                ${Number(product.regularPrice).toFixed(2)}
              </span>
            )}
          </div>
        </div>

        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-600">
          {product.shortDescription || "A premium digital asset ready to use."}
        </p>

        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {rating > 0 ? rating.toFixed(1) : "New"}
            {product.ratingCount ? (
              <span className="font-medium text-slate-400">
                ({product.ratingCount})
              </span>
            ) : null}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <FileArchive className="h-3.5 w-3.5" />
            {product.fileType?.toUpperCase()} • {formatFileSize(product.fileSize)}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-600">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{product.creatorName}</span>
          </span>
          <span className="text-xs font-black text-[#0b3b42]">
            View details
          </span>
        </div>
      </div>
    </Link>
  )
}

function ProductsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const search = searchParams.get("q") || ""
  const category = searchParams.get("category") || "All"
  const minPrice = searchParams.get("minPrice") || ""
  const maxPrice = searchParams.get("maxPrice") || ""
  const rating = searchParams.get("rating") || ""
  const fileType = searchParams.get("fileType") || "All"
  const sort = searchParams.get("sort") || "recent"
  const page = Number(searchParams.get("page") || "1")

  const updateParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString())
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "All" || value === "recent") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })
    params.delete("page")
    const qs = params.toString()
    router.push(qs ? `/products?${qs}` : "/products")
  }

  useEffect(() => {
    let cancelled = false

    const loadProducts = async () => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()
        if (search.trim()) params.set("search", search.trim())
        if (category !== "All") params.set("category", category)
        if (minPrice) params.set("minPrice", minPrice)
        if (maxPrice) params.set("maxPrice", maxPrice)
        if (rating) params.set("rating", rating)
        if (fileType !== "All") params.set("fileType", fileType)
        params.set("sort", sort)
        params.set("page", String(page > 0 ? page : 1))
        params.set("limit", "12")

        const res = await fetch(`${API_URL}/products?${params.toString()}`)
        if (!res.ok) throw new Error("Could not load approved products.")

        const json = await res.json()
        const data = json?.data
        const list: Product[] = Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data)
            ? data
            : Array.isArray(json)
              ? json
              : []

        if (!cancelled) {
          setProducts(list)
          setPagination(
            data?.pagination || {
              page: page > 0 ? page : 1,
              limit: 12,
              total: list.length,
              totalPages: 1,
            }
          )
        }
      } catch (err) {
        if (!cancelled) {
          setProducts([])
          setPagination(null)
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
  }, [search, category, minPrice, maxPrice, rating, fileType, sort, page])

  const goToPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(nextPage))
    router.push(`/products?${params.toString()}`)
  }

  const clearFilters = () => router.push("/products")
  const activeFilterCount =
    (category !== "All" ? 1 : 0) +
    (minPrice || maxPrice ? 1 : 0) +
    (rating ? 1 : 0) +
    (fileType !== "All" ? 1 : 0)

  return (
    <main className="min-h-screen bg-[#f7f7f2]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.06)] sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-black tracking-[0.18em] text-[#0b5a63] uppercase">
                Marketplace
              </p>
              <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Explore products
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                {pagination
                  ? `${pagination.total} approved digital ${
                      pagination.total === 1 ? "asset" : "assets"
                    }`
                  : "Browse approved creator assets"}
              </p>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                const form = new FormData(event.currentTarget)
                updateParams({ q: String(form.get("q") || "") })
              }}
              className="flex w-full items-center rounded-xl border border-slate-200 bg-[#fafaf7] p-1.5 lg:max-w-md"
            >
              <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
              <input
                name="q"
                defaultValue={search}
                key={search}
                placeholder="Search products..."
                className="min-w-0 flex-1 px-2 py-2 text-sm text-slate-900 outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0b3b42] px-3.5 py-2 text-xs font-bold text-white"
              >
                Search
              </button>
            </form>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => updateParams({ category: item })}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  category === item
                    ? "bg-[#0b3b42] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-[#0b3b42]/30 hover:text-[#0b3b42]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="hidden rounded-2xl border border-slate-200/80 bg-white p-4 lg:block">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <SlidersHorizontal className="h-4 w-4 text-[#0b3b42]" />
              <h2 className="text-sm font-black text-slate-900">Filters</h2>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-700">Price range</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    defaultValue={minPrice}
                    key={`min-${minPrice}`}
                    onBlur={(event) => updateParams({ minPrice: event.target.value })}
                    placeholder="Min"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    defaultValue={maxPrice}
                    key={`max-${maxPrice}`}
                    onBlur={(event) => updateParams({ maxPrice: event.target.value })}
                    placeholder="Max"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Minimum rating</label>
                <select
                  value={rating}
                  onChange={(event) => updateParams({ rating: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="">Any rating</option>
                  <option value="4">4+ stars</option>
                  <option value="3">3+ stars</option>
                  <option value="2">2+ stars</option>
                  <option value="1">1+ stars</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">File type</label>
                <select
                  value={fileType}
                  onChange={(event) => updateParams({ fileType: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                >
                  {FILE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === "All"
                        ? "All file types"
                        : `.${type.toLowerCase()}`}
                    </option>
                  ))}
                </select>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>
          </aside>

          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0b3b42] text-[10px] text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <select
                value={sort}
                onChange={(event) => updateParams({ sort: event.target.value })}
                className="ml-auto rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {filtersOpen && (
              <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:hidden">
                <input
                  type="number"
                  min="0"
                  defaultValue={minPrice}
                  onBlur={(event) => updateParams({ minPrice: event.target.value })}
                  placeholder="Min price"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  defaultValue={maxPrice}
                  onBlur={(event) => updateParams({ maxPrice: event.target.value })}
                  placeholder="Max price"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={rating}
                  onChange={(event) => updateParams({ rating: event.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">Any rating</option>
                  <option value="4">4+ stars</option>
                  <option value="3">3+ stars</option>
                  <option value="2">2+ stars</option>
                  <option value="1">1+ stars</option>
                </select>
                <select
                  value={fileType}
                  onChange={(event) => updateParams({ fileType: event.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {FILE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === "All"
                        ? "All file types"
                        : `.${type.toLowerCase()}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div
                    key={item}
                    className="h-[390px] animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-14 text-center">
                <h2 className="text-lg font-black text-red-900">
                  Something went wrong
                </h2>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="flex min-h-[390px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b3b42]/10 text-[#0b3b42]">
                  <PackageSearch className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-xl font-black text-slate-900">
                  No matching products found
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-600">
                  Try changing your search or removing one or more filters.
                </p>
                {(activeFilterCount > 0 || search) && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-2.5 text-sm font-bold text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => goToPage(pagination.page - 1)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    {Array.from(
                      { length: pagination.totalPages },
                      (_, index) => index + 1
                    )
                      .filter(
                        (item) =>
                          pagination.totalPages <= 7 ||
                          item === 1 ||
                          item === pagination.totalPages ||
                          Math.abs(item - pagination.page) <= 1
                      )
                      .map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => goToPage(item)}
                          className={`h-10 min-w-10 rounded-lg px-3 text-xs font-black ${
                            pagination.page === item
                              ? "bg-[#0b3b42] text-white"
                              : "border border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {item}
                        </button>
                      ))}

                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => goToPage(pagination.page + 1)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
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
