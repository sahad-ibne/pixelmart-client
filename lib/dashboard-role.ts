import { authenticatedFetch } from "@/lib/authenticated-fetch"

export type DashboardRole = "Buyer" | "Seller" | "Admin"

export function normalizeDashboardRole(value?: string | null): DashboardRole {
  const role = (value || "").trim().toLowerCase()
  if (role === "seller") return "Seller"
  if (role === "admin") return "Admin"
  return "Buyer"
}

export function getDashboardHref(role: DashboardRole | null): string {
  if (role === "Seller") return "/dashboard/seller"
  if (role === "Admin") return "/dashboard/admin"
  return "/dashboard/buyer"
}

export async function fetchDashboardRole(
  email: string,
  fallbackRole?: string | null
): Promise<DashboardRole> {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

  try {
    const response = await authenticatedFetch(
      `${apiUrl}/users/email/${encodeURIComponent(email)}`,
      { credentials: "include", cache: "no-store" }
    )

    if (response.ok) {
      const json = await response.json()
      const profileRole = json?.data?.role || json?.role
      if (profileRole) return normalizeDashboardRole(profileRole)
    }
  } catch {
    // Fall back to the auth session role when the app API is unavailable.
  }

  return normalizeDashboardRole(fallbackRole)
}
