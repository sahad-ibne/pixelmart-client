"use client"

import React, { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { fetchDashboardRole, getDashboardHref } from "@/lib/dashboard-role"

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    let cancelled = false

    const verifyDashboard = async () => {
      const session = await authClient.getSession()
      const sessionUser = session?.data?.user

      if (!sessionUser) {
        router.replace(`/signin?redirect=${encodeURIComponent(pathname)}`)
        return
      }

      const role = await fetchDashboardRole(
        sessionUser.email,
        (sessionUser as typeof sessionUser & { role?: string }).role
      )
      if (cancelled) return

      const dashboardHref = getDashboardHref(role)
      if (pathname !== dashboardHref && !pathname.startsWith(`${dashboardHref}/`)) {
        router.replace(dashboardHref)
        return
      }

      setAuthorized(true)
    }

    verifyDashboard()
    return () => {
      cancelled = true
    }
  }, [pathname, router])

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying session...
      </div>
    )
  }

  return <>{children}</>
}
