"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileArchive,
  HardDrive,
  Lock,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  User,
} from "lucide-react"
import Image from "next/image"
import { authClient } from "@/lib/auth-client"
import { useCart } from "@/context/CartContext"
import { toast } from "react-toastify"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface Review {
  _id?: string
  userName: string
  rating: number
  comment: string
  verified?: boolean
  createdAt?: string
}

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
  sellerId?: string
  creatorName: string
  creatorEmail?: string
  rating?: number
  reviews?: Review[]
  updatedAt?: string
  createdAt?: string
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return "—"
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function formatDate(dateStr?: string) {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const { addToCart } = useCart()
  const productId = params?.id

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeImage, setActiveImage] = useState<string>("")
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (!productId) return
    let cancelled = false

    const loadProduct = async () => {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch(`${API_URL}/products/${productId}`)
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "Product not found."
              : "Could not load product details."
          )
        }
        const json = await res.json()
        const data: Product | null = json?.data || null
        if (!cancelled) {
          setProduct(data)
          if (data?.thumbnail) setActiveImage(data.thumbnail)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load product."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProduct()
    return () => {
      cancelled = true
    }
  }, [productId])

  const gallery = useMemo(() => {
    if (!product) return []
    const items = [product.thumbnail, ...(product.previewImages || [])]
    return Array.from(new Set(items.filter(Boolean)))
  }, [product])

  const requireLogin = (targetUrl: string) => {
    router.push(`/signin?redirect=${encodeURIComponent(targetUrl)}`)
  }

  const handleBuyNow = () => {
    if (!session?.user) {
      requireLogin(`/checkout?productId=${encodeURIComponent(productId)}`)
      return
    }
    router.push(`/checkout?productId=${encodeURIComponent(productId)}`)
  }

  const handleAddToCart = () => {
    if (!session?.user) {
      requireLogin(`/products/${encodeURIComponent(productId)}`)
      return
    }
    if (!product) return
    addToCart({
      productId: product._id,
      title: product.title,
      thumbnail: product.thumbnail,
      regularPrice: product.regularPrice,
      discountPrice: product.discountPrice,
      fileType: product.fileType,
      creatorName: product.creatorName,
    })
    toast.success("Added to cart.")
  }

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-7xl bg-white px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-6 w-32 animate-pulse rounded-md bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[420px] animate-pulse rounded-2xl bg-slate-100 lg:col-span-7" />
          <div className="h-[420px] animate-pulse rounded-2xl bg-slate-100 lg:col-span-5" />
        </div>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center bg-white px-4 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          {error || "Product unavailable"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The product you are looking for may have been removed or is not yet
          available.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </Link>
      </main>
    )
  }

  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice

  const finalPrice = hasDiscount ? product.discountPrice : product.regularPrice
  const reviews = Array.isArray(product.reviews) ? product.reviews : []
  const sellerIdentifier = product.sellerId || product.creatorEmail
  const sellerProfileHref = sellerIdentifier
    ? `/sellers/${encodeURIComponent(sellerIdentifier)}`
    : "/products"

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-slate-600 transition hover:text-[#0b3b42]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Explore Products</span>
          </Link>
          <span>/</span>
          <Link
            href={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-[#0b3b42]"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="line-clamp-1 text-slate-900">{product.title}</span>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Gallery + Descriptions + Reviews */}
          <div className="space-y-8 lg:col-span-7">
            {/* Active Image */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <div className="relative aspect-[16/10] w-full">
                {activeImage && !imgErrors[activeImage] ? (
                  <Image
                    height={400}
                    width={400}
                    src={activeImage}
                    alt={product.title}
                    onError={() =>
                      setImgErrors((prev) => ({ ...prev, [activeImage]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 text-[#0b3b42]">
                    <Sparkles className="h-8 w-8" />
                    <span className="text-sm font-semibold">
                      {product.category}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Preview Thumbnails */}
            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {gallery.map((imgUrl, idx) => {
                  const isActive = activeImage === imgUrl
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      className={`relative h-20 w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                        isActive
                          ? "border-[#0b3b42] ring-2 ring-[#0b3b42]/20"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {!imgErrors[imgUrl] ? (
                        <Image
                          height={400}
                          width={400}
                          src={imgUrl}
                          alt={`${product.title} preview ${idx + 1}`}
                          onError={() =>
                            setImgErrors((prev) => ({
                              ...prev,
                              [imgUrl]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-100 text-[10px] text-slate-500">
                          Preview {idx + 1}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Full Description */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">
                About This Product
              </h2>
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                {product.fullDescription}
              </p>

              {/* Tags */}
              {product.tags && product.tags.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
                    <Tag className="h-3.5 w-3.5" />
                    <span>Tags</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/products?q=${encodeURIComponent(tag)}`}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-[#0b3b42]/10 hover:text-[#0b3b42]"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Verified Customer Reviews */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Verified Customer Reviews
                </h2>
                {typeof product.rating === "number" && product.rating > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)} ({reviews.length})
                  </span>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No verified reviews yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Reviews from verified buyers will appear here after
                    purchase.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {reviews.map((review, idx) => (
                    <article
                      key={review._id || idx}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {review.userName}
                          </span>
                          {review.verified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {review.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {review.comment}
                      </p>
                      {review.createdAt && (
                        <p className="mt-2 text-[11px] text-slate-400">
                          {formatDate(review.createdAt)}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Sticky Purchase & Meta Card */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              {/* Category + Rating */}
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#0b3b42]/10 px-3 py-1 text-xs font-semibold text-[#0b3b42]">
                  {product.category}
                </span>

                {typeof product.rating === "number" && product.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)}
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    New
                  </span>
                )}
              </div>

              {/* Title + Short Description */}
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {product.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {product.shortDescription}
                </p>
              </div>

              {/* Price */}
              <div className="flex items-baseline gap-2.5 border-y border-slate-100 py-4">
                <span className="text-3xl font-extrabold text-[#0b3b42]">
                  ${finalPrice}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-slate-400 line-through">
                      ${product.regularPrice}
                    </span>
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                      Sale
                    </span>
                  </>
                )}
              </div>

              {/* Seller Profile Link */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b3b42]/10 text-[#0b3b42]">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Created by</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {product.creatorName}
                    </p>
                  </div>
                </div>
                <Link
                  href={sellerProfileHref}
                  className="text-xs font-semibold text-[#0b3b42] hover:underline"
                >
                  View Profile
                </Link>
              </div>

              {/* Technical Meta */}
              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <FileArchive className="h-4 w-4" />
                    File Type
                  </span>
                  <span className="font-semibold text-slate-900 uppercase">
                    .{product.fileType}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <HardDrive className="h-4 w-4" />
                    File Size
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatFileSize(product.fileSize)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-4 w-4" />
                    Last Updated
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatDate(product.updatedAt || product.createdAt)}
                  </span>
                </div>
              </div>

              {/* Purchase CTA */}
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#092f35]"
              >
                <ShoppingBag className="h-4 w-4 text-amber-300" />
                <span>Buy Now</span>
              </button>
              <button
                type="button"
                onClick={handleAddToCart}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0b3b42]/30 px-5 py-3 text-sm font-semibold text-[#0b3b42] transition hover:bg-[#0b3b42]/5"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <Lock className="h-3 w-3" />
                <span>Sign in required to purchase and download files.</span>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
