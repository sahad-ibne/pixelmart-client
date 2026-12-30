"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

export default function ProfileRedirectPage() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [message, setMessage] = useState("Opening your profile...")
  const email = session?.user?.email

  useEffect(() => {
    if (isPending) return
    if (!email) {
      router.replace(`/signin?redirect=${encodeURIComponent("/profile")}`)
      return
    }

    let cancelled = false
    const resolveProfile = async () => {
      try {
        const response = await authenticatedFetch(`${API_URL}/users/me`, {
          credentials: "include",
        })
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load your profile.")
        }
        if (cancelled) return
        const role = String(json?.data?.role || "buyer").toLowerCase()
        router.replace(
          role === "seller"
            ? "/dashboard/seller/profile"
            : role === "admin"
              ? "/dashboard/admin"
              : "/dashboard/buyer/profile"
        )
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not load your profile."
          )
        }
      }
    }

    void resolveProfile()
    return () => {
      cancelled = true
    }
  }, [email, isPending, router])

  return (
    <main className="flex min-h-[55vh] flex-col items-center justify-center gap-3 bg-[#f7f7f2] px-4 text-center">
      {isPending || !email ? (
        <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
      ) : null}
      <p className="text-sm text-slate-600">{message}</p>
    </main>
  )
}
