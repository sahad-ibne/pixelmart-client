"use client"

import React, { useEffect, useState } from "react"
import Image from "next/image"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  DollarSign,
  Download,
  Eye,
  FileArchive,
  Loader2,
  Mail,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldAlert,
  ShoppingBag,
  Store,
  User,
  X,
  XCircle,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

type OrderStatus = "pending" | "completed" | "failed"
type PaymentStatus = "pending" | "paid" | "failed"
type StatusFilter = "All" | OrderStatus

interface AdminOrderRow {
  _id: string
  orderId: string
  buyerEmail: string
  buyer: {
    name: string
    email: string
    image?: string
    role: string
    status: string
  }
  productId: string
  product: {
    title: string
    category?: string
    thumbnail?: string
    fileType?: string
    creatorName?: string
  }
  sellerEmail: string
  amount: number
  paymentStatus: PaymentStatus
  status: OrderStatus
  isVerified: boolean
  stripeSessionRef?: string
  hasPaymentIntent?: boolean
  validatedAt?: string | null
  downloadCount: number
  lastDownloadedAt?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

interface OrdersSummary {
  totalOrders: number
  completedOrders: number
  pendingOrders: number
  failedOrders: number
  verifiedRevenue: number
}

interface OrdersPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface OrderActivity {
  id: string
  type:
    | "created"
    | "payment_verified"
    | "payment_pending"
    | "payment_failed"
    | "fulfilled"
    | "download"
  title: string
  description: string
  timestamp: string | null
}

interface OrderDetailsPayload {
  order: {
    _id: string
    orderId: string
    buyerEmail: string
    sellerEmail: string
    title: string
    thumbnail?: string
    fileType?: string
    amount: number
    paymentStatus: PaymentStatus
    status: OrderStatus
    isVerified: boolean
    stripeSessionRef?: string
    stripePaymentIntentRef?: string
    validatedAt?: string | null
    createdAt?: string | null
    updatedAt?: string | null
  }
  buyer: {
    name: string
    email: string
    image?: string
    role: string
    status: string
    phone?: string
  }
  seller: {
    name: string
    email: string
    storeName?: string
  }
  product: {
    _id: string
    title: string
    category?: string
    thumbnail?: string
    fileType?: string
    fileSize?: number
    status?: string
  }
  downloads: Array<{
    _id: string
    downloadCount: number
    accessedAt: string | null
  }>
  sessionOrders: Array<{
    _id: string
    title: string
    thumbnail?: string
    fileType?: string
    amount: number
    status: OrderStatus
    paymentStatus: PaymentStatus
    isVerified: boolean
  }>
  sessionTotal: number
  activities: OrderActivity[]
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

function formatDateTime(dateStr?: string | null) {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatFileSize(bytes?: number) {
  if (!bytes || bytes <= 0) return "—"
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function shortOrderId(id: string) {
  if (!id || id.length <= 10) return id
  return `#${id.slice(-8).toUpperCase()}`
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === "completed") {
    return (
      <Badge
        variant="secondary"
        className="border border-emerald-200 bg-emerald-50 text-emerald-700"
      >
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>
    )
  }
  if (status === "failed") {
    return (
      <Badge
        variant="destructive"
        className="border border-rose-200 bg-rose-50 text-rose-700"
      >
        <XCircle className="h-3 w-3" />
        Failed
      </Badge>
    )
  }
  return (
    <Badge
      variant="secondary"
      className="border border-amber-200 bg-amber-50 text-amber-800"
    >
      <Clock className="h-3 w-3" />
      Pending
    </Badge>
  )
}

function PaymentStatusBadge({
  paymentStatus,
  isVerified,
}: {
  paymentStatus: PaymentStatus
  isVerified: boolean
}) {
  if (paymentStatus === "paid" && isVerified) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5" />
        Verified Paid
      </span>
    )
  }
  if (paymentStatus === "failed") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
        <XCircle className="h-3.5 w-3.5" />
        Failed
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
      <Clock className="h-3.5 w-3.5" />
      Unverified
    </span>
  )
}

function ActivityIcon({ type }: { type: OrderActivity["type"] }) {
  switch (type) {
    case "payment_verified":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" />
        </span>
      )
    case "fulfilled":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0b3b42]/10 text-[#0b3b42] ring-1 ring-[#0b3b42]/20">
          <Package className="h-3.5 w-3.5" />
        </span>
      )
    case "download":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 ring-1 ring-sky-200">
          <Download className="h-3.5 w-3.5" />
        </span>
      )
    case "payment_failed":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700 ring-1 ring-rose-200">
          <XCircle className="h-3.5 w-3.5" />
        </span>
      )
    case "payment_pending":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <Clock className="h-3.5 w-3.5" />
        </span>
      )
    default:
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 ring-1 ring-slate-200">
          <ShoppingBag className="h-3.5 w-3.5" />
        </span>
      )
  }
}

export default function AdminOrdersPage() {
  const { data: session } = authClient.useSession()

  const adminUser = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [orders, setOrders] = useState<AdminOrderRow[]>([])
  const [summary, setSummary] = useState<OrdersSummary>({
    totalOrders: 0,
    completedOrders: 0,
    pendingOrders: 0,
    failedOrders: 0,
    verifiedRevenue: 0,
  })
  const [pagination, setPagination] = useState<OrdersPagination>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  })

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All")
  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [page, setPage] = useState(1)
  const [refreshTick, setRefreshTick] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Order details sheet state
  const [sheetOpen, setSheetOpen] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [details, setDetails] = useState<OrderDetailsPayload | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Fetch orders from backend
  useEffect(() => {
    let cancelled = false

    const fetchOrders = async () => {
      try {
        const params = new URLSearchParams()
        params.set("page", String(page))
        params.set("limit", "15")
        if (statusFilter !== "All") params.set("status", statusFilter)
        if (debouncedSearch) params.set("search", debouncedSearch)

        const res = await authenticatedFetch(
          `${API_URL}/admin/orders?${params.toString()}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        )
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(json?.message || "Failed to load orders.")
        }

        if (!cancelled) {
          setOrders(Array.isArray(json?.data?.orders) ? json.data.orders : [])
          if (json?.data?.summary) setSummary(json.data.summary)
          if (json?.data?.pagination) setPagination(json.data.pagination)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Could not load orders."
          setError(message)
          toast.error(message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void fetchOrders()
    return () => {
      cancelled = true
    }
  }, [page, statusFilter, debouncedSearch, refreshTick])

  // Fetch full details when drawer opens for an order
  useEffect(() => {
    if (!sheetOpen || !selectedOrderId) return
    let cancelled = false

    const fetchDetails = async () => {
      setDetailsLoading(true)
      setDetailsError(null)
      try {
        const res = await authenticatedFetch(
          `${API_URL}/admin/orders/${selectedOrderId}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        )
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(json?.message || "Failed to load order details.")
        }
        if (!cancelled) {
          setDetails(json.data as OrderDetailsPayload)
        }
      } catch (err) {
        if (!cancelled) {
          setDetails(null)
          setDetailsError(
            err instanceof Error
              ? err.message
              : "Could not load order details."
          )
        }
      } finally {
        if (!cancelled) setDetailsLoading(false)
      }
    }

    void fetchDetails()
    return () => {
      cancelled = true
    }
  }, [sheetOpen, selectedOrderId])

  const triggerRefresh = () => {
    setLoading(true)
    setRefreshTick((t) => t + 1)
  }

  const handleStatusChange = (nextStatus: string) => {
    setLoading(true)
    setStatusFilter(nextStatus as StatusFilter)
    setPage(1)
  }

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      toast.success("Order ID copied to clipboard.")
    } catch {
      toast.error("Could not copy Order ID.")
    }
  }

  const openOrderDetails = (orderId: string) => {
    setSelectedOrderId(orderId)
    setDetails(null)
    setSheetOpen(true)
  }

  const startIndex =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endIndex = Math.min(
    pagination.total,
    pagination.page * pagination.limit
  )

  return (
    <DashboardShell
      user={adminUser}
      title="Order Management"
      subtitle="Monitor marketplace orders, buyer purchases, and payment verification activity"
      headerAction={
        <Button
          variant="outline"
          size="sm"
          onClick={triggerRefresh}
          disabled={loading}
          className="cursor-pointer bg-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Read-only verification policy alert */}
        <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-xs font-bold text-amber-900">
            Read-only payment verification
          </AlertTitle>
          <AlertDescription className="text-xs text-amber-800">
            Orders are verified automatically through the Stripe webhook. Admins
            cannot manually mark unverified or pending orders as paid.
          </AlertDescription>
        </Alert>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Card size="sm" className="bg-white ring-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardDescription className="text-xs font-medium text-slate-500">
                Total Orders
              </CardDescription>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <ShoppingBag className="h-3.5 w-3.5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight text-slate-900">
                {summary.totalOrders}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="bg-white ring-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardDescription className="text-xs font-medium text-slate-500">
                Completed
              </CardDescription>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight text-emerald-700">
                {summary.completedOrders}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="bg-white ring-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardDescription className="text-xs font-medium text-slate-500">
                Pending
              </CardDescription>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Clock className="h-3.5 w-3.5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight text-amber-700">
                {summary.pendingOrders}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="bg-white ring-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardDescription className="text-xs font-medium text-slate-500">
                Failed
              </CardDescription>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                <XCircle className="h-3.5 w-3.5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight text-rose-700">
                {summary.failedOrders}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="bg-white ring-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardDescription className="text-xs font-medium text-slate-500">
                Verified Revenue
              </CardDescription>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0b3b42]/10 text-[#0b3b42]">
                <DollarSign className="h-3.5 w-3.5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight text-[#0b3b42]">
                {formatCurrency(summary.verifiedRevenue)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table Card */}
        <Card className="bg-white ring-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Tabs
                value={statusFilter}
                onValueChange={handleStatusChange}
                className="w-full lg:w-auto"
              >
                <TabsList className="h-9 flex-wrap bg-slate-100">
                  <TabsTrigger value="All" className="cursor-pointer px-3 text-xs">
                    All ({summary.totalOrders})
                  </TabsTrigger>
                  <TabsTrigger
                    value="completed"
                    className="cursor-pointer px-3 text-xs"
                  >
                    Completed ({summary.completedOrders})
                  </TabsTrigger>
                  <TabsTrigger
                    value="pending"
                    className="cursor-pointer px-3 text-xs"
                  >
                    Pending ({summary.pendingOrders})
                  </TabsTrigger>
                  <TabsTrigger
                    value="failed"
                    className="cursor-pointer px-3 text-xs"
                  >
                    Failed ({summary.failedOrders})
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="relative w-full lg:w-80">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by Order ID or Buyer Email..."
                  className="h-9 bg-white pr-8 pl-8 text-xs"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-36" />
                    <Skeleton className="h-10 w-24" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-bold text-rose-800">
                  Failed to load orders
                </p>
                <p className="mt-1 text-xs text-rose-600">{error}</p>
                <Button
                  onClick={triggerRefresh}
                  className="mt-4 cursor-pointer bg-[#0b3b42] text-white hover:bg-[#092f35]"
                  size="sm"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <CardTitle className="mt-3 text-sm text-slate-900">
                  No orders found
                </CardTitle>
                <CardDescription className="mt-1 max-w-sm text-xs">
                  {debouncedSearch || statusFilter !== "All"
                    ? "No orders match your current Order ID, Buyer Email, or status filter."
                    : "Completed and pending marketplace orders will appear here automatically."}
                </CardDescription>
                {(debouncedSearch || statusFilter !== "All") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchInput("")
                      setStatusFilter("All")
                      setPage(1)
                      setLoading(true)
                    }}
                    className="mt-4 cursor-pointer"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <Table className="min-w-[920px] text-xs">
                <TableHeader className="bg-slate-50/90">
                  <TableRow className="hover:bg-slate-50/90">
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Order ID
                    </TableHead>
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Buyer
                    </TableHead>
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Purchased Product
                    </TableHead>
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Total Amount
                    </TableHead>
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Order Status
                    </TableHead>
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Order Date
                    </TableHead>
                    <TableHead className="px-4 text-right text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const thumb = resolveImageUrl(order.product.thumbnail)
                    return (
                      <TableRow key={order._id} className="hover:bg-slate-50/70">
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {shortOrderId(order.orderId)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyId(order.orderId)}
                              title="Copy full Order ID"
                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                          {order.downloadCount > 0 && (
                            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-sky-700">
                              <Download className="h-2.5 w-2.5" />
                              {order.downloadCount}{" "}
                              {order.downloadCount === 1
                                ? "download"
                                : "downloads"}
                            </p>
                          )}
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {order.buyer.image ? (
                              <Image
                                src={order.buyer.image}
                                alt={order.buyer.name}
                                width={30}
                                height={30}
                                unoptimized
                                className="h-7.5 w-7.5 shrink-0 rounded-full border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full bg-[#0b3b42]/10 text-[11px] font-bold text-[#0b3b42]">
                                {order.buyer.name.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="max-w-[160px] truncate font-semibold text-slate-900">
                                {order.buyer.name}
                              </p>
                              <p className="max-w-[180px] truncate text-[11px] text-slate-500">
                                {order.buyerEmail}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                              {thumb ? (
                                <Image
                                  src={thumb}
                                  alt={order.product.title}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                  <FileArchive className="h-3.5 w-3.5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[200px] truncate font-semibold text-slate-900">
                                {order.product.title}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {order.product.category || "Digital Asset"} •{" "}
                                <span className="uppercase">
                                  .{order.product.fileType || "file"}
                                </span>
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <p className="font-bold text-slate-900">
                            {formatCurrency(order.amount)}
                          </p>
                          <PaymentStatusBadge
                            paymentStatus={order.paymentStatus}
                            isVerified={order.isVerified}
                          />
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <OrderStatusBadge status={order.status} />
                        </TableCell>

                        <TableCell className="px-4 py-3 text-slate-600">
                          <p>{formatDate(order.createdAt)}</p>
                          {order.validatedAt && (
                            <p className="text-[10px] text-slate-400">
                              Verified {formatDate(order.validatedAt)}
                            </p>
                          )}
                        </TableCell>

                        <TableCell className="px-4 py-3 text-right">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => openOrderDetails(order._id)}
                            className="cursor-pointer bg-white"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View Details</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>

          {/* Pagination Footer */}
          {!loading && !error && pagination.total > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row">
              <span>
                Showing <strong className="text-slate-900">{startIndex}</strong>–
                <strong className="text-slate-900">{endIndex}</strong> of{" "}
                <strong className="text-slate-900">{pagination.total}</strong>{" "}
                orders
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  disabled={pagination.page <= 1}
                  onClick={() => {
                    setLoading(true)
                    setPage((p) => Math.max(1, p - 1))
                  }}
                  className="cursor-pointer bg-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Button>
                <span className="px-1 font-medium text-slate-700">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => {
                    setLoading(true)
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }}
                  className="cursor-pointer bg-white"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Order Details & Activity Drawer */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="w-full overflow-y-auto bg-white p-0 sm:max-w-xl"
        >
          <SheetHeader className="border-b border-slate-100 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <SheetTitle className="text-base font-bold text-slate-900">
                Order Details
              </SheetTitle>
              {details?.order && (
                <OrderStatusBadge status={details.order.status} />
              )}
            </div>
            <SheetDescription className="text-xs text-slate-500">
              {selectedOrderId ? (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  {selectedOrderId}
                  <button
                    type="button"
                    onClick={() => void handleCopyId(selectedOrderId)}
                    className="cursor-pointer rounded p-0.5 hover:bg-slate-100"
                    title="Copy Order ID"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </span>
              ) : (
                "Inspect order metadata and activity timeline"
              )}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-5 px-6 py-5 text-xs">
            {detailsLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
                <p className="mt-2 text-xs font-medium">
                  Loading order details &amp; activity...
                </p>
              </div>
            ) : detailsError ? (
              <Alert variant="destructive" className="border-rose-200 bg-rose-50">
                <XCircle className="h-4 w-4" />
                <AlertTitle>Unable to load order</AlertTitle>
                <AlertDescription>{detailsError}</AlertDescription>
              </Alert>
            ) : details ? (
              <>
                {/* Payment Summary */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                        Order Total
                      </p>
                      <p className="mt-1 text-2xl font-bold text-[#0b3b42]">
                        {formatCurrency(details.order.amount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <PaymentStatusBadge
                        paymentStatus={details.order.paymentStatus}
                        isVerified={details.order.isVerified}
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDateTime(details.order.createdAt)}
                      </p>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <CreditCard className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">
                        Session:{" "}
                        <span className="font-mono text-slate-900">
                          {details.order.stripeSessionRef || "—"}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">
                        Payment Ref:{" "}
                        <span className="font-mono text-slate-900">
                          {details.order.stripePaymentIntentRef || "Pending"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Buyer & Seller Info */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                      <User className="h-3.5 w-3.5" />
                      <span>Buyer Information</span>
                    </div>
                    <p className="font-semibold text-slate-900">
                      {details.buyer.name}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span className="truncate">{details.buyer.email}</span>
                    </p>
                    {details.buyer.phone && (
                      <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                        <Phone className="h-3 w-3 text-slate-400" />
                        <span>{details.buyer.phone}</span>
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {details.buyer.role}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={
                          details.buyer.status.toLowerCase() === "blocked"
                            ? "bg-rose-50 text-[10px] text-rose-700"
                            : "bg-emerald-50 text-[10px] text-emerald-700"
                        }
                      >
                        {details.buyer.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                      <Store className="h-3.5 w-3.5" />
                      <span>Seller Information</span>
                    </div>
                    <p className="font-semibold text-slate-900">
                      {details.seller.storeName || details.seller.name}
                    </p>
                    <p className="mt-1 text-slate-600">{details.seller.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span className="truncate">{details.seller.email}</span>
                    </p>
                  </div>
                </div>

                {/* Purchased Product */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="mb-3 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                    Purchased Product
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {details.product.thumbnail ? (
                        <Image
                          src={resolveImageUrl(details.product.thumbnail)}
                          alt={details.product.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <FileArchive className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {details.product.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {details.product.category || "Digital Asset"} •{" "}
                        <span className="uppercase">
                          .{details.product.fileType || "file"}
                        </span>{" "}
                        • {formatFileSize(details.product.fileSize)}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold text-slate-900">
                      {formatCurrency(details.order.amount)}
                    </p>
                  </div>

                  {details.sessionOrders.length > 1 && (
                    <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>
                          All items in this checkout session (
                          {details.sessionOrders.length})
                        </span>
                        <span className="text-slate-900">
                          Session Total: {formatCurrency(details.sessionTotal)}
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {details.sessionOrders.map((item) => (
                          <li
                            key={item._id}
                            className={`flex items-center justify-between rounded px-2 py-1 text-[11px] ${
                              item._id === details.order._id
                                ? "bg-white font-semibold text-[#0b3b42] ring-1 ring-slate-200"
                                : "text-slate-600"
                            }`}
                          >
                            <span className="truncate pr-2">{item.title}</span>
                            <span className="shrink-0">
                              {formatCurrency(item.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Activity Timeline */}
                <div>
                  <p className="mb-3 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                    Order Activity Timeline
                  </p>
                  <div className="space-y-3">
                    {details.activities.map((activity, idx) => (
                      <div key={activity.id} className="relative flex gap-3">
                        {idx < details.activities.length - 1 && (
                          <span className="absolute top-8 bottom-[-12px] left-3.5 w-px bg-slate-200" />
                        )}
                        <ActivityIcon type={activity.type} />
                        <div className="min-w-0 flex-1 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <p className="font-semibold text-slate-900">
                              {activity.title}
                            </p>
                            <span className="text-[10px] text-slate-400">
                              {formatDateTime(activity.timestamp)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {activity.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Explicit no-manual-mark-paid protection note */}
                <Alert className="border-slate-200 bg-slate-50 text-slate-700">
                  <ShieldCheck className="h-4 w-4 text-[#0b3b42]" />
                  <AlertTitle className="text-xs font-semibold text-slate-900">
                    Protected payment integrity
                  </AlertTitle>
                  <AlertDescription className="text-[11px] text-slate-600">
                    This view is strictly read-only. Unverified orders cannot be
                    manually marked as paid from the Admin Dashboard.
                  </AlertDescription>
                </Alert>
              </>
            ) : null}
          </div>

          <SheetFooter className="border-t border-slate-100 bg-slate-50 px-6 py-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSheetOpen(false)}
              className="cursor-pointer bg-white"
            >
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </DashboardShell>
  )
}
