"use client"

import { useEffect, useState } from "react"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import {
  ArrowLeft,
  ArrowRight,
  DollarSign,
  Loader2,
  ShoppingBag,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const PAGE_SIZE = 25

interface EarningsHistoryItem {
  orderId: string
  productId: string
  title: string
  grossAmount: number
  platformCommission: number
  netEarnings: number
  validatedAt: string
}

interface EarningsResponse {
  summary: {
    totalSales: number
    grossRevenue: number
    platformCommission: number
    estimatedEarnings: number
  }
  history: EarningsHistoryItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)

const formatDate = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(date)
}

export default function SellerEarningsPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession()
  const [page, setPage] = useState(1)
  const [loadedData, setLoadedData] = useState<{
    email: string
    data: EarningsResponse
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [requestError, setRequestError] = useState<{
    email: string
    message: string
  } | null>(null)
  const email = session?.user?.email
  const data =
    loadedData && loadedData.email === email ? loadedData.data : null
  const error =
    !sessionLoading && !email
      ? "Please sign in to view your seller earnings."
      : requestError && requestError.email === email
        ? requestError.message
        : null
  const isLoading = sessionLoading || (!!email && loading)

  useEffect(() => {
    if (sessionLoading || !email) return

    let cancelled = false
    const loadEarnings = async () => {
      setLoading(true)
      setRequestError(null)
      try {
        const response = await authenticatedFetch(
          `${API_URL}/seller/earnings?page=${page}&limit=${PAGE_SIZE}`,
          { credentials: "include", cache: "no-store" }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load seller earnings.")
        }
        if (
          !json?.data?.summary ||
          !Array.isArray(json.data.history) ||
          !json.data.pagination
        ) {
          throw new Error("The seller earnings response was incomplete.")
        }
        if (!cancelled) setLoadedData({ email, data: json.data })
      } catch (err) {
        if (!cancelled) {
          setLoadedData(null)
          setRequestError({
            email,
            message:
              err instanceof Error
                ? err.message
                : "Could not load seller earnings.",
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadEarnings()
    return () => {
      cancelled = true
    }
  }, [email, page, sessionLoading])

  const user = {
    name: session?.user?.name || "Seller Account",
    email: email || "",
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }
  const summary = data?.summary

  return (
    <DashboardShell
      user={user}
      title="Earnings"
      subtitle="Verified sales, platform commission, and estimated earnings"
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Gross Sales</span>
            <DollarSign className="h-4 w-4 text-[#0b3b42]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading || !summary ? "—" : formatCurrency(summary.grossRevenue)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Platform Commission (10%)</span>
            <DollarSign className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading || !summary
              ? "—"
              : formatCurrency(summary.platformCommission)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Estimated Net Earnings (90%)</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading || !summary
              ? "—"
              : formatCurrency(summary.estimatedEarnings)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Verified Product Sales</span>
            <ShoppingBag className="h-4 w-4 text-[#0b3b42]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading || !summary ? "—" : summary.totalSales}
          </p>
        </div>
      </div>

      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Earnings history</h2>
          <p className="mt-1 text-xs text-slate-500">
            Each row is a server-verified paid product order. Commission is
            calculated per sale; no bank payouts are initiated.
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading verified earnings...</p>
          </div>
        ) : !data ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Earnings history is unavailable.
          </div>
        ) : data.history.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No verified paid sales yet.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Validation date</th>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3 text-right">Gross sale</th>
                    <th className="px-5 py-3 text-right">Commission (10%)</th>
                    <th className="px-5 py-3 text-right">Net (90%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.history.map((item) => (
                    <tr key={item.orderId}>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(item.validatedAt)}
                      </td>
                      <td className="max-w-56 truncate px-5 py-4 font-medium text-slate-900">
                        {item.title}
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px] text-slate-500">
                        {item.orderId}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-slate-700">
                        {formatCurrency(item.grossAmount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-amber-700">
                        {formatCurrency(item.platformCommission)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-emerald-700">
                        {formatCurrency(item.netEarnings)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
              <p className="text-xs text-slate-500">
                {data.pagination.total} verified product sale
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
