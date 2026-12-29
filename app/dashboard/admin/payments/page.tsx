"use client"

import React, { useEffect, useState } from "react"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const PAGE_SIZE = 25

type PaymentStatus = "pending" | "paid" | "failed"
type PaymentStatusFilter = "all" | PaymentStatus

interface AdminPayment {
  transactionId: string
  transactionIdType: "Payment Intent" | "Checkout Session"
  orderId: string
  buyer: string
  paymentGateway: string
  amount: number
  paymentStatus: PaymentStatus
  validationStatus: "verified" | "pending" | "failed"
  validationDate: string | null
  validationDateSource: "stripe_event" | "legacy" | null
}

interface PaymentPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

function formatDateTime(date?: string | null) {
  if (!date) return "Not recorded"
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return "Not recorded"
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles = {
    paid: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    failed: "bg-rose-50 text-rose-700",
  }
  const labels = { paid: "Paid", pending: "Pending", failed: "Failed" }
  const Icon =
    status === "paid" ? CheckCircle2 : status === "failed" ? XCircle : Clock

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[status]}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {labels[status]}
    </span>
  )
}

export default function AdminPaymentsPage() {
  const { data: session } = authClient.useSession()
  const adminUser = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [payments, setPayments] = useState<AdminPayment[]>([])
  const [pagination, setPagination] = useState<PaymentPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<PaymentStatusFilter>("all")
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams({
        search: search.trim(),
        status,
        page: String(page),
        limit: String(PAGE_SIZE),
      })

      try {
        const response = await authenticatedFetch(
          `${API_URL}/payments/admin?${params}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load payment records.")
        }

        setPayments(Array.isArray(json?.data) ? json.data : [])
        setPagination(
          json?.pagination || {
            page,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 0,
          }
        )
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error ? err.message : "Could not load payment records."
        )
        setPayments([])
        setPagination({
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 0,
        })
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 250)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [page, refreshKey, search, status])

  const changeStatus = (nextStatus: PaymentStatusFilter) => {
    setStatus(nextStatus)
    setPage(1)
  }

  const validationText = (payment: AdminPayment) => {
    if (payment.validationStatus === "verified") {
      return payment.validationDateSource === "legacy"
        ? "Verified; legacy timestamp"
        : "Stripe webhook verified"
    }
    if (payment.validationStatus === "failed") return "Validation failed"
    return "Awaiting Stripe confirmation"
  }

  return (
    <DashboardShell
      user={adminUser}
      title="Payment Management"
      subtitle="Search and audit Stripe payment transactions and validation status."
    >
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Payment transactions
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {pagination.total.toLocaleString()} order
              {pagination.total === 1 ? "" : "s"} matching these filters
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-[minmax(220px,1fr)_180px]">
          <label className="relative">
            <span className="sr-only">Search by transaction ID</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search transaction ID..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm transition outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
            />
          </label>

          <label>
            <span className="sr-only">Filter payments by status</span>
            <select
              value={status}
              onChange={(event) =>
                changeStatus(event.target.value as PaymentStatusFilter)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
            >
              <option value="all">All statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading payments...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <CreditCard className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No payment records found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different transaction ID or payment status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-white text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Payment Gateway</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3">Validation Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <tr
                    key={payment.orderId}
                    className="align-top hover:bg-slate-50/70"
                  >
                    <td className="max-w-[220px] px-4 py-3">
                      <p
                        className="truncate font-mono font-semibold text-slate-800"
                        title={payment.transactionId}
                      >
                        {payment.transactionId}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {payment.transactionIdType}
                      </p>
                    </td>
                    <td className="max-w-[145px] px-4 py-3">
                      <p
                        className="truncate font-mono text-slate-700"
                        title={payment.orderId}
                      >
                        {payment.orderId}
                      </p>
                    </td>
                    <td className="max-w-[210px] px-4 py-3">
                      <p
                        className="truncate text-slate-700"
                        title={payment.buyer}
                      >
                        {payment.buyer}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                        {payment.paymentGateway}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-slate-900">
                      {formatAmount(payment.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={payment.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <ShieldCheck
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            payment.validationStatus === "verified"
                              ? "text-emerald-600"
                              : payment.validationStatus === "failed"
                                ? "text-rose-600"
                                : "text-amber-600"
                          }`}
                        />
                        <div>
                          <p className="font-medium whitespace-nowrap text-slate-700">
                            {formatDateTime(payment.validationDate)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {validationText(payment)}
                          </p>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing{" "}
            {pagination.total === 0
              ? 0
              : (pagination.page - 1) * pagination.limit + 1}
            {"–"}
            {Math.min(
              pagination.page * pagination.limit,
              pagination.total
            )} of {pagination.total}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <span className="min-w-16 text-center text-xs text-slate-500">
              {pagination.totalPages === 0 ? 0 : pagination.page} /{" "}
              {pagination.totalPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPage((current) =>
                  Math.min(pagination.totalPages, current + 1)
                )
              }
              disabled={
                loading ||
                pagination.totalPages === 0 ||
                page >= pagination.totalPages
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </DashboardShell>
  )
}
