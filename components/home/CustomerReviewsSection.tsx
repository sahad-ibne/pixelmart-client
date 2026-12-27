"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CalendarDays,
  FileType2,
  Loader2,
  MessageSquareQuote,
  PackageSearch,
  Star,
  UserRound,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface CustomerReview {
  _id: string
  reviewerName: string
  rating: number
  comment: string
  createdAt: string | null
  product: {
    _id: string
    title: string
    category: string
    thumbnail: string
  }
}

interface CustomerReviewDetails extends CustomerReview {
  product: CustomerReview["product"] & {
    fileType: string
    fileSize: number
    regularPrice: number
    discountPrice?: number
    sellerName: string
    sellerEmail: string
  }
}

function resolveAssetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function formatDate(value: string | null) {
  if (!value) return "Recent"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "Recent"
    : new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date)
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return "—"
  const megabytes = bytes / (1024 * 1024)
  return megabytes >= 1
    ? `${megabytes.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function RatingStars({
  rating,
  size = "sm",
}: {
  rating: number
  size?: "sm" | "md"
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} ${
            star <= rating ? "fill-amber-400 text-amber-500" : "text-slate-200"
          }`}
        />
      ))}
    </span>
  )
}

function ReviewCard({
  review,
  onOpen,
}: {
  review: CustomerReview
  onOpen: () => void
}) {
  const [imageError, setImageError] = useState(false)

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="group flex h-full w-full flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#0b3b42]/25 hover:shadow-[0_18px_42px_rgba(15,23,42,0.12)] focus-visible:ring-2 focus-visible:ring-[#0b3b42] focus-visible:ring-offset-2 focus-visible:outline-none sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300">
          <MessageSquareQuote className="h-5 w-5" />
        </span>
        <RatingStars rating={review.rating} />
      </div>

      <p className="mt-5 line-clamp-4 min-h-20 text-sm leading-6 text-slate-700">
        “{review.comment}”
      </p>

      <div className="mt-5 flex min-w-0 items-center gap-3 border-t border-slate-100 pt-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-black text-[#0b3b42]">
          {review.reviewerName.trim().charAt(0).toUpperCase() || "C"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-900">
            {review.reviewerName}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
            <CalendarDays className="h-3 w-3" />
            {formatDate(review.createdAt)}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#0b3b42] transition-transform group-hover:translate-x-1" />
      </div>

      <div className="mt-4 flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 p-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#0b3b42]/10">
          {review.product.thumbnail && !imageError ? (
            <Image
              src={resolveAssetUrl(review.product.thumbnail)}
              alt=""
              fill
              sizes="48px"
              onError={() => setImageError(true)}
              className="object-cover"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-[#0b3b42]">
              <PackageSearch className="h-5 w-5" />
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-slate-900">
            {review.product.title}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-500">
            {review.product.category}
          </p>
        </div>
      </div>
    </button>
  )
}

export default function CustomerReviewsSection() {
  const [reviews, setReviews] = useState<CustomerReview[]>([])
  const [selectedReview, setSelectedReview] = useState<CustomerReview | null>(
    null
  )
  const [reviewDetails, setReviewDetails] =
    useState<CustomerReviewDetails | null>(null)
  const [selectedImageError, setSelectedImageError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [detailsRetryCount, setDetailsRetryCount] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const loadReviews = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(`${API_URL}/reviews/featured`, {
          signal: controller.signal,
        })
        const json = await response.json()
        if (!response.ok) {
          throw new Error(json?.message || "Could not load customer reviews.")
        }
        if (!Array.isArray(json?.data?.reviews)) {
          throw new Error("The customer reviews response was incomplete.")
        }
        setReviews(json.data.reviews)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error
            ? err.message
            : "Could not load customer reviews."
        )
        setReviews([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadReviews()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedReview) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedReview(null)
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [selectedReview])

  useEffect(() => {
    if (!selectedReview) return

    const controller = new AbortController()
    const loadReviewDetails = async () => {
      try {
        const response = await fetch(
          `${API_URL}/reviews/featured/${selectedReview._id}`,
          { signal: controller.signal }
        )
        const json = await response.json()
        if (!response.ok) {
          throw new Error(json?.message || "Could not load review details.")
        }
        if (!json?.data?.product?.sellerEmail) {
          throw new Error("The review details response was incomplete.")
        }
        setReviewDetails(json.data)
      } catch (err) {
        if (controller.signal.aborted) return
        setDetailsError(
          err instanceof Error ? err.message : "Could not load review details."
        )
      } finally {
        if (!controller.signal.aborted) setDetailsLoading(false)
      }
    }

    void loadReviewDetails()
    return () => controller.abort()
  }, [selectedReview, detailsRetryCount])

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8faf9] to-[#eef4f2] py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-amber-200/25 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0b3b42]/10 bg-white px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-[#0b3b42] uppercase shadow-sm">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              From the community
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Customer <span className="text-amber-500">reviews</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Read feedback on real products from customers who have reviewed
              their purchases. Select a review to see the details.
            </p>
          </div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b3b42]">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            {reviews.length} customer{" "}
            {reviews.length === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-[300px] animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-sm text-rose-800"
            >
              {error}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <MessageSquareQuote className="mx-auto h-8 w-8 text-[#0b3b42]/30" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                Customer reviews are on their way
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Reviews from verified purchases will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {reviews.map((review) => (
                <ReviewCard
                  key={review._id}
                  review={review}
                  onOpen={() => {
                    setSelectedImageError(false)
                    setDetailsRetryCount(0)
                    setDetailsLoading(true)
                    setDetailsError(null)
                    setReviewDetails(null)
                    setSelectedReview(review)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedReview && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedReview(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-review-title"
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedReview(null)}
              aria-label="Close review details"
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#082f35]/80 text-white backdrop-blur transition hover:bg-[#082f35]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid md:grid-cols-[0.9fr_1.1fr]">
              <div className="relative min-h-56 bg-[#0b3b42] md:min-h-full">
                {selectedReview.product.thumbnail && !selectedImageError ? (
                  <Image
                    src={resolveAssetUrl(selectedReview.product.thumbnail)}
                    alt={selectedReview.product.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 40vw"
                    onError={() => setSelectedImageError(true)}
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-56 items-center justify-center text-amber-300">
                    <PackageSearch className="h-12 w-12" />
                  </div>
                )}
                <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-[#082f35]/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                  {selectedReview.product.category}
                </span>
              </div>

              <div className="p-5 sm:p-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-extrabold tracking-wider text-[#0b3b42] uppercase">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  Customer review
                </span>
                <h2
                  id="customer-review-title"
                  className="mt-3 text-xl leading-7 font-black text-slate-950"
                >
                  {selectedReview.product.title}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <RatingStars rating={selectedReview.rating} size="md" />
                  <span className="text-sm font-bold text-slate-700">
                    {selectedReview.rating}.0 / 5
                  </span>
                </div>

                <blockquote className="mt-5 rounded-2xl border-l-4 border-amber-400 bg-[#f4f7f6] px-4 py-4 text-sm leading-6 text-slate-700">
                  “{selectedReview.comment}”
                </blockquote>

                <div className="mt-4 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b3b42] text-sm font-black text-amber-300">
                    {selectedReview.reviewerName
                      .trim()
                      .charAt(0)
                      .toUpperCase() || "C"}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedReview.reviewerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(selectedReview.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-200 pt-5">
                  <h3 className="text-[11px] font-extrabold tracking-[0.14em] text-[#0b3b42] uppercase">
                    Product & seller details
                  </h3>
                  {detailsLoading ? (
                    <div
                      role="status"
                      className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-5 text-xs text-slate-600"
                    >
                      <Loader2 className="h-4 w-4 animate-spin text-[#0b3b42]" />
                      Loading seller and product information...
                    </div>
                  ) : detailsError ? (
                    <div
                      role="alert"
                      className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"
                    >
                      <p>{detailsError}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setDetailsLoading(true)
                          setDetailsError(null)
                          setDetailsRetryCount((current) => current + 1)
                        }}
                        className="mt-2 font-bold underline underline-offset-2"
                      >
                        Try again
                      </button>
                    </div>
                  ) : reviewDetails ? (
                    <dl className="mt-3 grid grid-cols-[110px_1fr] gap-x-3 gap-y-3 text-xs">
                      <dt className="font-semibold text-slate-500">Seller</dt>
                      <dd className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-900">
                        <UserRound className="h-3.5 w-3.5 shrink-0 text-[#0b3b42]" />
                        <span className="truncate">
                          {reviewDetails.product.sellerName}
                        </span>
                      </dd>

                      <dt className="font-semibold text-slate-500">
                        Seller email
                      </dt>
                      <dd className="min-w-0 font-medium break-all text-[#0b3b42]">
                        <a
                          href={`mailto:${reviewDetails.product.sellerEmail}`}
                          className="hover:underline"
                        >
                          {reviewDetails.product.sellerEmail}
                        </a>
                      </dd>

                      <dt className="font-semibold text-slate-500">Category</dt>
                      <dd className="font-medium text-slate-800">
                        {reviewDetails.product.category}
                      </dd>

                      <dt className="font-semibold text-slate-500">
                        File type
                      </dt>
                      <dd className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        <FileType2 className="h-3.5 w-3.5 text-[#0b3b42]" />
                        {reviewDetails.product.fileType.toUpperCase()} ·{" "}
                        {formatFileSize(reviewDetails.product.fileSize)}
                      </dd>

                      <dt className="font-semibold text-slate-500">Price</dt>
                      <dd className="font-bold text-slate-900">
                        {typeof reviewDetails.product.discountPrice ===
                          "number" &&
                        reviewDetails.product.discountPrice <
                          reviewDetails.product.regularPrice ? (
                          <>
                            ${reviewDetails.product.discountPrice.toFixed(2)}
                            <span className="ml-2 font-medium text-slate-400 line-through">
                              ${reviewDetails.product.regularPrice.toFixed(2)}
                            </span>
                          </>
                        ) : (
                          `$${reviewDetails.product.regularPrice.toFixed(2)}`
                        )}
                      </dd>
                    </dl>
                  ) : null}
                </div>

                <Link
                  href={`/products/${selectedReview.product._id}`}
                  onClick={() => setSelectedReview(null)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b3b42] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#082f35] focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2"
                >
                  View product details
                  <ArrowRight className="h-4 w-4 text-amber-300" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
