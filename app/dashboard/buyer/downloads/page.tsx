"use client"

import React, { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CalendarDays,
  Download,
  FileArchive,
  Loader2,
  Search,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"
import DashboardShell from "@/components/dashboard/DashboardShell"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface PurchasedOrder {
  _id: string
  productId: string
  title: string
  thumbnail?: string
  fileType?: string
  amount: number
  paymentStatus?: string
  status?: string
  isVerified?: boolean
  createdAt?: string
}

function formatDate(date?: string) {
  if (!date) return "Purchase date unavailable"
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return "Purchase date unavailable"
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount || 0))
}

export default function BuyerDownloadsPage() {
  const { data: session, isPending } = authClient.useSession()
  const [orders, setOrders] = useState<PurchasedOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const buyerEmail = session?.user?.email?.trim().toLowerCase()
  const buyerUser = {
    name: session?.user?.name || "Buyer Account",
    email: buyerEmail || "",
    role: "buyer" as const,
    image: session?.user?.image || undefined,
  }

  useEffect(() => {
    if (isPending) return
    if (!buyerEmail) {
      queueMicrotask(() => setLoading(false))
      return
    }

    let cancelled = false
    const loadDownloads = async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `${API_URL}/buyer/downloads?email=${encodeURIComponent(buyerEmail)}`,
          {
            credentials: "include",
            cache: "no-store",
            headers: { "X-User-Email": buyerEmail },
          }
        )
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(json?.message || "Failed to load downloads.")
        }
        if (!cancelled) {
          setOrders(Array.isArray(json?.data) ? json.data : [])
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Failed to load downloadable products."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDownloads()
    return () => {
      cancelled = true
    }
  }, [isPending, buyerEmail])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return orders
    return orders.filter(
      (order) =>
        order.title.toLowerCase().includes(query) ||
        (order.fileType || "").toLowerCase().includes(query)
    )
  }, [orders, search])

  const handleDownload = async (order: PurchasedOrder) => {
    if (!buyerEmail) return
    setDownloadingId(order.productId)

    try {
      const res = await fetch(
        `${API_URL}/buyer/downloads/${order.productId}`,
        {
          method: "GET",
          credentials: "include",
          headers: { "X-User-Email": buyerEmail },
        }
      )

      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json?.message || "Download failed.")
      }

      const blob = await res.blob()
      const disposition = res.headers.get("content-disposition")
      const serverFilename = disposition?.match(/filename="([^"]+)"/)?.[1]
      const objectUrl = URL.createObjectURL(blob)
      const anchor = document.createElement("a")
      anchor.href = objectUrl
      anchor.download =
        serverFilename ||
        `${order.title}.${(order.fileType || "file").replace(/^\./, "")}`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(objectUrl)
      toast.success("Your download has started.")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not download this file."
      )
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <DashboardShell
      user={buyerUser}
      title="My Downloads"
      subtitle="Access and download your purchased digital products"
    >
      {isPending || loading ? (
        <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0b3b42]" />
            <p className="mt-3 text-xs font-medium text-slate-500">
              Loading your purchased files...
            </p>
          </div>
        </div>
      ) : !buyerEmail ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Sign in to view your downloads
          </p>
          <Link
            href="/login?redirect=%2Fdashboard%2Fbuyer%2Fdownloads"
            className="mt-5 inline-flex rounded-lg bg-[#0b3b42] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Login
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Purchased Files
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {orders.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Ready to Download
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {orders.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Account Status
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#0b3b42]">
                <ShieldCheck className="h-4 w-4" />
                Verified Purchase
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Available Downloads
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredOrders.length}{" "}
                {filteredOrders.length === 1 ? "file" : "files"} available
              </p>
            </div>
            {orders.length > 0 && (
              <label className="relative block w-full sm:w-72">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search downloads..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-[#0b3b42]"
                />
              </label>
            )}
          </div>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">
                No downloadable purchases yet
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
                Completed purchases will appear here automatically after
                Stripe payment verification.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0b3b42] px-4 py-2.5 text-xs font-semibold text-white"
              >
                Browse Products
              </Link>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
              No downloads match “{search}”
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredOrders.map((order) => {
                const isDownloading = downloadingId === order.productId
                return (
                  <article
                    key={order._id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                      {order.thumbnail ? (
                        <Image
                          src={
                            order.thumbnail.startsWith("http")
                              ? order.thumbnail
                              : `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1$/, "") || "http://localhost:5000"}${order.thumbnail}`
                          }
                          alt={order.title}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <FileArchive className="h-10 w-10" />
                        </div>
                      )}
                      <span className="absolute top-3 right-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                        Verified
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="line-clamp-2 min-h-10 text-sm font-bold text-slate-900">
                        {order.title}
                      </h3>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-semibold uppercase">
                          <FileArchive className="h-3 w-3" />
                          {order.fileType || "file"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {formatDate(order.createdAt)}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrency(order.amount)}
                        </p>
                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={() => handleDownload(order)}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0b3b42] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#092f35] disabled:opacity-60"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {isDownloading ? "Downloading..." : "Download"}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
