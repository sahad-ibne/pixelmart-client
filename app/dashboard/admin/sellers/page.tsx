"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
  X,
  XCircle,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

type ApplicationStatus = "Pending" | "Approved" | "Rejected"

interface ApplicantSummary {
  _id: string
  name: string
  email: string
  image?: string
  role: string
  accountStatus: "Active" | "Blocked"
}

interface SellerApplicationItem {
  _id: string
  userId: string
  userEmail: string
  userName: string
  storeName: string
  storeDescription: string
  phone: string
  country: string
  portfolioUrl?: string
  categories?: string[]
  status: ApplicationStatus
  rejectionReason?: string
  reviewedBy?: string
  reviewedAt?: string
  createdAt?: string
  updatedAt?: string
  applicant?: ApplicantSummary | null
}

function formatDate(dateStr?: string) {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatDateTime(dateStr?: string) {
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

function getSafeExternalUrl(url?: string): string | null {
  if (!url?.trim()) return null
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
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

export default function AdminSellerApplicationsPage() {
  const { data: session } = authClient.useSession()

  const adminUser = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [applications, setApplications] = useState<SellerApplicationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>(
    "Pending"
  )
  const [busyId, setBusyId] = useState<string | null>(null)

  // Review / Reject modal states
  const [selectedApp, setSelectedApp] = useState<SellerApplicationItem | null>(
    null
  )
  const [rejectTarget, setRejectTarget] =
    useState<SellerApplicationItem | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")

  const loadApplications = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)

    try {
      const res = await authenticatedFetch(`${API_URL}/seller-applications`, {
        credentials: "include",
        cache: "no-store",
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          json?.message || "Failed to load seller applications."
        )
      }
      setApplications(Array.isArray(json?.data) ? json.data : [])
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not load seller applications."
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const fetchInitial = async () => {
      try {
        const res = await authenticatedFetch(`${API_URL}/seller-applications`, {
          credentials: "include",
          cache: "no-store",
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(
            json?.message || "Failed to load seller applications."
          )
        }
        if (!cancelled) {
          setApplications(Array.isArray(json?.data) ? json.data : [])
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Could not load seller applications."
          setError(message)
          toast.error(message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchInitial()
    return () => {
      cancelled = true
    }
  }, [])

  const counts = useMemo(
    () => ({
      All: applications.length,
      Pending: applications.filter((a) => a.status === "Pending").length,
      Approved: applications.filter((a) => a.status === "Approved").length,
      Rejected: applications.filter((a) => a.status === "Rejected").length,
    }),
    [applications]
  )

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesStatus =
        statusFilter === "All" ? true : app.status === statusFilter
      if (!matchesStatus) return false
      if (!q) return true

      const cats = (app.categories || []).join(" ").toLowerCase()
      return (
        app.storeName.toLowerCase().includes(q) ||
        app.userName.toLowerCase().includes(q) ||
        app.userEmail.toLowerCase().includes(q) ||
        app.country.toLowerCase().includes(q) ||
        cats.includes(q)
      )
    })
  }, [applications, statusFilter, search])

  const handleReview = async (
    app: SellerApplicationItem,
    decision: "Approved" | "Rejected",
    reason?: string
  ) => {
    if (decision === "Rejected" && !reason?.trim()) {
      toast.error("Please enter a reason before rejecting this application.")
      return
    }

    setBusyId(app._id)
    try {
      const res = await authenticatedFetch(
        `${API_URL}/seller-applications/${app._id}/review`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: decision,
            ...(decision === "Rejected"
              ? { rejectionReason: reason?.trim() }
              : {}),
          }),
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to review application.")
      }

      const updated: SellerApplicationItem = json.data
      setApplications((prev) =>
        prev.map((item) =>
          item._id === app._id
            ? {
                ...item,
                ...updated,
                applicant: updated.applicant ?? item.applicant,
              }
            : item
        )
      )

      if (selectedApp?._id === app._id) {
        setSelectedApp((prev) =>
          prev
            ? {
                ...prev,
                ...updated,
                applicant: updated.applicant ?? prev.applicant,
              }
            : null
        )
      }

      if (decision === "Approved") {
        toast.success(
          `${app.storeName} approved! ${app.userName}'s role is now Seller.`
        )
      } else {
        toast.success(`${app.storeName} application rejected.`)
      }

      setRejectTarget(null)
      setRejectionReason("")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not process decision."
      )
    } finally {
      setBusyId(null)
    }
  }

  const openRejectModal = (app: SellerApplicationItem) => {
    setRejectTarget(app)
    setRejectionReason(app.rejectionReason || "")
  }

  const safePortfolioUrl = getSafeExternalUrl(selectedApp?.portfolioUrl)

  return (
    <DashboardShell
      user={adminUser}
      title="Seller Applications"
      subtitle="Review creator store requests and approve qualified Buyers to become Sellers"
      headerAction={
        <button
          type="button"
          onClick={() => void loadApplications(true)}
          disabled={refreshing}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {/* KPI Strip */}
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Applications</span>
            <Store className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{counts.All}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {counts.Pending}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Approved Sellers</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {counts.Approved}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rejected</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-700">
            {counts.Rejected}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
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

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search store, applicant, country..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
          />
        </div>
      </div>

      {/* Table / Empty / Error */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">
              Loading seller applications...
            </p>
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-bold text-rose-800">
              Could not load seller applications
            </p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadApplications(false)}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b3b42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092f35]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Store className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              {applications.length === 0
                ? "No seller applications submitted yet"
                : `No ${statusFilter === "All" ? "" : statusFilter.toLowerCase() + " "}applications found`}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {applications.length === 0
                ? "When Buyers apply through Become a Seller, their store requests will appear here for approval."
                : "Try selecting a different status tab or clearing your search."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Store Details</th>
                  <th className="px-4 py-3">Categories</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApplications.map((app) => {
                  const isBusy = busyId === app._id
                  const displayName = app.applicant?.name || app.userName
                  const displayEmail = app.applicant?.email || app.userEmail
                  const avatar = app.applicant?.image
                  const currentRole = app.applicant?.role || "Buyer"
                  const isBlocked = app.applicant?.accountStatus === "Blocked"

                  return (
                    <tr key={app._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {avatar ? (
                            <Image
                              src={avatar}
                              alt={displayName}
                              width={36}
                              height={36}
                              unoptimized
                              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b3b42]/10 text-xs font-bold text-[#0b3b42]">
                              {displayName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate font-semibold text-slate-900">
                                {displayName}
                              </p>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 capitalize">
                                {currentRole}
                              </span>
                              {isBlocked && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                  <Ban className="h-2.5 w-2.5" />
                                  Blocked
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-slate-500">
                              {displayEmail}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {app.storeName}
                        </p>
                        <p className="mt-0.5 max-w-[230px] truncate text-[11px] text-slate-500">
                          {app.storeDescription}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {app.country} • {app.phone}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        {app.categories && app.categories.length > 0 ? (
                          <div className="flex max-w-[200px] flex-wrap gap-1">
                            {app.categories.slice(0, 3).map((cat) => (
                              <span
                                key={cat}
                                className="rounded-full bg-[#0b3b42]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0b3b42]"
                              >
                                {cat}
                              </span>
                            ))}
                            {app.categories.length > 3 && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                +{app.categories.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-slate-500">
                        {formatDate(app.createdAt)}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={app.status} />
                        {app.status === "Rejected" && app.rejectionReason && (
                          <p className="mt-1 max-w-[180px] truncate text-[11px] text-rose-600">
                            {app.rejectionReason}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Review</span>
                          </button>

                          {app.status !== "Approved" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleReview(app, "Approved")}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {isBusy ? "..." : "Approve"}
                            </button>
                          )}

                          {app.status === "Pending" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openRejectModal(app)}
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

      {/* Full Application Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedApp.storeName}
                  </h3>
                  <StatusBadge status={selectedApp.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Submitted {formatDateTime(selectedApp.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close review modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-xs">
              {/* Applicant Info */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="mb-3 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                  Applicant Information
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-slate-500">Full Name</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {selectedApp.applicant?.name || selectedApp.userName}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Current Role & Status</p>
                    <p className="mt-0.5 font-semibold text-slate-900 capitalize">
                      {selectedApp.applicant?.role || "Buyer"} •{" "}
                      <span
                        className={
                          selectedApp.applicant?.accountStatus === "Blocked"
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }
                      >
                        {selectedApp.applicant?.accountStatus || "Active"}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {selectedApp.applicant?.email || selectedApp.userEmail}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{selectedApp.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{selectedApp.country}</span>
                  </div>
                  {safePortfolioUrl && (
                    <a
                      href={safePortfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0b3b42] hover:underline"
                    >
                      <span>View Portfolio</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Store Description & Categories */}
              <div>
                <p className="mb-1.5 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                  Store Description
                </p>
                <p className="rounded-xl border border-slate-200 bg-white p-3.5 leading-relaxed whitespace-pre-line text-slate-700">
                  {selectedApp.storeDescription}
                </p>
              </div>

              {selectedApp.categories && selectedApp.categories.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                    Primary Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApp.categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full bg-[#0b3b42]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0b3b42]"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Prior Review Audit Info */}
              {selectedApp.reviewedAt && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-semibold text-slate-700">
                    Reviewed by{" "}
                    <span className="text-slate-900">
                      {selectedApp.reviewedBy || "Admin"}
                    </span>{" "}
                    on {formatDateTime(selectedApp.reviewedAt)}
                  </p>
                  {selectedApp.status === "Rejected" &&
                    selectedApp.rejectionReason && (
                      <p className="mt-1.5 text-rose-700">
                        Reason: {selectedApp.rejectionReason}
                      </p>
                    )}
                </div>
              )}

              {selectedApp.status !== "Approved" && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Approving this application automatically updates the
                    user&apos;s role to <strong>Seller</strong> and unlocks
                    Seller Dashboard features.
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>

              {selectedApp.status === "Pending" && (
                <button
                  type="button"
                  disabled={busyId === selectedApp._id}
                  onClick={() => openRejectModal(selectedApp)}
                  className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  Reject
                </button>
              )}

              {selectedApp.status !== "Approved" && (
                <button
                  type="button"
                  disabled={busyId === selectedApp._id}
                  onClick={() => void handleReview(selectedApp, "Approved")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyId === selectedApp._id && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Approve &amp; Promote to Seller</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Reject Seller Application
              </h3>
              <button
                type="button"
                disabled={busyId === rejectTarget._id}
                onClick={() => setRejectTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Provide a clear reason for rejecting{" "}
              <strong className="text-slate-900">
                {rejectTarget.storeName}
              </strong>
              . The applicant will see this on the Become a Seller page and
              their role will remain <strong>Buyer</strong>.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Please include a working portfolio link and more details about the assets you plan to sell."
              className="mt-3 w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId === rejectTarget._id}
                onClick={() => setRejectTarget(null)}
                className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget._id}
                onClick={() =>
                  void handleReview(rejectTarget, "Rejected", rejectionReason)
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === rejectTarget._id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Confirm Reject</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
