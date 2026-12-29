"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  MessageSquareText,
  Package,
  Star,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const PAGE_SIZE = 25

interface SellerReview {
  _id: string
  reviewerName: string
  productId: string
  productTitle: string
  rating: number
  comment: string
  createdAt: string | null
}

interface ProductOption {
  productId: string
  title: string
}

interface SellerReviewsResponse {
  products: ProductOption[]
  reviews: SellerReview[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const formatDate = (value: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(date)
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </span>
  )
}

export default function SellerReviewsPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession()
  const email = session?.user?.email?.trim().toLowerCase() || ""
  const [page, setPage] = useState(1)
  const [productFilter, setProductFilter] = useState("")
  const [ratingFilter, setRatingFilter] = useState("")
  const [loadedData, setLoadedData] = useState<{
    email: string
    key: string
    data: SellerReviewsResponse
  } | null>(null)
  const [requestError, setRequestError] = useState<{
    key: string
    message: string
  } | null>(null)
  const [loading, setLoading] = useState(true)

  const requestKey = `${email}|${page}|${productFilter}|${ratingFilter}`
  const data =
    loadedData?.email === email && loadedData.key === requestKey
      ? loadedData.data
      : null
  const productOptions =
    loadedData?.email === email ? loadedData.data.products : []
  const error =
    !sessionLoading && !email
      ? "Please sign in to view your product reviews."
      : requestError?.key === requestKey
        ? requestError.message
        : null
  const isLoading = sessionLoading || (!!email && loading)

  useEffect(() => {
    if (sessionLoading || !email) return

    let cancelled = false
    const loadReviews = async () => {
      setLoading(true)
      setRequestError(null)
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        })
        if (productFilter) query.set("productId", productFilter)
        if (ratingFilter) query.set("rating", ratingFilter)

        const response = await authenticatedFetch(
          `${API_URL}/seller/reviews?${query}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load product reviews.")
        }
        if (
          !Array.isArray(json?.data?.reviews) ||
          !Array.isArray(json.data.products) ||
          !json.data.pagination
        ) {
          throw new Error("The seller reviews response was incomplete.")
        }
        if (!cancelled) {
          setLoadedData({
            email,
            key: requestKey,
            data: json.data,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setRequestError({
            key: requestKey,
            message:
              err instanceof Error
                ? err.message
                : "Could not load product reviews.",
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadReviews()
    return () => {
      cancelled = true
    }
  }, [
    email,
    page,
    productFilter,
    ratingFilter,
    requestKey,
    sessionLoading,
  ])

  const user = {
    name: session?.user?.name || "Seller Account",
    email,
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }

  return (
    <DashboardShell
      user={user}
      title="Customer Reviews"
      subtitle="Read customer feedback on your products"
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Reviews for your products
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Customer reviews are read-only and cannot be edited or deleted by
              sellers.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              Product
              <span className="relative">
                <Package className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={productFilter}
                  onChange={(event) => {
                    setProductFilter(event.target.value)
                    setPage(1)
                  }}
                  className="w-full min-w-52 appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0b3b42]"
                >
                  <option value="">All products</option>
                  {productOptions.map((product) => (
                    <option key={product.productId} value={product.productId}>
                      {product.title}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              Rating
              <span className="relative">
                <Star className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-amber-500" />
                <select
                  value={ratingFilter}
                  onChange={(event) => {
                    setRatingFilter(event.target.value)
                    setPage(1)
                  }}
                  className="w-full min-w-40 appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0b3b42]"
                >
                  <option value="">All ratings</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} {rating === 1 ? "star" : "stars"}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading your reviews...</p>
          </div>
        ) : !data ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Reviews are unavailable.
          </div>
        ) : data.reviews.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              {productFilter || ratingFilter
                ? "No reviews match these filters."
                : "No customer reviews yet."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Reviews for your products will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {data.reviews.map((review) => (
                <article
                  key={review._id}
                  className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0b3b42]/10 text-sm font-bold text-[#0b3b42]">
                    {review.reviewerName.trim().charAt(0).toUpperCase() || "C"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {review.reviewerName}
                      </p>
                      <span className="text-xs text-slate-400">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                    <Link
                      href={`/products/${review.productId}`}
                      className="mt-1 inline-block text-xs font-semibold text-[#0b3b42] hover:underline"
                    >
                      {review.productTitle}
                    </Link>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {review.comment}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:pt-1">
                    <RatingStars rating={review.rating} />
                    <span className="text-xs font-bold text-slate-700">
                      {review.rating}.0
                    </span>
                  </div>
                </article>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
              <p className="text-xs text-slate-500">
                {data.pagination.total} review
                {data.pagination.total === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={isLoading || page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <span className="text-xs text-slate-500">
                  Page {data.pagination.page} of{" "}
                  {Math.max(1, data.pagination.totalPages)}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={
                    isLoading || page >= data.pagination.totalPages
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </DashboardShell>
  )
}
