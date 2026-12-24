"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, Lock, Trash2 } from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"
import { useCart } from "@/context/CartContext"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface CheckoutProduct {
  _id: string
  title: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number
  fileType?: string
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const productId = searchParams.get("productId")
  const { data: session, isPending } = authClient.useSession()
  const { items: cartItems, removeFromCart, clearCart } = useCart()
  const [products, setProducts] = useState<CheckoutProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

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
        if (!cancelled) setProducts(loaded.filter(Boolean) as CheckoutProduct[])
      } catch {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadProducts()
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
      const discount =
        typeof product.discountPrice === "number" &&
        product.discountPrice >= 0 &&
        product.discountPrice < product.regularPrice
          ? product.discountPrice
          : product.regularPrice
      return sum + discount
    }, 0)
    return {
      subtotal,
      discount: Math.max(0, subtotal - finalAmount),
      finalAmount,
    }
  }, [products])

  const removeCheckoutItem = (productIdToRemove: string) => {
    removeFromCart(productIdToRemove)
  }

  const handlePayment = async () => {
    if (!session?.user?.email || products.length === 0) return

    setSubmitting(true)
    try {
      const res = await fetch(`${API_URL}/payments/create-checkout-session`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-User-Email": session.user.email,
        },
        body: JSON.stringify({
          buyerEmail: session.user.email,
          items: products.map((product) => product._id),
        }),
      })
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
    return (
      <main className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your order before secure Stripe payment.
        </p>

        {products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">Your cart is empty</p>
            <Link
              href="/products"
              className="mt-5 inline-flex rounded-lg bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore products
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
            <section className="space-y-3">
              {products.map((product) => {
                const effectivePrice =
                  typeof product.discountPrice === "number" &&
                  product.discountPrice >= 0 &&
                  product.discountPrice < product.regularPrice
                    ? product.discountPrice
                    : product.regularPrice
                return (
                  <div
                    key={product._id}
                    className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {product.thumbnail ? (
                        <Image
                          src={product.thumbnail}
                          alt={product.title}
                          fill
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {product.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatCurrency(effectivePrice)}
                      </p>
                    </div>
                    {!productId && (
                      <button
                        type="button"
                        onClick={() => removeCheckoutItem(product._id)}
                        aria-label={`Remove ${product.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )
              })}
            </section>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Order Summary
              </h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold text-slate-900">
                    {formatCurrency(summary.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>Applicable Discount</dt>
                  <dd className="font-semibold text-emerald-700">
                    -{formatCurrency(summary.discount)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-4 text-base">
                  <dt className="font-bold text-slate-900">Final Amount</dt>
                  <dd className="font-bold text-slate-900">
                    {formatCurrency(summary.finalAmount)}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={handlePayment}
                disabled={submitting}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4 text-amber-300" />
                )}
                <span>
                  {submitting ? "Opening Stripe..." : "Proceed to Payment"}
                </span>
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[70vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
        </main>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}
