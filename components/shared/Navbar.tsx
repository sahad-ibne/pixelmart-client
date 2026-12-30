"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  Sparkles,
} from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"
import Image from "next/image"
import {
  DashboardRole,
  fetchDashboardRole,
  getDashboardHref,
} from "@/lib/dashboard-role"

function UserAvatar({
  imageUrl,
  name,
  sizeClass,
  size,
}: {
  imageUrl?: string | null
  name?: string | null
  sizeClass: string
  size: number
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const initial = name?.trim().charAt(0).toUpperCase() || "U"

  if (imageUrl && !imageFailed) {
    return (
      <Image
        src={imageUrl}
        alt={name ? `${name}'s profile photo` : "User profile photo"}
        className={`${sizeClass} rounded-full border border-slate-200 object-cover`}
        height={size}
        width={size}
        onError={() => setImageFailed(true)}
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={name ? `${name}'s profile photo` : "User profile photo"}
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-[#0b3b42] text-sm font-semibold text-amber-300`}
    >
      {initial}
    </div>
  )
}

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [role, setRole] = useState<DashboardRole | null>(null)
  const [roleLoading, setRoleLoading] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const user = session?.user
  const isAuthenticated = Boolean(user) && !loggingOut
  const fallbackRole = (user as (typeof user & { role?: string }) | undefined)
    ?.role

  // Fetch app-level role from backend users collection
  useEffect(() => {
    const email = user?.email
    if (!email) {
      return
    }

    let cancelled = false
    const fetchRole = async () => {
      setRoleLoading(true)
      fetchDashboardRole(email, fallbackRole)
        .then((fetchedRole) => {
          if (!cancelled) setRole(fetchedRole)
        })
        .finally(() => {
          if (!cancelled) setRoleLoading(false)
        })
    }

    fetchRole()
    return () => {
      cancelled = true
    }
  }, [user?.email, fallbackRole])

  // Hide global navbar inside dashboard routes
  if (pathname.startsWith("/dashboard")) {
    return null
  }

  const handleLogout = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    setLoggingOut(true)
    try {
      await authClient.signOut()
      setRole(null)
      toast.success("Logged out successfully.")
      router.replace("/signin")
      router.refresh()
    } catch {
      toast.error("Failed to logout. Please try again.")
    } finally {
      setLoggingOut(false)
    }
  }

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Explore Products", href: "/products" },
    { label: "AI Assistant", href: "/assistant" },
    { label: "Become a Seller", href: "/become-seller" },
  ]

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)

  const dashboardHref = getDashboardHref(role)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo & Brand Name */}
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#0b3b42]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300 shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span>
            Pixel<span className="text-amber-500">Mart</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                isActive(link.href)
                  ? "bg-[#0b3b42]/10 text-[#0b3b42]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isPending || (isAuthenticated && roleLoading) ? (
            <div className="h-9 w-36 animate-pulse rounded-lg bg-slate-200/70" />
          ) : isAuthenticated && user ? (
            <>
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0b3b42]/20 bg-[#0b3b42]/5 px-3.5 py-2 text-sm font-semibold text-[#0b3b42] transition hover:bg-[#0b3b42] hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>

              <div className="flex items-center gap-2 pl-1">
                <UserAvatar
                  key={user.image || "no-image"}
                  imageUrl={user.image}
                  name={user.name}
                  sizeClass="h-9 w-9"
                  size={36}
                />

                <Link
                  href="/signin"
                  onClick={handleLogout}
                  aria-disabled={loggingOut}
                  tabIndex={loggingOut ? -1 : undefined}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? "..." : "Logout"}</span>
                </Link>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/signin"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b42] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#092f35]"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Register</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive(link.href)
                    ? "bg-[#0b3b42]/10 text-[#0b3b42]"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4">
            {isPending || (isAuthenticated && roleLoading) ? (
              <div className="h-10 w-full animate-pulse rounded-lg bg-slate-200/70" />
            ) : isAuthenticated && user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-1">
                  <UserAvatar
                    key={user.image || "no-image"}
                    imageUrl={user.image}
                    name={user.name}
                    sizeClass="h-10 w-10"
                    size={40}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name || "PixelMart User"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {role ? `${role} Account` : user.email}
                    </p>
                  </div>
                </div>

                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#0b3b42]/20 bg-[#0b3b42]/5 py-2.5 text-sm font-semibold text-[#0b3b42] transition hover:bg-[#0b3b42] hover:text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>

                <Link
                  href="/signin"
                  onClick={(event) => {
                    setMobileOpen(false)
                    void handleLogout(event)
                  }}
                  aria-disabled={loggingOut}
                  tabIndex={loggingOut ? -1 : undefined}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/signin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-lg bg-[#0b3b42] py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
