"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const PAGE_SIZE = 25

const REMOVAL_REASON_CATEGORIES = [
  "Spam or misleading content",
  "Harassment or abusive language",
  "Off-topic or irrelevant",
  "Personal or confidential information",
  "Other policy violation",
] as const

interface AdminReview {
  _id: string
  reviewerName: string
  productId: string
  productName: string
  productCategory: string
  rating: number
  comment: string
  createdAt: string | null
}

interface ReviewPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

function formatDate(value: string | null) {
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
          className={`h-3.5 w-3.5 ${
            star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </span>
  )
}

export default function AdminReviewsPage() {
  const { data: session } = authClient.useSession()
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [pagination, setPagination] = useState<ReviewPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [removeTarget, setRemoveTarget] = useState<AdminReview | null>(null)
  const [reasonCategory, setReasonCategory] = useState("")
  const [reasonDetails, setReasonDetails] = useState("")
  const [removingId, setRemovingId] = useState<string | null>(null)

  const user = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadReviews = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await authenticatedFetch(
          `${API_URL}/admin/reviews?page=${page}&limit=${PAGE_SIZE}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load customer reviews.")
        }
        if (
          !Array.isArray(json?.data?.reviews) ||
          !json.data.pagination
        ) {
          throw new Error("The review management response was incomplete.")
        }
        setReviews(json.data.reviews)
        setPagination(json.data.pagination)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error
            ? err.message
            : "Could not load customer reviews."
        )
        setReviews([])
        setPagination({
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 0,
        })
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadReviews()
    return () => controller.abort()
  }, [page, refreshKey])

  const handleRemoveReview = async () => {
    if (!removeTarget) return
    const trimmedDetails = reasonDetails.trim()
    if (
      !REMOVAL_REASON_CATEGORIES.some(
        (category) => category === reasonCategory
      ) ||
      trimmedDetails.length < 10 ||
      trimmedDetails.length > 450
    ) {
      toast.error("Choose a reason and provide specific details.")
      return
    }

    setRemovingId(removeTarget._id)
    try {
      const response = await authenticatedFetch(
        `${API_URL}/admin/reviews/${removeTarget._id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reasonCategory,
            reasonDetails: trimmedDetails,
          }),
        }
      )
      const json = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(json?.message || "Could not remove this review.")
      }

      toast.success("Review removed and product rating updated.")
      setRemoveTarget(null)
      setReasonCategory("")
      setReasonDetails("")
      if (reviews.length === 1 && page > 1) {
        setPage((current) => current - 1)
      } else {
        setRefreshKey((current) => current + 1)
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not remove this review."
      )
    } finally {
      setRemovingId(null)
    }
  }

  const closeRemoveDialog = () => {
    if (removingId) return
    setRemoveTarget(null)
    setReasonCategory("")
    setReasonDetails("")
  }

  return (
    <DashboardShell
      user={user}
      title="Review Management"
      subtitle="Review customer feedback and moderate policy violations"
    >
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Customer reviews
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {pagination.total.toLocaleString()} active review
              {pagination.total === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading customer reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              No customer reviews found.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Reviewer name</th>
                    <th className="px-4 py-3">Product name</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Comment</th>
                    <th className="px-4 py-3">Review date</th>
                    <th className="px-4 py-3 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((review) => (
                    <tr key={review._id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                        {review.reviewerName}
                      </td>
                      <td className="max-w-52 px-4 py-4">
                        <Link
                          href={`/products/${review.productId}`}
                          className="font-semibold text-[#0b3b42] hover:underline"
                        >
                          {review.productName}
                        </Link>
                        {review.productCategory && (
                          <span className="mt-1 block text-[11px] text-slate-500">
                            {review.productCategory}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <RatingStars rating={review.rating} />
                          <span className="text-[11px] font-semibold text-slate-600">
                            {review.rating}.0 / 5
                          </span>
                        </div>
                      </td>
                      <td className="max-w-sm px-4 py-4">
                        <p className="line-clamp-4 whitespace-pre-wrap break-words leading-5 text-slate-700">
                          {review.comment}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {formatDate(review.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(review)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {Math.max(1, pagination.totalPages)}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={loading || page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={loading || page >= pagination.totalPages}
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

      {removeTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-review-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="remove-review-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Remove customer review
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    This review will be hidden from customers and excluded from
                    the product rating. Your moderation reason will be recorded.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRemoveDialog}
                disabled={removingId === removeTarget._id}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-900">
                {removeTarget.productName}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
                “{removeTarget.comment}”
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Moderation reason <span className="text-rose-600">*</span>
                <select
                  required
                  value={reasonCategory}
                  onChange={(event) => setReasonCategory(event.target.value)}
                  disabled={removingId === removeTarget._id}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0b3b42]"
                >
                  <option value="">Select a policy reason</option>
                  {REMOVAL_REASON_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Specific details <span className="text-rose-600">*</span>
                <textarea
                  required
                  minLength={10}
                  maxLength={450}
                  rows={4}
                  value={reasonDetails}
                  onChange={(event) => setReasonDetails(event.target.value)}
                  disabled={removingId === removeTarget._id}
                  placeholder="Describe how this review violates the selected policy."
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal leading-5 outline-none focus:border-[#0b3b42] disabled:bg-slate-50"
                />
                <span className="mt-1 block text-[11px] font-normal text-slate-500">
                  Enter 10–450 characters. The reason is retained for moderation
                  records.
                </span>
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeRemoveDialog}
                disabled={removingId === removeTarget._id}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveReview()}
                disabled={
                  removingId === removeTarget._id ||
                  !reasonCategory ||
                  reasonDetails.trim().length < 10 ||
                  reasonDetails.trim().length > 450
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removingId === removeTarget._id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <Trash2 className="h-3.5 w-3.5" />
                Remove review
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
