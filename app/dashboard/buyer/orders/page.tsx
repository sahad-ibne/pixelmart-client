"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { CheckCircle2, Loader2, ShoppingBag } from "lucide-react"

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

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function BuyerOrdersContent() {
  const searchParams = useSearchParams()
  const success = searchParams.get("success") === "true"
  const { data: session } = authClient.useSession()
  const [orders, setOrders] = useState<BuyerOrder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const email = session?.user?.email
    if (!email) return

    let cancelled = false
    fetch(`${API_URL}/buyer/orders?email=${encodeURIComponent(email)}`, {
      credentials: "include",
      headers: { "X-User-Email": email },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && Array.isArray(json?.data)) setOrders(json.data)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [session?.user?.email])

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
      {success && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          <span>Payment successful. Your order is being verified.</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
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
                <p className="text-sm font-bold text-slate-900">{order.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {order.paymentStatus === "paid"
                    ? "Payment verified"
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
