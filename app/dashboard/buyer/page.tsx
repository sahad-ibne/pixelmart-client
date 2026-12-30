"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  ArrowUpRight,
  DollarSign,
  Download,
  FileDown,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Star,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface BuyerOverviewData {
  kpis: {
    totalPurchases: number
    totalAmountSpent: number
    downloadableProducts: number
    totalReviews: number
  }
  recentPurchases: Array<{
    _id: string
    title: string
    amount: number
    status: string
    createdAt: string | null
  }>
  recentlyAccessedDownloads: Array<{
    _id: string
    productId: string
    title: string
    fileType?: string
    accessedAt: string | null
  }>
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0))
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

async function fetchBuyerOverview(): Promise<BuyerOverviewData> {
  const response = await authenticatedFetch(`${API_URL}/buyer/overview`, {
    credentials: "include",
    cache: "no-store",
  })
  const json = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(json?.message || "Failed to load buyer overview.")
  }
  return json.data
}

export default function BuyerOverviewPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession()

  const buyerUser = {
    name: session?.user?.name || "Buyer Account",
    email: session?.user?.email || "",
    role: "buyer" as const,
    image: session?.user?.image || undefined,
  }

  const [data, setData] = useState<BuyerOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadOverview = useCallback(async () => {
    if (!session?.user?.email) return

    setRefreshing(true)
    try {
      setData(await fetchBuyerOverview())
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load buyer overview."
      )
    } finally {
      setRefreshing(false)
    }
  }, [session?.user?.email])

  useEffect(() => {
    if (sessionLoading || !session?.user?.email) return

    let cancelled = false
    const loadInitialOverview = async () => {
      try {
        const overview = await fetchBuyerOverview()
        if (!cancelled) setData(overview)
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Could not load buyer overview."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadInitialOverview()
    return () => {
      cancelled = true
    }
  }, [session?.user?.email, sessionLoading])

  const kpis = data?.kpis
  const showLoading = sessionLoading || Boolean(session?.user?.email && loading)

  const kpiCards = [
    {
      label: "Total Purchases",
      value: kpis?.totalPurchases ?? 0,
      icon: ShoppingBag,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Total Amount Spent",
      value: formatCurrency(kpis?.totalAmountSpent ?? 0),
      icon: DollarSign,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Downloadable Products",
      value: kpis?.downloadableProducts ?? 0,
      icon: FileDown,
      tone: "bg-teal-50 text-teal-700",
      href: "/dashboard/buyer/downloads",
    },
    {
      label: "Total Reviews",
      value: kpis?.totalReviews ?? 0,
      icon: Star,
      tone: "bg-amber-50 text-amber-700",
      href: "/dashboard/buyer/reviews",
    },
  ]

  return (
    <DashboardShell
      user={buyerUser}
      title="Buyer Overview"
      subtitle="Your purchases, spending summary, and recent file activity"
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadOverview()}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#092f35]"
          >
            <span>Browse Marketplace</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {showLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-24 text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
          <p className="mt-2.5 text-xs font-medium">
            Loading your buyer summary...
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((card) => {
              const Icon = card.icon
              const box = (
                <div
                  className={`flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition ${
                    card.href ? "hover:border-[#0b3b42]/40 hover:shadow-sm" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <p className="text-2xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>
                    {card.href && (
                      <span className="text-[11px] font-semibold text-[#0b3b42]">
                        View →
                      </span>
                    )}
                  </div>
                </div>
              )
              return card.href ? (
                <Link key={card.label} href={card.href}>
                  {box}
                </Link>
              ) : (
                <div key={card.label}>{box}</div>
              )
            })}
          </div>

          {/* Recent Purchases & Recently Accessed Downloads */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Recent Purchases */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Recent Purchases
                  </h2>
                  <p className="text-xs text-slate-500">
                    Latest orders placed with your account
                  </p>
                </div>
                <Link
                  href="/dashboard/buyer/purchases"
                  className="text-xs font-semibold text-[#0b3b42] hover:underline"
                >
                  See all
                </Link>
              </div>

              {!data?.recentPurchases?.length ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                  No purchases found yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentPurchases.map((order) => (
                    <div
                      key={order._id}
                      className="flex items-center justify-between py-3 text-xs"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate font-semibold text-slate-900">
                          {order.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDate(order.createdAt)} •{" "}
                          <span className="capitalize">{order.status}</span>
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-slate-900">
                        {formatCurrency(order.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recently Accessed Downloads */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Recently Accessed Downloads
                  </h2>
                  <p className="text-xs text-slate-500">
                    Files you downloaded or opened recently
                  </p>
                </div>
                <Link
                  href="/dashboard/buyer/downloads"
                  className="text-xs font-semibold text-[#0b3b42] hover:underline"
                >
                  Downloads
                </Link>
              </div>

              {!data?.recentlyAccessedDownloads?.length ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                  No recent download activity recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentlyAccessedDownloads.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between py-3 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3 pr-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          <Download className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDate(item.accessedAt)}
                            {item.fileType
                              ? ` • ${item.fileType.toUpperCase()}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      {item.productId && (
                        <Link
                          href={`/products/${item.productId}`}
                          className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Open
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
