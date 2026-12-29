"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  FileArchive,
  HardDrive,
  Infinity as InfinityIcon,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { useCart } from "@/context/CartContext"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface CheckoutProduct {
  _id: string
  title: string
  category?: string
  shortDescription?: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number
  fileType?: string
  fileSize?: number
  creatorName?: string
}

function resolveImageUrl(path?: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount || 0))
}

function formatFileSize(bytes?: number) {
  if (!bytes || bytes <= 0) return null
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function CheckoutSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f7f2]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-32 bg-slate-200/80" />
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 bg-slate-200/80" />
            <Skeleton className="h-4 w-72 bg-slate-200/70" />
          </div>
          <Skeleton className="h-10 w-80 rounded-full bg-slate-200/70" />
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <Skeleton className="h-48 w-full rounded-2xl bg-slate-200/70" />
            <Skeleton className="h-32 w-full rounded-2xl bg-slate-200/70" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-96 w-full rounded-2xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    </main>
  )
}

function CheckoutItemCard({
  product,
  canRemove,
  onRemove,
}: {
  product: CheckoutProduct
  canRemove: boolean
  onRemove: (id: string) => void
}) {
  const [imgError, setImgError] = useState(false)
  const thumb = resolveImageUrl(product.thumbnail)

  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const effectivePrice = hasDiscount
    ? (product.discountPrice as number)
    : product.regularPrice
  const savings = hasDiscount ? product.regularPrice - effectivePrice : 0
  const savingsPercent =
    hasDiscount && product.regularPrice > 0
      ? Math.round((savings / product.regularPrice) * 100)
      : 0
  const fileSizeLabel = formatFileSize(product.fileSize)

  return (
    <div className="group flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 transition hover:border-[#0b3b42]/25 hover:shadow-sm sm:flex-row sm:items-center">
      {/* Thumbnail */}
      <Link
        href={`/products/${product._id}`}
        className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-slate-100 sm:h-24 sm:w-36"
      >
        {thumb && !imgError ? (
          <Image
            src={thumb}
            alt={product.title}
            fill
            unoptimized
            onError={() => setImgError(true)}
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0b3b42]/10 to-amber-100/60 text-[#0b3b42]">
            <FileArchive className="h-6 w-6" />
          </div>
        )}
        {hasDiscount && (
          <span className="absolute top-2 left-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950 shadow-xs">
            -{savingsPercent}%
          </span>
        )}
      </Link>

      {/* Details */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {product.category && (
            <Badge
              variant="secondary"
              className="bg-[#0b3b42]/10 text-[10px] font-semibold text-[#0b3b42]"
            >
              {product.category}
            </Badge>
          )}
          {product.fileType && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 uppercase">
              <FileArchive className="h-3 w-3" />.{product.fileType}
            </span>
          )}
          {fileSizeLabel && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <HardDrive className="h-3 w-3" />
              {fileSizeLabel}
            </span>
          )}
        </div>

        <div>
          <Link
            href={`/products/${product._id}`}
            className="line-clamp-1 text-base font-bold text-slate-900 transition hover:text-[#0b3b42]"
          >
            {product.title}
          </Link>
          {product.shortDescription && (
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
              {product.shortDescription}
            </p>
          )}
        </div>

        {product.creatorName && (
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <User className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Created by{" "}
              <strong className="font-semibold text-slate-700">
                {product.creatorName}
              </strong>
            </span>
          </p>
        )}
      </div>

      {/* Price & Remove */}
      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-lg font-extrabold text-[#0b3b42]">
            {formatCurrency(effectivePrice)}
          </p>
          {hasDiscount && (
            <div className="flex items-center gap-1.5 sm:justify-end">
              <span className="text-xs text-slate-400 line-through">
                {formatCurrency(product.regularPrice)}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700">
                Save {formatCurrency(savings)}
              </span>
            </div>
          )}
        </div>

        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRemove(product._id)}
            aria-label={`Remove ${product.title}`}
            className="cursor-pointer text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
            <span className="sm:hidden">Remove</span>
          </Button>
        )}
      </div>
    </div>
  )
}

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const productId = searchParams.get("productId")
  const wasCanceled = searchParams.get("canceled") === "true"

  const { data: session, isPending } = authClient.useSession()
  const { items: cartItems, removeFromCart, clearCart } = useCart()

  const [products, setProducts] = useState<CheckoutProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showCanceledBanner, setShowCanceledBanner] = useState(wasCanceled)
  const [avatarError, setAvatarError] = useState(false)

  useEffect(() => {
    if (isPending) return
    if (!session?.user) {
      const target = productId
        ? `/checkout?productId=${encodeURIComponent(productId)}`
        : "/checkout"
      router.replace(`/signin?redirect=${encodeURIComponent(target)}`)
      return
    }

    const ids = productId
      ? [productId]
      : cartItems.map((item) => item.productId)

    if (ids.length === 0) {
      queueMicrotask(() => {
        setProducts([])
        setLoading(false)
      })
      return
    }

    let cancelled = false
    const loadProducts = async () => {
      setLoading(true)
      try {
        const loaded = await Promise.all(
          ids.map(async (id) => {
            const res = await fetch(`${API_URL}/products/${id}`, {
              cache: "no-store",
            })
            if (!res.ok) return null
            const json = await res.json().catch(() => ({}))
            return (json?.data || null) as CheckoutProduct | null
          })
        )
        if (!cancelled) {
          setProducts(loaded.filter(Boolean) as CheckoutProduct[])
        }
      } catch {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadProducts()
    return () => {
      cancelled = true
    }
  }, [isPending, session?.user, productId, cartItems, router])

  const summary = useMemo(() => {
    const subtotal = products.reduce(
      (sum, product) => sum + Number(product.regularPrice || 0),
      0
    )
    const finalAmount = products.reduce((sum, product) => {
      const effective =
        typeof product.discountPrice === "number" &&
        product.discountPrice >= 0 &&
        product.discountPrice < product.regularPrice
          ? product.discountPrice
          : product.regularPrice
      return sum + effective
    }, 0)
    const discount = Math.max(0, subtotal - finalAmount)
    const discountPercent =
      subtotal > 0 ? Math.round((discount / subtotal) * 100) : 0

    return { subtotal, discount, discountPercent, finalAmount }
  }, [products])

  const handlePayment = async () => {
    if (!session?.user?.email || products.length === 0) return

    setSubmitting(true)
    try {
      const res = await authenticatedFetch(
        `${API_URL}/payments/create-checkout-session`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: products.map((product) => product._id),
          }),
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Could not start Stripe checkout.")
      }
      if (!json?.url) throw new Error("Stripe checkout URL was not returned.")
      clearCart()
      window.location.assign(json.url)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not proceed to payment."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (isPending || loading) {
    return <CheckoutSkeleton />
  }

  const backHref = productId ? `/products/${productId}` : "/products"
  const backLabel = productId ? "Back to product" : "Continue shopping"
  const userName = session?.user?.name || "PixelMart Buyer"
  const userEmail = session?.user?.email || ""
  const userImage = session?.user?.image || ""

  return (
    <main className="min-h-screen bg-[#f7f7f2] pb-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Navigation + Title + Stepper */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#0b3b42]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </Link>

            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-black tracking-tight text-slate-950">
                Secure Checkout
              </h1>
              <Badge
                variant="secondary"
                className="border border-emerald-200 bg-emerald-50 text-emerald-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                SSL Encrypted
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Review your digital assets and complete payment safely with
              Stripe.
            </p>
          </div>

          {/* 3-Step Progress Indicator */}
          <ol
            aria-label="Checkout progress"
            className="flex flex-wrap items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs shadow-xs"
          >
            <li className="inline-flex items-center gap-1.5 font-bold text-[#0b3b42]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0b3b42] text-[10px] font-bold text-amber-300">
                1
              </span>
              <span>Review Order</span>
            </li>
            <span className="h-px w-4 bg-slate-200" />
            <li className="inline-flex items-center gap-1.5 font-medium text-slate-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                2
              </span>
              <span>Stripe Payment</span>
            </li>
            <span className="h-px w-4 bg-slate-200" />
            <li className="inline-flex items-center gap-1.5 font-medium text-slate-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                3
              </span>
              <span>Download</span>
            </li>
          </ol>
        </div>

        {/* Payment Canceled Banner */}
        {showCanceledBanner && (
          <Alert className="mt-6 border-amber-200 bg-amber-50 pr-10 text-amber-950">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-xs font-bold text-amber-900">
              Payment was cancelled
            </AlertTitle>
            <AlertDescription className="text-xs text-amber-800">
              No charge was made. Your selected items are still saved here
              whenever you&apos;re ready to complete checkout.
            </AlertDescription>
            <button
              type="button"
              onClick={() => setShowCanceledBanner(false)}
              aria-label="Dismiss notice"
              className="absolute top-2.5 right-2.5 cursor-pointer rounded p-1 text-amber-700 hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Alert>
        )}

        {/* Empty Cart State */}
        {products.length === 0 ? (
          <Card className="mt-8 border-dashed bg-white py-16 text-center shadow-xs ring-slate-200">
            <CardContent className="flex flex-col items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0b3b42]/10 text-[#0b3b42]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-slate-900">
                Your checkout is empty
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Explore UI kits, templates, e-books, and creative resources to
                add something to your order.
              </p>
              <Link
                href="/products"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#092f35]"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>Explore Products</span>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
            {/* Left Column: Items + Account + Guarantees */}
            <div className="space-y-5 lg:col-span-8">
              {/* Order Items Card */}
              <Card className="bg-white shadow-[0_14px_40px_rgba(15,23,42,0.05)] ring-slate-200/80">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-bold text-slate-900">
                        Order Items ({products.length})
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs text-slate-500">
                        {products.length === 1
                          ? "1 digital asset ready for instant download after verification"
                          : `${products.length} digital assets ready for instant download after verification`}
                      </CardDescription>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-slate-100 text-[11px] font-medium text-slate-700"
                    >
                      <Download className="h-3 w-3 text-[#0b3b42]" />
                      Digital Delivery
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-4">
                  {products.map((product) => (
                    <CheckoutItemCard
                      key={product._id}
                      product={product}
                      canRemove={!productId}
                      onRemove={removeFromCart}
                    />
                  ))}
                </CardContent>
              </Card>

              {/* Delivery Account Card */}
              <Card className="bg-white shadow-[0_10px_30px_rgba(15,23,42,0.04)] ring-slate-200/80">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold text-slate-900">
                    Account &amp; Delivery Details
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Purchased files will be unlocked inside this account&apos;s
                    Buyer Dashboard.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      {userImage && !avatarError ? (
                        <Image
                          src={userImage}
                          alt={userName}
                          width={42}
                          height={42}
                          unoptimized
                          onError={() => setAvatarError(true)}
                          className="h-10.5 w-10.5 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full bg-[#0b3b42] text-sm font-bold text-amber-300">
                          {(userName || userEmail || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {userName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {userEmail}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant="secondary"
                      className="w-fit border border-emerald-200 bg-emerald-50 text-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ready for delivery
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Trust & Benefit Highlights */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b3b42]/10 text-[#0b3b42]">
                    <Download className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-xs font-bold text-slate-900">
                    Instant Access
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    Files unlock in My Downloads as soon as Stripe verifies your
                    payment.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-xs font-bold text-slate-900">
                    Stripe Protected
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    Encrypted checkout hosted by Stripe. PixelMart never stores
                    your card data.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <InfinityIcon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-xs font-bold text-slate-900">
                    Lifetime Re-downloads
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    Come back anytime to access and re-download your verified
                    purchases.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Sticky Order Summary */}
            <aside className="lg:sticky lg:top-24 lg:col-span-4">
              <Card className="overflow-hidden bg-white shadow-[0_20px_50px_rgba(15,23,42,0.09)] ring-slate-200/80">
                <div className="bg-[#0b3b42] px-5 py-4 text-white">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">Order Summary</h2>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                      {products.length}{" "}
                      {products.length === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-200/80">
                    All prices listed in USD
                  </p>
                </div>

                <CardContent className="space-y-5 pt-5">
                  <dl className="space-y-3 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Subtotal</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatCurrency(summary.subtotal)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Applicable Discount</dt>
                      <dd
                        className={`font-semibold ${
                          summary.discount > 0
                            ? "text-emerald-700"
                            : "text-slate-500"
                        }`}
                      >
                        {summary.discount > 0
                          ? `-${formatCurrency(summary.discount)}`
                          : "$0.00"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Processing Fee</dt>
                      <dd className="font-semibold text-emerald-700">Free</dd>
                    </div>
                  </dl>

                  {summary.discount > 0 && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        You save{" "}
                        <strong className="font-bold">
                          {formatCurrency(summary.discount)}
                        </strong>{" "}
                        ({summary.discountPercent}% off) on this order!
                      </span>
                    </div>
                  )}

                  <Separator />

                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Final Amount
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Includes commercial digital license
                      </p>
                    </div>
                    <p className="text-2xl font-black tracking-tight text-[#0b3b42]">
                      {formatCurrency(summary.finalAmount)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    onClick={handlePayment}
                    disabled={submitting}
                    className="h-12 w-full cursor-pointer rounded-xl bg-[#0b3b42] text-sm font-bold text-white shadow-md shadow-[#0b3b42]/20 transition hover:bg-[#092f35] disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Lock className="h-4 w-4 text-amber-300" />
                    )}
                    <span>
                      {submitting
                        ? "Redirecting to Stripe..."
                        : `Proceed to Payment • ${formatCurrency(summary.finalAmount)}`}
                    </span>
                  </Button>

                  {/* Accepted Payment Methods */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                      <span>Powered by Stripe Checkout</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {["Visa", "Mastercard", "Amex", "Stripe Link"].map(
                        (method) => (
                          <span
                            key={method}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            {method}
                          </span>
                        )
                      )}
                    </div>
                    <p className="text-center text-[11px] leading-relaxed text-slate-400">
                      By completing this purchase, your digital files are
                      delivered immediately after Stripe confirms payment.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutContent />
    </Suspense>
  )
}
