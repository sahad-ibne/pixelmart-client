"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Store,
  User,
} from "lucide-react"

export type UserRole = "buyer" | "seller"

export interface ProfileUser {
  _id?: string
  name: string
  email: string
  role: UserRole
  status?: "Active" | "Suspended" | "Pending" | string
  avatar?: string
  image?: string
  phone?: string
  bio?: string
  storeName?: string
  website?: string
  location?: string
}

export interface SellerApprovedProduct {
  _id: string
  title: string
  category: string
  thumbnail?: string
  regularPrice: number
  discountPrice?: number
  averageRating?: number
}

interface ProfileManagerProps {
  mode: UserRole
  apiUrl?: string
  token?: string
  initialUser?: ProfileUser | null
  approvedProducts?: SellerApprovedProduct[]
  onSaved?: (updatedUser: ProfileUser) => void
}

const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

export default function ProfileManager({
  mode,
  apiUrl = DEFAULT_API_URL,
  token,
  initialUser = null,
  approvedProducts = [],
  onSaved,
}: ProfileManagerProps) {
  const { data: session, refetch: refetchSession } = authClient.useSession()
  const [user, setUser] = useState<ProfileUser | null>(initialUser)
  const [products, setProducts] =
    useState<SellerApprovedProduct[]>(approvedProducts)
  const [loading, setLoading] = useState(!initialUser)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  const [name, setName] = useState(initialUser?.name || "")
  const [avatar, setAvatar] = useState(initialUser?.avatar || "")
  const [phone, setPhone] = useState(initialUser?.phone || "")
  const [bio, setBio] = useState(initialUser?.bio || "")
  const [storeName, setStoreName] = useState(initialUser?.storeName || "")
  const [website, setWebsite] = useState(initialUser?.website || "")
  const [location, setLocation] = useState(initialUser?.location || "")
  const [imgError, setImgError] = useState(false)

  const syncForm = (profile: ProfileUser) => {
    setUser(profile)
    setName(profile.name || "")
    setAvatar(profile.avatar || profile.image || "")
    setPhone(profile.phone || "")
    setBio(profile.bio || "")
    setStoreName(profile.storeName || "")
    setWebsite(profile.website || "")
    setLocation(profile.location || "")
    setImgError(false)
  }

  useEffect(() => {
    if (initialUser) {
      return
    }

    let cancelled = false
    const loadProfile = async () => {
      setLoading(true)
      try {
        const headers: HeadersInit = {}
        if (token) headers.Authorization = `Bearer ${token}`

        const res = await authenticatedFetch("/api/profile", {
          headers,
          credentials: "include",
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) {
          throw new Error(json?.message || "Could not load profile.")
        }
        const profile: ProfileUser | undefined = json?.data?.user || json?.data
        if (!profile) throw new Error("Profile was not found.")

        if (!cancelled) {
          syncForm(profile)

          if (mode === "seller" && profile.email) {
            const prodRes = await fetch(
              `${apiUrl}/products?creatorEmail=${encodeURIComponent(
                profile.email
              )}&status=Approved&limit=12`,
              { credentials: "include" }
            )
            if (prodRes.ok) {
              const prodJson = await prodRes.json()
              const list =
                prodJson?.data?.products ||
                (Array.isArray(prodJson?.data) ? prodJson.data : [])
              if (!cancelled) setProducts(list)
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            type: "error",
            message:
              err instanceof Error ? err.message : "Failed to load profile.",
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProfile()
    return () => {
      cancelled = true
    }
  }, [apiUrl, initialUser, mode, token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)

    try {
      // Strictly permitted fields only; role and status are never sent.
      const payload: Record<string, string> = {
        name: name.trim(),
        image: avatar.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      }

      if (mode === "seller") {
        payload.storeName = storeName.trim()
        payload.website = website.trim()
        payload.location = location.trim()
      }

      const headers: HeadersInit = {
        "Content-Type": "application/json",
      }
      if (token) headers.Authorization = `Bearer ${token}`

      const res = await authenticatedFetch("/api/profile", {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify(payload),
      })

      const json = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update profile.")
      }

      const updated: ProfileUser | undefined = json?.data?.user || json?.data
      if (!updated) throw new Error("Server returned no updated profile.")

      syncForm(updated)
      window.dispatchEvent(
        new CustomEvent("pixelmart:profile-updated", { detail: updated })
      )

      // Keep Better Auth session name/image in sync so non-profile pages and Navbar stay fresh
      try {
        await authClient.updateUser({
          name: updated.name,
          image: updated.avatar || updated.image || undefined,
        })
        await refetchSession()
      } catch {
        // Live DB profile sync in DashboardShell still reflects the updated values.
      }

      onSaved?.(updated)
      setFeedback({
        type: "success",
        message: "Profile updated successfully.",
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Update failed.",
      })
    } finally {
      setSaving(false)
    }
  }

  const effectiveRole = user?.role || mode
  const dashboardUser = {
    name:
      user?.name ||
      session?.user?.name ||
      `${mode.charAt(0).toUpperCase()}${mode.slice(1)} Account`,
    email: user?.email || session?.user?.email || "",
    role: mode,
    image: user?.avatar || user?.image || session?.user?.image || undefined,
    ...(user?.status === "Blocked" ? { status: "Blocked" as const } : {}),
  }
  const initials = (name || user?.email || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <DashboardShell
      user={dashboardUser}
      title={`${mode.charAt(0).toUpperCase()}${mode.slice(1)} Profile`}
      subtitle="Manage your account and profile information"
    >
      {loading ? (
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0b3b42] text-lg font-black text-white">
                  {avatar && !imgError ? (
                    <Image
                      src={avatar}
                      alt={name || "Profile avatar"}
                      fill
                      sizes="64px"
                      onError={() => setImgError(true)}
                      className="object-cover"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
                      {name || "Unnamed User"}
                    </h1>
                    <span className="rounded-full bg-[#0b3b42]/10 px-2.5 py-0.5 text-xs font-bold text-[#0b3b42] uppercase">
                      {effectiveRole}
                    </span>
                    {user?.status && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {user.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
                </div>
              </div>

              {mode === "seller" && user?._id && (
                <Link
                  href={`/creators/${user._id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#0b3b42] transition hover:bg-slate-50"
                >
                  <span>Public Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Editable Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <User className="h-4 w-4 text-[#0b3b42]" />
              <h2 className="text-base font-black text-slate-900">
                Profile Information
              </h2>
            </div>

            {feedback && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  Email (Locked)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Camera className="h-3.5 w-3.5 text-slate-400" />
                  Profile Image URL
                </label>
                <input
                  type="url"
                  value={avatar}
                  onChange={(e) => {
                    setAvatar(e.target.value)
                    setImgError(false)
                  }}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1XXX-XXXXXX"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                />
              </div>

              {mode === "seller" && (
                <>
                  <div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Store className="h-3.5 w-3.5 text-slate-400" />
                      Store / Brand Name
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Portfolio / Website
                    </label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://yourportfolio.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">
                      Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Chattogram, Bangladesh"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">Bio</label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others a bit about yourself..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b42]"
                />
              </div>

              {/* Read-only Role & Account Status */}
              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Role (Read-only)
                </label>
                <input
                  type="text"
                  disabled
                  value={effectiveRole}
                  className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 capitalize"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Account Status (Read-only)
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.status || "Active"}
                  className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#092f35] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>

          {/* Seller Public Profile & Approved Products */}
          {mode === "seller" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    Public Profile & Approved Listings
                  </h2>
                  <p className="text-xs text-slate-500">
                    {storeName || name || "Seller"} • {location || "Global"}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  {products.length} Approved
                </span>
              </div>

              {bio && (
                <p className="mt-4 text-sm leading-6 text-slate-600">{bio}</p>
              )}

              {products.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No approved products published yet.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((item) => {
                    const price =
                      typeof item.discountPrice === "number" &&
                      item.discountPrice < item.regularPrice
                        ? item.discountPrice
                        : item.regularPrice

                    return (
                      <Link
                        key={item._id}
                        href={`/products/${item._id}`}
                        className="group overflow-hidden rounded-xl border border-slate-200 transition hover:border-[#0b3b42]/40"
                      >
                        <div className="relative aspect-[16/10] bg-slate-100">
                          {item.thumbnail && (
                            <Image
                              src={item.thumbnail}
                              alt={item.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 33vw"
                              className="object-cover transition group-hover:scale-105"
                            />
                          )}
                        </div>
                        <div className="p-3.5">
                          <p className="text-[11px] font-bold text-[#0b5a63]">
                            {item.category}
                          </p>
                          <h3 className="mt-0.5 line-clamp-1 text-sm font-bold text-slate-900">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-sm font-black text-[#0b3b42]">
                            ${Number(price).toFixed(2)}
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
