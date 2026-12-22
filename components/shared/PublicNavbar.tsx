"use client"

import { usePathname } from "next/navigation"
import Navbar from "@/components/shared/Navbar"

export default function PublicNavbar() {
  const pathname = usePathname()

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return null
  }

  return <Navbar />
}
