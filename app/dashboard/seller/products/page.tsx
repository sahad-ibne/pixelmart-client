"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { toast } from "react-toastify"
import {
  CheckCircle2,
  Clock,
  Eye,
  FileArchive,
  Loader2,
  Plus,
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
  fileType?: string
  fileSize?: number | string
  status: "Pending" | "Approved" | "Rejected"
  rejectionReason?: string
  createdAt?: string
}

function formatBytes(size?: number | string): string {
  if (size === undefined || size === null || size === "") return "—"
  if (typeof size === "string" && Number.isNaN(Number(size))) return size
  const bytes = Number(size)
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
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
    "All" | "Pending" | "Approved" | "Rejected"
  >("All")

  useEffect(() => {
    if (sessionLoading) return
    const email = session?.user?.email
    if (!email) {
      setLoading(false)
      return
    }

    let cancelled = false
    const fetchProducts = async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `${API_URL}/products?creatorEmail=${encodeURIComponent(email)}&limit=100`,
          {
            credentials: "include",
            headers: { "X-User-Email": email },
          }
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
        statusFilter === "All" ? true : p.status === statusFilter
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
      Pending: products.filter((p) => p.status === "Pending").length,
      Approved: products.filter((p) => p.status === "Approved").length,
      Rejected: products.filter((p) => p.status === "Rejected").length,
    }),
    [products]
  )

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
          {(["All", "Pending", "Approved", "Rejected"] as const).map((tab) => {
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
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading your products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FileArchive className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              {products.length === 0
                ? "No products submitted yet"
                : "No matching products"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {products.length === 0
                ? "Upload your first digital product to send it for Admin approval."
                : "Try changing the status filter or search keyword."}
            </p>
            {products.length === 0 && (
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
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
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
                            {product.status === "Rejected" &&
                              product.rejectionReason && (
                                <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-rose-600">
                                  Reason: {product.rejectionReason}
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

                      <td className="px-4 py-3 text-slate-600">
                        <span className="font-medium uppercase">
                          {product.fileType || "—"}
                        </span>{" "}
                        <span className="text-slate-400">
                          • {formatBytes(product.fileSize)}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={product.status} />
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
                          href={`/products/${product._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </Link>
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
