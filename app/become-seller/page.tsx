"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  Clock,
  Send,
  ShieldAlert,
  Store,
  XCircle,
} from "lucide-react"
import { authenticatedFetch } from "@/lib/authenticated-fetch"

type AppStatus = "Pending" | "Approved" | "Rejected"

interface SellerApplicationRecord {
  _id: string
  storeName: string
  storeDescription: string
  phone: string
  country: string
  portfolioUrl?: string
  categories?: string[]
  status: AppStatus
  rejectionReason?: string
  updatedAt?: string
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

const CATEGORY_OPTIONS = [
  "UI Kits",
  "Templates",
  "3D Assets",
  "Graphics",
  "Icons",
  "Fonts",
]

export default function BecomeSellerPage() {
  const [application, setApplication] =
    useState<SellerApplicationRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [storeName, setStoreName] = useState("")
  const [storeDescription, setStoreDescription] = useState("")
  const [phone, setPhone] = useState("")
  const [country, setCountry] = useState("Bangladesh")
  const [portfolioUrl, setPortfolioUrl] = useState("")
  const [categories, setCategories] = useState<string[]>(["UI Kits"])

  useEffect(() => {
    let active = true
    const fetchStatus = async () => {
      try {
        const res = await authenticatedFetch(`${API_URL}/seller-applications/me`, {
          credentials: "include",
        })
        if (res.status === 401) {
          if (active) setError("Please log in as a buyer to apply.")
          return
        }
        if (res.ok) {
          const json = await res.json()
          if (active && json?.data) {
            setApplication(json.data)
          }
        }
      } catch (requestError) {
        if (
          active &&
          requestError instanceof Error &&
          requestError.message === "Please sign in to continue."
        ) {
          setError("Please log in as a buyer to apply.")
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchStatus()
    return () => {
      active = false
    }
  }, [])

  const toggleCategory = (cat: string) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await authenticatedFetch(`${API_URL}/seller-applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          storeName,
          storeDescription,
          phone,
          country,
          portfolioUrl,
          categories,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(json?.message || "Could not submit seller application.")
      }
      setApplication(json.data)
      setSuccess("Application submitted! Status is now Pending admin review.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.")
    } finally {
      setSubmitting(false)
    }
  }

  const canResubmit = !application || application.status === "Rejected"

  return (
    <div className="min-h-screen bg-[#f7f7f2] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0b3b42] text-amber-300">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                Become a Seller
              </h1>
              <p className="text-sm text-slate-500">
                Submit your store details for admin approval to unlock the
                Seller Dashboard.
              </p>
            </div>
          </div>

          {!loading && application && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">
                    Latest Application
                  </p>
                  <p className="text-base font-bold text-slate-900">
                    {application.storeName}
                  </p>
                </div>

                {application.status === "Pending" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                    <Clock className="h-3.5 w-3.5" /> Pending
                  </span>
                )}
                {application.status === "Approved" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                  </span>
                )}
                {application.status === "Rejected" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                    <XCircle className="h-3.5 w-3.5" /> Rejected
                  </span>
                )}
              </div>

              {application.status === "Rejected" &&
                application.rejectionReason && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Reason: {application.rejectionReason}</span>
                  </div>
                )}

              {application.status === "Approved" && (
                <div className="mt-3">
                  <Link
                    href="/dashboard/seller"
                    className="inline-flex rounded-xl bg-[#0b3b42] px-4 py-2 text-xs font-bold text-white hover:bg-[#092f35]"
                  >
                    Go to Seller Dashboard
                  </Link>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {success}
            </div>
          )}

          {canResubmit && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. PixelForge Studio"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Country / Region *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Portfolio / Behance / Dribbble URL
                  </label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Primary Categories
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CATEGORY_OPTIONS.map((cat) => {
                    const active = categories.includes(cat)
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#0b3b42] text-white"
                            : "border border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Store Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  placeholder="Describe the digital assets you plan to sell and your experience..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#092f35] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Submit Seller Application"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
