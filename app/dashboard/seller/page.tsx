"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import {
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  PlusCircle,
  Star,
  XCircle,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface SellerProduct {
  _id: string
  title: string
  category: string
  regularPrice: number
  discountPrice?: number
  status: "Pending" | "Approved" | "Rejected" | "Archived"
  salesCount?: number
  rating?: number
  createdAt?: string
}

interface MonthlyPoint {
  month: string
  gross: number
  net: number
}

interface SellerOverviewResponse {
  stats?: {
    totalProducts: number
    approvedProducts: number
    pendingProducts: number
    rejectedProducts: number
    totalSales: number
    grossRevenue: number
    estimatedEarnings: number
    averageRating: number
  }
  monthly?: MonthlyPoint[]
  bestSelling?: SellerProduct[]
  products?: SellerProduct[]
}

export default function SellerDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<SellerOverviewResponse | null>(null)

  const user = {
    name: "Seller Account",
    email: "seller@pixelmart.local",
    role: "seller" as const,
  }

  useEffect(() => {
    let cancelled = false

    const loadOverview = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`${API_URL}/seller/dashboard`, {
          credentials: "include",
        })
        if (!res.ok) {
          throw new Error("Could not load seller overview from database.")
        }
        const json = await res.json()
        if (!cancelled) {
          setData(json?.data || json || null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load overview."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadOverview()
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const products = Array.isArray(data?.products) ? data.products : []
    const approvedFromList = products.filter(
      (p) => p.status === "Approved"
    ).length
    const pendingFromList = products.filter(
      (p) => p.status === "Pending"
    ).length
    const rejectedFromList = products.filter(
      (p) => p.status === "Rejected"
    ).length
    const grossFromList = products.reduce((sum, p) => {
      const price =
        typeof p.discountPrice === "number" && p.discountPrice < p.regularPrice
          ? p.discountPrice
          : p.regularPrice
      return sum + price * (p.salesCount || 0)
    }, 0)

    return {
      totalProducts: data?.stats?.totalProducts ?? products.length,
      approvedProducts: data?.stats?.approvedProducts ?? approvedFromList,
      pendingProducts: data?.stats?.pendingProducts ?? pendingFromList,
      rejectedProducts: data?.stats?.rejectedProducts ?? rejectedFromList,
      totalSales:
        data?.stats?.totalSales ??
        products.reduce((sum, p) => sum + (p.salesCount || 0), 0),
      estimatedEarnings:
        data?.stats?.estimatedEarnings ??
        Number((grossFromList * 0.9).toFixed(2)),
      averageRating: data?.stats?.averageRating ?? 0,
    }
  }, [data])

  const monthly = Array.isArray(data?.monthly) ? data.monthly : []
  const bestSelling = useMemo(() => {
    if (Array.isArray(data?.bestSelling) && data.bestSelling.length > 0) {
      return data.bestSelling.slice(0, 5)
    }
    const products = Array.isArray(data?.products) ? data.products : []
    return [...products]
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 5)
  }, [data])

  const maxMonthlyGross = Math.max(
    1,
    ...monthly.map((m) => Math.max(m.gross || 0, m.net || 0))
  )

  return (
    <DashboardShell
      user={user}
      title="Seller Overview"
      subtitle="Live database metrics"
      headerAction={
        <Link
          href="/dashboard/seller/products/add"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#092f35]"
        >
          <PlusCircle className="h-3.5 w-3.5 text-amber-300" />
          <span>Add Product</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {error} Showing live zeros until the seller dashboard endpoint is
          connected.
        </div>
      )}

      {/* Product Status KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Products</span>
            <Package className="h-4 w-4 text-[#0b3b42]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : stats.totalProducts}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Approved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : stats.approvedProducts}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Approval</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : stats.pendingProducts}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rejected</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : stats.rejectedProducts}
          </p>
        </div>
      </div>

      {/* Sales, Estimated Earnings & Rating */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Sales</span>
            <BarChart3 className="h-4 w-4 text-[#0b3b42]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : stats.totalSales}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Estimated Earnings (90%)</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? "—" : `$${stats.estimatedEarnings.toFixed(2)}`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Average Product Rating</span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading
              ? "—"
              : stats.averageRating > 0
                ? stats.averageRating.toFixed(1)
                : "0.0"}
          </p>
        </div>
      </div>

      {/* Chart + Best Selling */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Monthly Sales & Earnings
              </h2>
              <p className="text-xs text-slate-500">
                Calculated from verified paid orders
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0b3b42]" />
                Gross
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
                Net (90%)
              </span>
            </div>
          </div>

          {monthly.length === 0 ? (
            <div className="mt-6 flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No monthly sales records yet.
            </div>
          ) : (
            <div className="mt-6 flex h-56 items-end gap-3 border-b border-slate-100 pb-3">
              {monthly.map((pt) => {
                const grossPct = Math.round((pt.gross / maxMonthlyGross) * 100)
                const netPct = Math.round((pt.net / maxMonthlyGross) * 100)
                return (
                  <div
                    key={pt.month}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="flex h-40 w-full items-end justify-center gap-1">
                      <div
                        title={`Gross: $${pt.gross.toFixed(2)}`}
                        style={{ height: `${Math.max(4, grossPct)}%` }}
                        className="w-3 rounded-t bg-[#0b3b42]"
                      />
                      <div
                        title={`Net: $${pt.net.toFixed(2)}`}
                        style={{ height: `${Math.max(4, netPct)}%` }}
                        className="w-3 rounded-t bg-amber-400"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {pt.month}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Best-Selling Products
            </h2>
            <Link
              href="/dashboard/seller/products"
              className="text-xs font-semibold text-[#0b3b42] hover:underline"
            >
              View all
            </Link>
          </div>

          {bestSelling.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No product sales yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Submit a product for Admin approval to start selling.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {bestSelling.map((item) => {
                const price =
                  typeof item.discountPrice === "number" &&
                  item.discountPrice < item.regularPrice
                    ? item.discountPrice
                    : item.regularPrice
                return (
                  <li
                    key={item._id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.category} • ${price}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {item.salesCount || 0} sold
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  )
}
