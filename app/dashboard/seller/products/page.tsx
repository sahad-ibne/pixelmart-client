"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  CheckCircle2,
  Clock,
  Archive,
  Eye,
  FileArchive,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react"
import Image from "next/image"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface ProductItem {
  _id: string
  title: string
  category: string
  shortDescription?: string
  thumbnail?: string
  regularPrice: number
  discountPrice?: number
  salesCount?: number
  averageRating?: number
  fileType?: string
  fileSize?: number | string
  status: "Pending" | "Approved" | "Rejected"
  rejectionReason?: string
  isArchived?: boolean
  createdAt?: string
}

function resolveImageUrl(path?: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function StatusBadge({
  status,
  isArchived,
}: {
  status: ProductItem["status"]
  isArchived?: boolean
}) {
  if (isArchived) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
        Archived
      </span>
    )
  }
  if (status === "Approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" />
        Approved
      </span>
    )
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
        <XCircle className="h-3 w-3" />
        Rejected
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
      <Clock className="h-3 w-3" />
      Pending
    </span>
  )
}

export default function SellerProductsPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession()

  const user = {
    name: session?.user?.name || "Seller Account",
    email: session?.user?.email || "seller@pixelmart.local",
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }

  const [products, setProducts] = useState<ProductItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<
    "All" | "Pending" | "Approved" | "Rejected" | "Archived"
  >("All")
  const [workingId, setWorkingId] = useState<string | null>(null)

  const updateProductArchive = async (product: ProductItem) => {
    const restoring = Boolean(product.isArchived)
    const confirmed = window.confirm(
      restoring
        ? `Restore "${product.title}"? It will return to Pending for review.`
        : `Archive "${product.title}"? It will no longer appear in the marketplace.`
    )
    if (!confirmed) return

    setWorkingId(product._id)
    try {
      const response = await authenticatedFetch(
        restoring
          ? `${API_URL}/products/${product._id}/restore`
          : `${API_URL}/products/${product._id}`,
        {
          method: restoring ? "PATCH" : "DELETE",
          credentials: "include",
        }
      )
      const json = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(json?.message || "Could not update this product.")
      }

      const updatedProduct = json?.data as ProductItem
      setProducts((current) =>
        current.map((item) =>
          item._id === product._id ? updatedProduct : item
        )
      )
      toast.success(restoring ? "Product restored." : "Product archived.")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update this product."
      )
    } finally {
      setWorkingId(null)
    }
  }

  useEffect(() => {
    if (sessionLoading) return
    const email = session?.user?.email
    if (!email) return

    let cancelled = false
    const fetchProducts = async () => {
      setLoading(true)
      try {
        const res = await authenticatedFetch(
          `${API_URL}/products/mine?limit=100`,
          { credentials: "include" }
        )
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(json?.message || "Failed to load your products.")
        }

        const list: ProductItem[] = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.data?.products)
            ? json.data.products
            : []

        if (!cancelled) {
          setProducts(list)
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Could not load products."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchProducts()
    return () => {
      cancelled = true
    }
  }, [session?.user?.email, sessionLoading])

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesStatus =
        statusFilter === "All"
          ? true
          : statusFilter === "Archived"
            ? Boolean(p.isArchived)
            : !p.isArchived && p.status === statusFilter
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [products, search, statusFilter])

  const counts = useMemo(
    () => ({
      All: products.length,
      Pending: products.filter((p) => !p.isArchived && p.status === "Pending")
        .length,
      Approved: products.filter((p) => !p.isArchived && p.status === "Approved")
        .length,
      Rejected: products.filter((p) => !p.isArchived && p.status === "Rejected")
        .length,
      Archived: products.filter((p) => p.isArchived).length,
    }),
    [products]
  )
  const isLoading = sessionLoading || (Boolean(session?.user?.email) && loading)

  return (
    <DashboardShell
      user={user}
      title="My Products"
      subtitle="Track submission status and manage your digital products"
      headerAction={
        <Link
          href="/dashboard/seller/products/add"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#092f35]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Product</span>
        </Link>
      }
    >
      {/* Filters & Search */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            ["All", "Pending", "Approved", "Rejected", "Archived"] as const
          ).map((tab) => {
            const active = statusFilter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#0b3b42] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or category..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
          />
        </div>
      </div>

      {/* Table / Empty / Loading */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading your products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FileArchive className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              {!session?.user?.email
                ? "Sign in to manage seller products"
                : products.length === 0
                  ? "No products submitted yet"
                  : "No matching products"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {!session?.user?.email
                ? "A seller account is required to view and manage product listings."
                : products.length === 0
                  ? "Upload your first digital product to send it for Admin approval."
                  : "Try changing the status filter or search keyword."}
            </p>
            {session?.user?.email && products.length === 0 && (
              <Link
                href="/dashboard/seller/products/add"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#092f35]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Product</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Sales</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const thumb = resolveImageUrl(product.thumbnail)
                  return (
                    <tr
                      key={product._id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {thumb ? (
                              <Image
                                height={56}
                                width={48}
                                src={thumb}
                                alt={product.title}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-[200px] truncate font-semibold text-slate-900">
                              {product.title}
                            </p>
                            {!product.isArchived &&
                              product.status === "Rejected" &&
                              product.rejectionReason && (
                                <p className="mt-1 max-w-[260px] text-[11px] leading-4 whitespace-normal text-rose-700">
                                  Admin rejection reason:{" "}
                                  {product.rejectionReason}
                                </p>
                              )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {product.category}
                      </td>

                      <td className="px-4 py-3">
                        {product.discountPrice !== undefined &&
                        product.discountPrice !== null ? (
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-slate-900">
                              ${Number(product.discountPrice).toFixed(2)}
                            </span>
                            <span className="text-[11px] text-slate-400 line-through">
                              ${Number(product.regularPrice).toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold text-slate-900">
                            ${Number(product.regularPrice).toFixed(2)}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-700">
                        {Number(product.salesCount || 0)}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        <span className="font-medium">
                          {Number(product.averageRating || 0).toFixed(1)}
                        </span>
                        <span className="ml-1 text-slate-400">/ 5</span>
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge
                          status={product.status}
                          isArchived={product.isArchived}
                        />
                      </td>

                      <td className="px-4 py-3 text-slate-500">
                        {product.createdAt
                          ? new Date(product.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )
                          : "—"}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/dashboard/seller/products/${product._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </Link>
                        {!product.isArchived && (
                          <Link
                            href={`/dashboard/seller/products/${product._id}/edit`}
                            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Update</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          disabled={workingId === product._id}
                          onClick={() => void updateProductArchive(product)}
                          className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {workingId === product._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : product.isArchived ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {product.isArchived ? "Restore" : "Archive"}
                          </span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
