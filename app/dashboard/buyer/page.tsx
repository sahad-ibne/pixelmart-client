"use client"

import React from "react"
import Link from "next/link"
import DashboardShell from "@/components/dashboard/DashboardShell"
import {
  ArrowRight,
  Download,
  Heart,
  Package,
  ShoppingBag,
  Star,
  TrendingUp,
} from "lucide-react"

export default function BuyerDashboardPage() {
  // Better Auth session এলে এখান থেকে real user বসাবেন
  const user = {
    name: "Buyer Account",
    email: "buyer@pixelmart.local",
    role: "buyer" as const,
  }

  return (
    <DashboardShell
      user={user}
      title="Buyer Overview"
      subtitle="Live account summary"
      headerAction={
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0b3b42] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#092f35]"
        >
          <ShoppingBag className="h-4 w-4 text-amber-300" />
          Browse products
        </Link>
      }
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Purchases",
            value: "0",
            icon: ShoppingBag,
            tone: "bg-teal-50 text-teal-700",
          },
          {
            label: "Total Spent",
            value: "$0.00",
            icon: TrendingUp,
            tone: "bg-amber-50 text-amber-700",
          },
          {
            label: "Downloads",
            value: "0",
            icon: Download,
            tone: "bg-blue-50 text-blue-700",
          },
          {
            label: "My Reviews",
            value: "0",
            icon: Star,
            tone: "bg-violet-50 text-violet-700",
          },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-3 text-2xl font-black text-slate-950">
                    {stat.value}
                  </p>
                </div>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </div>
          )
        })}
      </section>

      <section className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-black text-slate-950">
                Recent purchases
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your latest digital orders
              </p>
            </div>
            <Link
              href="/dashboard/buyer/purchases"
              className="text-xs font-bold text-[#0b5a63] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="flex min-h-[220px] flex-col items-center justify-center px-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-bold text-slate-800">
              No purchases yet
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              Your purchased products and downloadable files will appear here.
            </p>
            <Link
              href="/products"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0b3b42] px-4 py-2.5 text-xs font-bold text-white"
            >
              Explore products
              <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
            </Link>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-950">Saved items</h2>
            <Heart className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
            <p className="text-sm font-bold text-slate-700">
              No saved products
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Keep useful assets close for later.
            </p>
          </div>
        </aside>
      </section>
    </DashboardShell>
  )
}
