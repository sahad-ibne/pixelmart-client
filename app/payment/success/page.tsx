"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2, Clock3, Loader2, ShieldAlert } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

type VerificationState =
  "loading" | "pending" | "verified" | "failed" | "error" | "sign-in"

function PaymentSuccessContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")
  const { data: session, isPending: sessionLoading } = authClient.useSession()
  const [state, setState] = useState<VerificationState>("loading")
  const [message, setMessage] = useState(
    "Confirming your payment with Stripe..."
  )

  useEffect(() => {
    if (sessionLoading || !session?.user?.email || !sessionId) return

    let cancelled = false
    let retryTimer: number | undefined
    let attempts = 0

    const verifyPayment = async () => {
      attempts += 1
      setState("loading")
      setMessage("Confirming your payment with Stripe...")
      try {
        const response = await authenticatedFetch(
          `${API_URL}/payments/verify-checkout-session`,
          {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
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
          setState("verified")
          setMessage("Payment verified. Your digital downloads are unlocked.")
          return
        }
        if (json?.data?.status === "failed") {
          setState("failed")
          setMessage(
            "Stripe reported that this checkout expired before payment completed."
          )
          return
        }
        if (attempts < 8) {
          setState("pending")
          setMessage(
            "Stripe has not confirmed the payment yet. Checking again..."
          )
          retryTimer = window.setTimeout(verifyPayment, 2000)
        } else {
          setState("pending")
          setMessage(
            "Payment is still processing. You can check your purchases again shortly."
          )
        }
      } catch (error) {
        if (cancelled) return
        setState("error")
        setMessage(
          error instanceof Error
            ? error.message
            : "The server could not verify this payment."
        )
      }
    }

    void verifyPayment()
    return () => {
      cancelled = true
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
    }
  }, [session?.user?.email, sessionId, sessionLoading])

  const displayState: VerificationState = sessionLoading
    ? "loading"
    : !session?.user?.email
      ? "sign-in"
      : !sessionId
        ? "error"
        : state
  const displayMessage = sessionLoading
    ? "Checking your account..."
    : !session?.user?.email
      ? "Sign in to verify this payment and view your purchases."
      : !sessionId
        ? "The checkout session was not returned, so payment cannot be verified."
        : message

  const tone =
    displayState === "verified"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : displayState === "pending" || displayState === "loading"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-rose-200 bg-rose-50 text-rose-900"

  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f7f7f2] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${tone}`}
        >
          {displayState === "verified" ? (
            <CheckCircle2 className="h-7 w-7" />
          ) : displayState === "loading" ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : displayState === "pending" ? (
            <Clock3 className="h-7 w-7" />
          ) : (
            <ShieldAlert className="h-7 w-7" />
          )}
        </div>
        <p className="mt-5 text-xs font-bold tracking-[0.18em] text-amber-600 uppercase">
          Payment status
        </p>
        <h1 className="mt-2 text-3xl font-black text-[#0b3b42]">
          {displayState === "verified"
            ? "Payment successful"
            : displayState === "pending" || displayState === "loading"
              ? "Payment processing"
              : displayState === "sign-in"
                ? "Sign in to verify"
                : "Payment needs attention"}
        </h1>
        <p
          role={
            displayState === "error" || displayState === "failed"
              ? "alert"
              : "status"
          }
          className="mt-3 text-sm leading-6 text-slate-600"
        >
          {displayMessage}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {displayState === "sign-in" ? (
            <Link
              href={`/signin?redirect=${encodeURIComponent(
                sessionId
                  ? `/payment/success?session_id=${encodeURIComponent(sessionId)}`
                  : "/dashboard/buyer/purchases"
              )}`}
              className="rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#092f35]"
            >
              Sign in
            </Link>
          ) : null}
          <Link
            href="/dashboard/buyer/purchases"
            className="rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#092f35]"
          >
            View purchases
          </Link>
          <Link
            href="/dashboard/buyer/downloads"
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            My downloads
          </Link>
          {displayState === "failed" || displayState === "error" ? (
            <Link
              href="/payment/failure"
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Payment help
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[65vh] items-center justify-center bg-[#f7f7f2]">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  )
}
