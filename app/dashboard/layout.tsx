"use client"

import React, { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    // Wire Better Auth session here:
    // const session = await authClient.getSession()
    // if (!session?.data?.user) {
    //   router.replace(`/signin?redirect=${encodeURIComponent(pathname)}`)
    //   return
    // }
    // if (session.data.user.status === "Blocked") {
    //   router.replace("/blocked")
    //   return
    // }
    setAuthorized(true)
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
