import type { Metadata } from "next"
import Link from "next/link"
import { CircleAlert, ShoppingBag } from "lucide-react"

export const metadata: Metadata = {
  title: "Payment Issue | PixelMart",
  description: "Help with a PixelMart payment that did not complete.",
}

export default function PaymentFailurePage() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f7f7f2] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-700">
          <CircleAlert className="h-7 w-7" />
        </div>
        <p className="mt-5 text-xs font-bold tracking-[0.18em] text-amber-600 uppercase">
          Payment status
        </p>
        <h1 className="mt-2 text-3xl font-black text-[#0b3b42]">
          Payment was not completed
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          PixelMart has not unlocked downloads for this checkout. Check your
          purchases for the latest server-verified status, or try checkout
          again.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/buyer/purchases"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#092f35]"
          >
            <ShoppingBag className="h-4 w-4" />
            Check purchases
          </Link>
          <Link
            href="/checkout"
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Try checkout again
          </Link>
        </div>
      </section>
    </main>
  )
}
