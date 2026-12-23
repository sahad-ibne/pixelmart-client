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
    const response = await fetch(
      `${apiUrl}/users/email/${encodeURIComponent(email)}`,
      { credentials: "include" }
    )

    if (response.ok) {
      const json = await response.json()
      const role = json?.data?.role || json?.role
      if (role) return normalizeDashboardRole(role)
    }
  } catch {
    // Fall through to the auth session role when the app API is unavailable.
  }

  return normalizeDashboardRole(fallbackRole)
}
