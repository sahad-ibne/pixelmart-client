"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { toast } from "react-toastify"
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface PopulatedProduct {
  _id: string
  title: string
  thumbnail?: string
  category?: string
}

interface ReviewItem {
  _id: string
  buyerEmail: string
  reviewerName: string
  productId: PopulatedProduct | string | null
  rating: number
  comment: string
  createdAt?: string
  updatedAt?: string
}

interface EligibleProduct {
  productId: string
  title: string
  thumbnail?: string
  category?: string
}

function resolveImageUrl(path?: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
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

function StarRatingInput({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (rating: number) => void
  disabled?: boolean
}) {
  const [hovered, setHovered] = useState(0)
  const display = hovered || value

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          onMouseEnter={() => setHovered(star)}
          onClick={() => onChange(star)}
          aria-label={`Rate ${star} out of 5 stars`}
          className="cursor-pointer rounded p-0.5 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Star
            className={`h-5 w-5 transition ${
              star <= display
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300"
            }`}
          />
        </button>
      ))}
      <span className="ml-2 text-xs font-semibold text-slate-600">
        {value > 0 ? `${value} / 5` : "Select rating"}
      </span>
    </div>
  )
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-3.5 w-3.5 ${
            star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </div>
  )
}

export default function BuyerReviewsPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession()
  const buyerEmail = session?.user?.email?.trim().toLowerCase() || ""

  const buyerUser = {
    name: session?.user?.name || "Buyer Account",
    email: buyerEmail,
    role: "buyer" as const,
    image: session?.user?.image || undefined,
  }

  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [eligibleProducts, setEligibleProducts] = useState<EligibleProduct[]>(
    []
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  // Create form state
  const [selectedProductId, setSelectedProductId] = useState("")
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editRating, setEditRating] = useState(5)
  const [editComment, setEditComment] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<ReviewItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadReviews = useCallback(async () => {
    if (!buyerEmail) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `${API_URL}/reviews/my?buyerEmail=${encodeURIComponent(buyerEmail)}`,
        {
          credentials: "include",
          cache: "no-store",
          headers: { "X-User-Email": buyerEmail },
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to load your reviews.")
      }

      const nextReviews: ReviewItem[] = Array.isArray(json?.reviews)
        ? json.reviews
        : []
      const nextEligible: EligibleProduct[] = Array.isArray(
        json?.eligibleProducts
      )
        ? json.eligibleProducts
        : []

      setReviews(nextReviews)
      setEligibleProducts(nextEligible)
      setSelectedProductId((current) =>
        nextEligible.some((p) => p.productId === current)
          ? current
          : nextEligible[0]?.productId || ""
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your reviews."
      )
    } finally {
      setLoading(false)
    }
  }, [buyerEmail])

  useEffect(() => {
    if (sessionLoading) return
    void loadReviews()
  }, [sessionLoading, loadReviews])

  const averageRatingGiven = useMemo(() => {
    if (reviews.length === 0) return "0.0"
    const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0)
    return (total / reviews.length).toFixed(1)
  }, [reviews])

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return reviews
    return reviews.filter((review) => {
      const product =
        review.productId && typeof review.productId === "object"
          ? review.productId
          : null
      return (
        (product?.title || "").toLowerCase().includes(q) ||
        (product?.category || "").toLowerCase().includes(q) ||
        review.comment.toLowerCase().includes(q)
      )
    })
  }, [reviews, search])

  const selectedProduct = useMemo(
    () =>
      eligibleProducts.find((p) => p.productId === selectedProductId) || null,
    [eligibleProducts, selectedProductId]
  )

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!buyerEmail) return

    if (!selectedProductId) {
      toast.error("Please select a purchased product to review.")
      return
    }
    if (rating < 1 || rating > 5) {
      toast.error("Please choose a rating between 1 and 5 stars.")
      return
    }
    const trimmedComment = comment.trim()
    if (!trimmedComment) {
      toast.error("Please write a review comment.")
      return
    }
    if (trimmedComment.length > 1000) {
      toast.error("Review comment must be 1000 characters or fewer.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-User-Email": buyerEmail,
        },
        body: JSON.stringify({
          buyerEmail,
          reviewerName: session?.user?.name || buyerEmail.split("@")[0],
          productId: selectedProductId,
          rating,
          comment: trimmedComment,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to submit review.")
      }

      toast.success("Review submitted successfully!")
      setComment("")
      setRating(5)
      await loadReviews()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit review."
      )
    } finally {
      setSubmitting(false)
    }
  }

  const startEditing = (review: ReviewItem) => {
    setEditingId(review._id)
    setEditRating(review.rating)
    setEditComment(review.comment)
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditRating(5)
    setEditComment("")
  }

  const handleSaveEdit = async (reviewId: string) => {
    if (!buyerEmail) return

    if (editRating < 1 || editRating > 5) {
      toast.error("Please choose a rating between 1 and 5 stars.")
      return
    }
    const trimmedComment = editComment.trim()
    if (!trimmedComment) {
      toast.error("Comment cannot be empty.")
      return
    }
    if (trimmedComment.length > 1000) {
      toast.error("Comment must be 1000 characters or fewer.")
      return
    }

    setSavingEdit(true)
    try {
      const res = await fetch(`${API_URL}/reviews/${reviewId}`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-User-Email": buyerEmail,
        },
        body: JSON.stringify({
          buyerEmail,
          rating: editRating,
          comment: trimmedComment,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update review.")
      }

      toast.success("Review updated!")
      cancelEditing()
      await loadReviews()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update review."
      )
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!buyerEmail || !deleteTarget) return

    setDeleting(true)
    try {
      const res = await fetch(
        `${API_URL}/reviews/${deleteTarget._id}?buyerEmail=${encodeURIComponent(buyerEmail)}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: { "X-User-Email": buyerEmail },
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to delete review.")
      }

      toast.success("Review deleted.")
      setDeleteTarget(null)
      if (editingId === deleteTarget._id) cancelEditing()
      await loadReviews()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete review."
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <DashboardShell
      user={buyerUser}
      title="My Reviews"
      subtitle="Share feedback on your verified purchases and manage your submitted reviews"
      headerAction={
        <button
          type="button"
          onClick={() => void loadReviews()}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RotateCcw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {sessionLoading || loading ? (
        <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0b3b42]" />
            <p className="mt-3 text-xs font-medium text-slate-500">
              Loading your reviews...
            </p>
          </div>
        </div>
      ) : !buyerEmail ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Sign in to manage your reviews
          </p>
          <Link
            href="/login?redirect=%2Fdashboard%2Fbuyer%2Freviews"
            className="mt-5 inline-flex rounded-lg bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Login
          </Link>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center">
          <h2 className="text-base font-bold text-rose-900">
            Could not load reviews
          </h2>
          <p className="mt-1 text-xs text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadReviews()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Submitted Reviews
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {reviews.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Eligible to Review
              </p>
              <p className="mt-2 text-2xl font-bold text-[#0b3b42]">
                {eligibleProducts.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Average Rating Given
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-2xl font-bold text-slate-900">
                <span>{averageRatingGiven}</span>
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              </p>
            </div>
          </div>

          {/* Create Review Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b3b42]/10 text-[#0b3b42]">
                  <MessageSquarePlus className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Write a Review
                  </h2>
                  <p className="text-xs text-slate-500">
                    Only successfully purchased products are eligible (one
                    review per product)
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Purchase Only
              </span>
            </div>

            {eligibleProducts.length === 0 ? (
              <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
                <ShoppingBag className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  No products waiting for a review
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  {reviews.length > 0
                    ? "You have reviewed all of your verified purchases. Purchase another product to leave a new review."
                    : "Once you purchase a digital product and payment is verified, you can submit your review here."}
                </p>
                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#092f35]"
                >
                  <span>Explore Products</span>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleCreateReview} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div>
                    <label
                      htmlFor="review-product"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Purchased Product <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="review-product"
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                    >
                      {eligibleProducts.map((product) => (
                        <option
                          key={product.productId}
                          value={product.productId}
                        >
                          {product.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Rating <span className="text-rose-500">*</span>
                    </span>
                    <div className="mt-1.5 flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50/70 px-3">
                      <StarRatingInput
                        value={rating}
                        onChange={setRating}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>

                {selectedProduct && (
                  <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                      {selectedProduct.thumbnail ? (
                        <Image
                          src={resolveImageUrl(selectedProduct.thumbnail)}
                          alt={selectedProduct.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {selectedProduct.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {selectedProduct.category || "Digital Asset"}
                      </p>
                    </div>
                    <Link
                      href={`/products/${selectedProduct.productId}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="review-comment"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Your Review <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {comment.length} / 1000
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    rows={4}
                    maxLength={1000}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how this digital product helped your project, quality of files, and ease of use..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Star className="h-4 w-4 text-amber-300" />
                    )}
                    <span>
                      {submitting ? "Submitting..." : "Submit Review"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Submitted Reviews List */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Submitted Reviews
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {filteredReviews.length}{" "}
                  {filteredReviews.length === 1 ? "review" : "reviews"} posted
                  by your account
                </p>
              </div>
              {reviews.length > 0 && (
                <label className="relative block w-full sm:w-72">
                  <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search reviews..."
                    className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0b3b42]"
                  />
                </label>
              )}
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <Star className="mx-auto h-8 w-8 text-slate-300" />
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No reviews submitted yet
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Reviews you write for your purchased products will appear
                  here.
                </p>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-xs text-slate-500">
                No reviews match &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReviews.map((review) => {
                  const product =
                    review.productId && typeof review.productId === "object"
                      ? review.productId
                      : null
                  const productIdStr = product
                    ? product._id
                    : typeof review.productId === "string"
                      ? review.productId
                      : ""
                  const thumb = resolveImageUrl(product?.thumbnail)
                  const isEditing = editingId === review._id

                  return (
                    <article
                      key={review._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={product?.title || "Product"}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <ShoppingBag className="h-5 w-5" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {productIdStr ? (
                                <Link
                                  href={`/products/${productIdStr}`}
                                  className="truncate text-sm font-bold text-slate-900 hover:text-[#0b3b42] hover:underline"
                                >
                                  {product?.title || "Digital Product"}
                                </Link>
                              ) : (
                                <span className="truncate text-sm font-bold text-slate-900">
                                  Digital Product
                                </span>
                              )}
                              {product?.category && (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {product.category}
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500">
                              <StarDisplay rating={review.rating} />
                              <span className="font-semibold text-slate-700">
                                {review.rating}.0
                              </span>
                              <span>•</span>
                              <span>{formatDate(review.createdAt)}</span>
                              {review.updatedAt &&
                                review.createdAt &&
                                review.updatedAt !== review.createdAt && (
                                  <span className="text-slate-400">
                                    (edited)
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>

                        {!isEditing && (
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditing(review)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(review)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <div>
                            <span className="block text-xs font-semibold text-slate-700">
                              Update Rating
                            </span>
                            <div className="mt-1">
                              <StarRatingInput
                                value={editRating}
                                onChange={setEditRating}
                                disabled={savingEdit}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <label className="block text-xs font-semibold text-slate-700">
                                Update Comment
                              </label>
                              <span className="text-[11px] text-slate-400">
                                {editComment.length} / 1000
                              </span>
                            </div>
                            <textarea
                              rows={3}
                              maxLength={1000}
                              value={editComment}
                              onChange={(e) => setEditComment(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={cancelEditing}
                              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(review._id)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b3b42] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#092f35] disabled:opacity-50"
                            >
                              {savingEdit && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              <span>Save Changes</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                          {review.comment}
                        </p>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Delete Review
              </h3>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Are you sure you want to delete your review for{" "}
              <strong className="text-slate-900">
                {deleteTarget.productId &&
                typeof deleteTarget.productId === "object"
                  ? deleteTarget.productId.title
                  : "this product"}
              </strong>
              ? You will be able to submit a new review later if needed.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Review</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
