"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import {
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  ShoppingBag,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface BuyerOrder {
  _id: string
  title: string
  amount: number
  paymentStatus: "pending" | "paid" | "failed"
  status: "pending" | "completed" | "failed"
  isVerified: boolean
  createdAt?: string
}

type VerificationState =
  "idle" | "verifying" | "pending" | "verified" | "failed" | "error"

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function BuyerOrdersContent() {
  const searchParams = useSearchParams()
  const checkoutReturn = searchParams.get("success") === "true"
  const checkoutSessionId = searchParams.get("session_id")
  const { data: session, isPending: sessionLoading } = authClient.useSession()
  const [orders, setOrders] = useState<BuyerOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [ordersError, setOrdersError] = useState<string | null>(null)
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0)
  const [verificationState, setVerificationState] =
    useState<VerificationState>("idle")
  const [verificationMessage, setVerificationMessage] = useState("")

  useEffect(() => {
    const email = session?.user?.email
    if (sessionLoading) return
    if (!email) return

    const controller = new AbortController()
    const loadOrders = async () => {
      setLoading(true)
      setOrdersError(null)
      try {
        const response = await authenticatedFetch(`${API_URL}/buyer/orders`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        })
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load your orders.")
        }
        if (!controller.signal.aborted) {
          setOrders(Array.isArray(json?.data) ? json.data : [])
        }
      } catch (err) {
        if (controller.signal.aborted) return
        setOrdersError(
          err instanceof Error ? err.message : "Could not load your orders."
        )
        setOrders([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadOrders()
    return () => {
      controller.abort()
    }
  }, [sessionLoading, session?.user?.email, ordersRefreshKey])

  useEffect(() => {
    if (!checkoutReturn || sessionLoading) return

    let cancelled = false
    let retryTimer: number | undefined
    let attempts = 0

    const verifyPayment = async () => {
      if (!session?.user?.email) {
        setVerificationState("error")
        setVerificationMessage("Sign in again to verify this payment.")
        return
      }
      if (!checkoutSessionId) {
        setVerificationState("error")
        setVerificationMessage(
          "No checkout session was returned, so the payment cannot be verified."
        )
        return
      }

      attempts += 1
      setVerificationState("verifying")
      setVerificationMessage("Confirming your payment with Stripe...")

      try {
        const response = await authenticatedFetch(
          `${API_URL}/payments/verify-checkout-session`,
          {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: checkoutSessionId }),
          }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(
            json?.message || "The server could not verify this payment."
          )
        }
        if (cancelled) return

        if (json?.data?.verified === true) {
          setVerificationState("verified")
          setVerificationMessage(
            "Payment verified by the server. Your digital downloads are unlocked."
          )
          setOrdersRefreshKey((key) => key + 1)
          return
        }

        if (json?.data?.status === "failed") {
          setVerificationState("failed")
          setVerificationMessage(
            "Stripe reported that this checkout expired before payment completed."
          )
          setOrdersRefreshKey((key) => key + 1)
          return
        }

        setVerificationState("pending")
        setVerificationMessage(
          attempts < 8
            ? "Stripe has not confirmed the payment yet. Checking again..."
            : "Payment is still processing. The server will keep checking automatically."
        )
        retryTimer = window.setTimeout(
          verifyPayment,
          attempts < 8 ? 2000 : 5000
        )
      } catch (err) {
        if (cancelled) return
        setVerificationState("error")
        setVerificationMessage(
          err instanceof Error
            ? err.message
            : "The server could not verify this payment."
        )
      }
    }

    void verifyPayment()
    return () => {
      cancelled = true
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
    }
  }, [checkoutReturn, checkoutSessionId, sessionLoading, session?.user?.email])

  const showLoading = sessionLoading || Boolean(session?.user?.email && loading)

  const buyerUser = {
    name: session?.user?.name || "Buyer Account",
    email: session?.user?.email || "",
    role: "buyer" as const,
    image: session?.user?.image || undefined,
  }

  return (
    <DashboardShell
      user={buyerUser}
      title="My Purchases"
      subtitle="View your completed digital orders"
    >
      {checkoutReturn && verificationState !== "idle" && (
        <div
          role="status"
          className={`mb-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
            verificationState === "verified"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : verificationState === "failed" || verificationState === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {verificationState === "verified" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : verificationState === "failed" ||
            verificationState === "error" ? (
            <ShieldAlert className="h-5 w-5 shrink-0" />
          ) : verificationState === "verifying" ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
          ) : (
            <Clock className="h-5 w-5 shrink-0" />
          )}
          <span>{verificationMessage}</span>
        </div>
      )}

      {showLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
        </div>
      ) : ordersError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {ordersError}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-900">No purchases yet</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {orders.map((order) => (
            <div
              key={order._id}
              className="flex items-center justify-between border-b border-slate-100 px-5 py-4 last:border-b-0"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {order.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {order.paymentStatus === "paid" && order.isVerified
                    ? "Payment verified by server"
                    : order.paymentStatus === "paid"
                      ? "Awaiting server verification"
                      : order.paymentStatus}
                </p>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {formatCurrency(order.amount)}
              </p>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  )
}

export default function BuyerOrdersPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[70vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
        </main>
      }
    >
      <BuyerOrdersContent />
    </Suspense>
  )
}
