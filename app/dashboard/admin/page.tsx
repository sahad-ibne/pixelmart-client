"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  ArrowUpRight,
  Clock,
  DollarSign,
  Loader2,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  UserCheck,
  Users,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface OverviewResponse {
  kpis: {
    totalUsers: number
    totalSellers: number
    totalBuyers: number
    totalProducts: number
    pendingApprovals: number
    totalOrders: number
    verifiedGrossRevenue: number
  }
  monthlySalesAndRevenue: Array<{
    month: string
    sales: number
    revenue: number
  }>
  userRegistrations: Array<{
    month: string
    users: number
  }>
  categoryDistribution: Array<{
    category: string
    count: number
    approvedCount: number
  }>
}

const CHART_COLORS = [
  "#0b3b42",
  "#0d9488",
  "#f59e0b",
  "#6366f1",
  "#ec4899",
  "#64748b",
]

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0))
}

export default function AdminOverviewPage() {
  const { data: session } = authClient.useSession()

  const user = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [stats, setStats] = useState<OverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      const res = await authenticatedFetch(`${API_URL}/admin/overview`, {
        credentials: "include",
        cache: "no-store",
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to load admin overview.")
      }
      setStats(json.data)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load overview stats."
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadStats(false)
  }, [])

  const kpis = stats?.kpis

  const kpiCards = [
    {
      label: "Total Users",
      value: kpis?.totalUsers ?? 0,
      icon: Users,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Total Sellers",
      value: kpis?.totalSellers ?? 0,
      icon: Store,
      tone: "bg-teal-50 text-teal-700",
    },
    {
      label: "Total Buyers",
      value: kpis?.totalBuyers ?? 0,
      icon: UserCheck,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Total Products",
      value: kpis?.totalProducts ?? 0,
      icon: Package,
      tone: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Pending Approvals",
      value: kpis?.pendingApprovals ?? 0,
      icon: Clock,
      tone: "bg-amber-50 text-amber-700",
      href: "/dashboard/admin/products",
    },
    {
      label: "Total Orders",
      value: kpis?.totalOrders ?? 0,
      icon: ShoppingBag,
      tone: "bg-violet-50 text-violet-700",
    },
    {
      label: "Verified Gross Revenue",
      value: formatCurrency(kpis?.verifiedGrossRevenue ?? 0),
      icon: DollarSign,
      tone: "bg-emerald-50 text-emerald-700",
      wide: true,
    },
  ]

  return (
    <DashboardShell
      user={user}
      title="Admin Overview"
      subtitle="Live marketplace metrics calculated from database records"
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadStats(true)}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
          <Link
            href="/dashboard/admin/products"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#092f35]"
          >
            <span>Approval Queue</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-24 text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b3b42]" />
          <p className="mt-2.5 text-xs font-medium">
            Calculating live statistics...
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiCards.map((card) => {
              const Icon = card.icon
              const content = (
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
                        Review →
                      </span>
                    )}
                  </div>
                </div>
              )

              return card.href ? (
                <Link key={card.label} href={card.href}>
                  {content}
                </Link>
              ) : (
                <div key={card.label}>{content}</div>
              )
            })}
          </div>

          {/* Monthly Sales & Revenue + User Registrations */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Monthly Sales & Revenue */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Monthly Sales &amp; Revenue
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verified orders &amp; gross revenue (last 6 months)
                  </p>
                </div>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats?.monthlySalesAndRevenue || []}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor="#0b3b42"
                          stopOpacity={0.28}
                        />
                        <stop
                          offset="95%"
                          stopColor="#0b3b42"
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        borderColor: "#e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue ($)"
                      stroke="#0b3b42"
                      strokeWidth={2}
                      fill="url(#revGrad)"
                    />
                    <Bar
                      dataKey="sales"
                      name="Verified Orders"
                      fill="#0d9488"
                      radius={[4, 4, 0, 0]}
                      barSize={16}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* User Registration Statistics */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-slate-900">
                  User Registration Statistics
                </h2>
                <p className="text-xs text-slate-500">
                  New accounts created per month
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.userRegistrations || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        borderColor: "#e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="users"
                      name="New Users"
                      fill="#0b3b42"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Product Category Distribution */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4">
              <h2 className="text-sm font-bold text-slate-900">
                Product Category Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Total submitted products grouped by category
              </p>
            </div>

            {!stats?.categoryDistribution?.length ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No product category records found yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.categoryDistribution}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={3}
                      >
                        {stats.categoryDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.category}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          borderColor: "#e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5">
                  {stats.categoryDistribution.map((item, idx) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                        <span className="font-semibold text-slate-800">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-slate-600">
                        <span>
                          Approved:{" "}
                          <strong className="text-emerald-700">
                            {item.approvedCount}
                          </strong>
                        </span>
                        <span>
                          Total:{" "}
                          <strong className="text-slate-900">
                            {item.count}
                          </strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
