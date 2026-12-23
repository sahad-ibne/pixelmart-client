"use client"

import DashboardShell from "@/components/dashboard/DashboardShell"

export default function AdminDashboardPage() {
  return (
    <DashboardShell
      user={{
        name: "Admin Account",
        email: "admin@pixelmart.local",
        role: "admin",
      }}
      title="Admin Overview"
      subtitle="Platform management"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm font-semibold text-slate-800">
          Admin dashboard
        </p>
      </div>
    </DashboardShell>
  )
}