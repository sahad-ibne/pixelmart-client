"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BarChart3,
  ClipboardCheck,
  CreditCard,
  DollarSign,
  Download,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PlusCircle,
  ShoppingBag,
  Star,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react"
import Image from "next/image"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"

export type DashboardRole = "buyer" | "seller" | "admin"

export interface DashboardUser {
  name: string
  email: string
  role: DashboardRole
  image?: string
  status?: "Active" | "Blocked"
}

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const NAV_BY_ROLE: Record<DashboardRole, NavItem[]> = {
  buyer: [
    { label: "Overview", href: "/dashboard/buyer", icon: LayoutDashboard },
    {
      label: "My Downloads",
      href: "/dashboard/buyer/downloads",
      icon: Download,
    },
    {
      label: "My Purchases",
      href: "/dashboard/buyer/orders",
      icon: ShoppingBag,
    },
    { label: "My Reviews", href: "/dashboard/buyer/reviews", icon: Star },
    { label: "Profile", href: "/dashboard/buyer/profile", icon: UserCog },
  ],
  seller: [
    { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
    {
      label: "Add Product",
      href: "/dashboard/seller/products/add",
      icon: PlusCircle,
    },
    {
      label: "My Products",
      href: "/dashboard/seller/products",
      icon: Package,
    },
    { label: "Sales", href: "/dashboard/seller/sales", icon: BarChart3 },
    {
      label: "Earnings",
      href: "/dashboard/seller/earnings",
      icon: DollarSign,
    },
    {
      label: "Reviews",
      href: "/dashboard/seller/reviews",
      icon: MessageSquare,
    },
    { label: "Profile", href: "/dashboard/seller/profile", icon: UserCog },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    {
      label: "Seller Applications",
      href: "/dashboard/admin/sellers",
      icon: UserCheck,
    },
    {
      label: "Products",
      href: "/dashboard/admin/products",
      icon: FolderKanban,
    },
    {
      label: "Orders",
      href: "/dashboard/admin/orders",
      icon: ClipboardCheck,
    },
    {
      label: "Payments",
      href: "/dashboard/admin/payments",
      icon: CreditCard,
    },
    {
      label: "Reviews",
      href: "/dashboard/admin/reviews",
      icon: MessageSquare,
    },
  ],
}

export default function DashboardShell({
  user,
  title,
  subtitle,
  headerAction,
  onSignOut,
  isBlocked,
  children,
}: {
  user: DashboardUser
  title: string
  subtitle?: string
  headerAction?: React.ReactNode
  onSignOut?: () => Promise<void> | void
  isBlocked?: boolean
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [accountBlocked, setAccountBlocked] = useState(
    isBlocked ?? user.status === "Blocked"
  )
  const [syncedProfile, setSyncedProfile] = useState<{
    email: string
    name?: string
    image?: string
  } | null>(null)
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)

  const displayName =
    (syncedProfile?.email === user.email ? syncedProfile.name : undefined) ||
    user.name
  const rawDisplayImage =
    syncedProfile?.email === user.email && syncedProfile.image !== undefined
      ? syncedProfile.image
      : user.image
  const displayImage =
    rawDisplayImage && rawDisplayImage !== failedImageUrl
      ? rawDisplayImage
      : undefined

  useEffect(() => {
    const email = user.email?.trim()
    if (!email) {
      return
    }

    let cancelled = false
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

    const checkAccountProfile = () => {
      authenticatedFetch(`${apiUrl}/users/email/${encodeURIComponent(email)}`, {
        credentials: "include",
        cache: "no-store",
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((json) => {
          if (cancelled || !json) return
          const account = json?.data || json
          if (typeof isBlocked !== "boolean" && !user.status) {
            setAccountBlocked(
              account?.accountStatus === "blocked" ||
                account?.status === "Blocked"
            )
          }
          if (account && typeof account === "object") {
            setSyncedProfile({
              email: user.email,
              name:
                typeof account.name === "string" && account.name.trim()
                  ? account.name.trim()
                  : undefined,
              image:
                typeof account.image === "string"
                  ? account.image.trim()
                  : typeof account.avatar === "string"
                    ? account.avatar.trim()
                    : undefined,
            })
          }
        })
        .catch(() => {
          if (!cancelled && typeof isBlocked !== "boolean" && !user.status) {
            setAccountBlocked(false)
          }
        })
    }

    const handleProfileUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ name?: string; avatar?: string; image?: string }>
      ).detail
      if (!detail || cancelled) return
      setSyncedProfile({
        email: user.email,
        name:
          typeof detail.name === "string" && detail.name.trim()
            ? detail.name.trim()
            : undefined,
        image:
          typeof detail.avatar === "string"
            ? detail.avatar.trim()
            : typeof detail.image === "string"
              ? detail.image.trim()
              : undefined,
      })
      setFailedImageUrl(null)
    }

    checkAccountProfile()
    const intervalId = window.setInterval(checkAccountProfile, 10_000)
    window.addEventListener("focus", checkAccountProfile)
    window.addEventListener("pixelmart:profile-updated", handleProfileUpdated)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.removeEventListener("focus", checkAccountProfile)
      window.removeEventListener(
        "pixelmart:profile-updated",
        handleProfileUpdated
      )
    }
  }, [isBlocked, user.email, user.status])

  const navItems = useMemo(() => NAV_BY_ROLE[user.role], [user.role])
  const knownBlocked =
    typeof isBlocked === "boolean"
      ? isBlocked
      : user.status === "Blocked"

  const activeItem = useMemo(() => {
    const sorted = [...navItems].sort((a, b) => b.href.length - a.href.length)
    return sorted.find((item) => pathname === item.href) || navItems[0]
  }, [navItems, pathname])

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      if (onSignOut) {
        await onSignOut()
      } else {
        await authClient.signOut()
        router.replace("/signin")
        router.refresh()
      }
    } finally {
      setSigningOut(false)
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#1b1f24] text-slate-300">
      {/* Brand Header */}
      <div className="border-b border-white/10 px-4 py-4">
        <div className="flex items-center justify-between">
          <Link
            href={`/dashboard/${user.role}`}
            onClick={(e) => {
              e.preventDefault()
              router.push(`/dashboard/${user.role}`)
              setMobileOpen(false)
            }}
            className="flex items-center gap-2.5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300 ring-1 ring-white/15">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-lg font-black tracking-tight text-white">
                Pixel<span className="text-amber-400">Mart</span>
              </span>
              <span className="mt-0.5 block text-[9px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                {user.role} workspace
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 text-[9px] font-bold tracking-[0.18em] text-slate-500 uppercase">
          Navigation
        </p>

        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-[#0b3b42] text-white shadow-xs ring-1 ring-teal-400/25"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-amber-300" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom Profile + Sign Out */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2.5 ring-1 ring-white/[0.06]">
          {displayImage ? (
            <Image
              key={displayImage}
              width={36}
              height={36}
              src={displayImage}
              alt={displayName}
              unoptimized
              onError={() => setFailedImageUrl(displayImage)}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/15"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b3b42] text-xs font-bold text-amber-300 ring-1 ring-white/15">
              {(displayName || user.email || "U").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-slate-400">{user.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-50 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden h-[100dvh] w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Backdrop"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          <div className="relative z-10 h-full w-64 max-w-[80vw]">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex h-[100dvh] min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                  <span className="capitalize">{user.role}</span>
                  <span>/</span>
                  <span className="truncate text-slate-700">
                    {activeItem?.label}
                  </span>
                </div>
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {subtitle && (
                <span className="hidden text-xs text-slate-500 xl:inline">
                  {subtitle}
                </span>
              )}
              {headerAction}
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Home className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Home</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          {knownBlocked || accountBlocked ? (
            <div className="flex min-h-[calc(100dvh-8rem)] items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
                <h1 className="text-lg font-bold text-rose-700">
                  Account Blocked
                </h1>
                <p className="mt-2 text-xs text-slate-600">
                  Your account has been suspended by an Administrator.
                  Purchasing, selling, uploading, and dashboard access are
                  disabled until your account is unblocked.
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full">{children}</div>
          )}
        </main>
      </div>
    </div>
  )
}
