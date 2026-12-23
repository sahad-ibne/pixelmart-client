"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { fetchDashboardRole, getDashboardHref } from "@/lib/dashboard-role"

export default function DashboardRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    let cancelled = false

    const redirectToDashboard = async () => {
      const session = await authClient.getSession()
      const user = session?.data?.user

      if (!user) {
        router.replace("/signin")
        return
      }

      const role = await fetchDashboardRole(
        user.email,
        (user as typeof user & { role?: string }).role
      )
      if (!cancelled) router.replace(getDashboardHref(role))
    }

    redirectToDashboard()
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      Opening your dashboard...
    </div>
  )
}
