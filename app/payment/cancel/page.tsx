import type { Metadata } from "next"
import Link from "next/link"
import { CircleOff } from "lucide-react"

export const metadata: Metadata = {
  title: "Checkout Canceled | PixelMart",
  description: "Your PixelMart checkout was canceled.",
}

export default function PaymentCancelPage() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f7f7f2] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <CircleOff className="h-7 w-7" />
        </div>
        <p className="mt-5 text-xs font-bold tracking-[0.18em] text-amber-600 uppercase">
          Checkout
        </p>
        <h1 className="mt-2 text-3xl font-black text-[#0b3b42]">
          Checkout canceled
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          No payment was confirmed. You can check your purchases or return to
          the marketplace and choose products to buy.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/products"
            className="rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#092f35]"
          >
            Continue shopping
          </Link>
          <Link
            href="/dashboard/buyer/purchases"
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            View purchases
          </Link>
        </div>
      </section>
    </main>
  )
}
