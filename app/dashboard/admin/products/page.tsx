"use client"

import React, { useEffect, useMemo, useState } from "react"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import { CheckCircle2, Clock, Loader2, Search, XCircle } from "lucide-react"
import Image from "next/image"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface ProductItem {
  _id: string
  title: string
  category: string
  creatorName?: string
  creatorEmail?: string
  thumbnail?: string
  regularPrice: number
  discountPrice?: number
  fileType?: string
  fileSize?: number | string
  status: "Pending" | "Approved" | "Rejected"
  rejectionReason?: string
  createdAt?: string
}

function resolveImageUrl(path?: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function StatusBadge({ status }: { status: ProductItem["status"] }) {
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

export default function AdminProductsPage() {
  const { data: session } = authClient.useSession()

  const user = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [products, setProducts] = useState<ProductItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<
    "All" | "Pending" | "Approved" | "Rejected"
  >("Pending")
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const [rejectModalProduct, setRejectModalProduct] =
    useState<ProductItem | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const res = await authenticatedFetch(
        `${API_URL}/products/admin/all?limit=100`,
        {
          credentials: "include",
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to load products.")
      }
      const list = Array.isArray(json?.data?.products) ? json.data.products : []
      setProducts(list)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load products."
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const handleStatusChange = async (
    id: string,
    status: "Approved" | "Rejected",
    reason?: string
  ) => {
    setUpdatingId(id)
    try {
      const res = await authenticatedFetch(`${API_URL}/products/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status, rejectionReason: reason }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update status.")
      }

      setProducts((prev) =>
        prev.map((p) =>
          p._id === id
            ? {
                ...p,
                status,
                rejectionReason: status === "Rejected" ? reason || "" : "",
              }
            : p
        )
      )
      toast.success(`Product ${status.toLowerCase()} successfully.`)
      setRejectModalProduct(null)
      setRejectionReason("")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update status."
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const counts = useMemo(
    () => ({
      All: products.length,
      Pending: products.filter((p) => p.status === "Pending").length,
      Approved: products.filter((p) => p.status === "Approved").length,
      Rejected: products.filter((p) => p.status === "Rejected").length,
    }),
    [products]
  )

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesStatus =
        statusFilter === "All" ? true : p.status === statusFilter
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.creatorEmail || "").toLowerCase().includes(q) ||
        (p.creatorName || "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [products, search, statusFilter])

  return (
    <DashboardShell
      user={user}
      title="Product Approvals"
      subtitle="Review seller submissions before they appear on the marketplace"
    >
      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["Pending", "Approved", "Rejected", "All"] as const).map((tab) => {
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
            placeholder="Search product or seller..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading submissions...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No products found under &ldquo;{statusFilter}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const thumb = resolveImageUrl(product.thumbnail)
                  const isBusy = updatingId === product._id
                  return (
                    <tr key={product._id} className="hover:bg-slate-50/70">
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
                          <div>
                            <p className="max-w-[220px] truncate font-semibold text-slate-900">
                              {product.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {product.category} •{" "}
                              <span className="uppercase">
                                {product.fileType || "—"}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">
                          {product.creatorName || "Unknown"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {product.creatorEmail}
                        </p>
                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-900">
                        $
                        {Number(
                          product.discountPrice ?? product.regularPrice
                        ).toFixed(2)}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={product.status} />
                        {product.status === "Rejected" &&
                          product.rejectionReason && (
                            <p className="mt-1 max-w-[180px] truncate text-[11px] text-rose-600">
                              {product.rejectionReason}
                            </p>
                          )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {product.status !== "Approved" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusChange(product._id, "Approved")
                              }
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {isBusy ? "..." : "Approve"}
                            </button>
                          )}
                          {product.status !== "Rejected" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectModalProduct(product)
                                setRejectionReason("")
                              }}
                              className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">Reject Product</h3>
            <p className="mt-1 text-xs text-slate-500">
              Tell the seller why &ldquo;{rejectModalProduct.title}&rdquo; was
              rejected.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Missing preview screenshots or low-resolution thumbnail..."
              className="mt-3 w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalProduct(null)}
                className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === rejectModalProduct._id}
                onClick={() =>
                  handleStatusChange(
                    rejectModalProduct._id,
                    "Rejected",
                    rejectionReason
                  )
                }
                className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
