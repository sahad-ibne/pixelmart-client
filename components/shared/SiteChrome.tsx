"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import Footer from "@/components/shared/Footer"
import PublicNavbar from "@/components/shared/PublicNavbar"

const authPaths = new Set(["/login", "/signin", "/signup"])

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = authPaths.has(pathname)
  const isDashboardPage =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/")

  return (
    <>
      {!isAuthPage && <PublicNavbar />}
      {children}
      {!isAuthPage && !isDashboardPage && <Footer />}
    </>
  )
}
